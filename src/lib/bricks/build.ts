/**
 * The brick engine. The model describes an object as a few simple shapes; this turns them into
 * standard bricks, build steps and a parts list. Pure and deterministic, so the same answer
 * always gives the same instructions, and it runs in the browser or on a server.
 *
 * Units: x (length) and z (depth) are studs; y (height) is bricks, so a brick is 1 x 1 x 1 cell.
 * A real brick is 1.2 studs tall, so a round ball 10 studs wide is about 8 bricks tall.
 */
import { BRICK_SIZES, COLORS, brickName, colorIndex } from "@/lib/bricks/catalog";

export type ShapeKind = "box" | "cylinder" | "sphere" | "dome" | "cone" | "wedge";
export const SHAPE_KINDS: ShapeKind[] = ["box", "cylinder", "sphere", "dome", "cone", "wedge"];

/** One shape as the model writes it. Every shape fills the box at `at` (min corner) of `size`. */
export interface ShapeInput {
  shape?: string;
  at?: unknown;
  size?: unknown;
  color?: unknown;
  /** cylinder and cone: the long axis. Cones point toward it ("y" up, "-y" down, "x", "-x", "z", "-z"). */
  axis?: unknown;
  /** wedge: the direction the slope rises toward ("+x", "-x", "+z", "-z"). */
  slope?: unknown;
  /** Remove these cells instead of filling them (windows, holes, a dish). */
  cut?: unknown;
  /** Keep only a 1-brick shell (big spheres and hulls use far fewer bricks). */
  hollow?: unknown;
  /** Only recolor bricks that are already there (stripes, trenches, windows on a hull). */
  paint?: unknown;
}

export interface Brick {
  id: number;
  /** Min corner, in cells. */
  x: number;
  y: number;
  z: number;
  /** Footprint along x and z, in studs. */
  w: number;
  d: number;
  color: number;
  step: number;
}

export interface Part {
  key: string;
  color: number;
  long: number;
  short: number;
  name: string;
  count: number;
}

export interface BuildStep {
  index: number;
  layer: number;
  bricks: number[];
  parts: Part[];
}

/** Pieces a user owns: Part.key -> count. */
export type Inventory = Record<string, number>;

export interface FitCheck {
  /** Pieces of the plan the user already has. */
  have: number;
  /** Pieces the plan needs in all. */
  need: number;
  /** have / need, 0..1. */
  coverage: number;
  missing: Part[];
  /** Colors swapped for ones the user owns. */
  swaps: { from: number; to: number }[];
}

export interface BuildOptions {
  inventory?: Inventory;
  /** Prefer brick sizes the user owns (more, smaller bricks if needed). */
  useStock?: boolean;
  /** Swap colors the user lacks for the nearest color they have. */
  swapColors?: boolean;
}

export interface Build {
  bricks: Brick[];
  steps: BuildStep[];
  parts: Part[];
  /** Grid size: x studs, y bricks, z studs. */
  size: [number, number, number];
  warnings: string[];
  check?: FitCheck;
}

/** The key a part has in a parts list or an inventory. Footprint order doesn't matter. */
export function partKey(color: number, a: number, b: number) {
  return `${color}|${Math.min(a, b)}x${Math.max(a, b)}`;
}

const MAX_SIDE = 64;
const MAX_BRICKS = 3000;

const num = (v: unknown, fallback: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

const vec3 = (v: unknown, fallback: [number, number, number]): [number, number, number] =>
  Array.isArray(v) ? [num(v[0], fallback[0]), num(v[1], fallback[1]), num(v[2], fallback[2])] : fallback;

const truthy = (v: unknown) => v === true || v === "true" || v === 1;

interface Shape {
  kind: ShapeKind;
  at: [number, number, number];
  size: [number, number, number];
  color: number;
  axis: string;
  slope: string;
  cut: boolean;
  hollow: boolean;
  paint: boolean;
}

function normalizeShape(s: ShapeInput): Shape | null {
  if (!s || typeof s !== "object") return null;
  const kind = (SHAPE_KINDS as string[]).includes(String(s.shape).toLowerCase())
    ? (String(s.shape).toLowerCase() as ShapeKind)
    : "box";
  const size = vec3(s.size, [2, 1, 2]).map((v) => Math.max(0, Math.min(MAX_SIDE, Math.round(v)))) as [
    number,
    number,
    number,
  ];
  if (size.some((v) => v <= 0)) return null;
  return {
    kind,
    at: vec3(s.at, [0, 0, 0]).map((v) => Math.round(v)) as [number, number, number],
    size,
    color: colorIndex(s.color),
    axis: typeof s.axis === "string" ? s.axis.toLowerCase().trim() : "y",
    slope: typeof s.slope === "string" ? s.slope.toLowerCase().trim() : "+x",
    cut: truthy(s.cut),
    hollow: truthy(s.hollow),
    paint: truthy(s.paint),
  };
}

/** Whether the point (in the shape's own coordinates, 0..size) lies inside the shape. */
function inside(s: Shape, px: number, py: number, pz: number): boolean {
  const [w, h, d] = s.size;
  if (px < 0 || py < 0 || pz < 0 || px > w || py > h || pz > d) return false;
  // Normalized to -1..1 across the box.
  const nx = (px / w) * 2 - 1;
  const ny = (py / h) * 2 - 1;
  const nz = (pz / d) * 2 - 1;
  // Small round shapes drop their corner cells (a 3-wide wheel is a plus, not a square);
  // big ones keep the full outline.
  const round = (...sides: number[]) => 1 - 0.5 / Math.max(1, Math.min(...sides));
  switch (s.kind) {
    case "box":
      return true;
    case "sphere":
      return nx * nx + ny * ny + nz * nz <= round(w, h, d);
    case "dome": {
      const dy = py / h; // 0 at the flat base, 1 at the top
      return nx * nx + dy * dy + nz * nz <= round(w, h * 2, d);
    }
    case "cylinder": {
      const a = s.axis.replace("-", "");
      if (a === "x") return ny * ny + nz * nz <= round(h, d);
      if (a === "z") return nx * nx + ny * ny <= round(w, h);
      return nx * nx + nz * nz <= round(w, d);
    }
    case "cone": {
      const a = s.axis;
      let t: number; // 0 at the base, 1 at the tip
      let u: number;
      let v: number;
      if (a === "x" || a === "-x") {
        t = a === "x" ? px / w : 1 - px / w;
        u = ny;
        v = nz;
      } else if (a === "z" || a === "-z") {
        t = a === "z" ? pz / d : 1 - pz / d;
        u = nx;
        v = ny;
      } else {
        t = a === "-y" ? 1 - py / h : py / h;
        u = nx;
        v = nz;
      }
      const r = Math.max(0, 1 - t);
      return u * u + v * v <= r * r * 1.04 + 0.02;
    }
    case "wedge": {
      // The top rises from 0 to h along the slope direction.
      const sl = s.slope.startsWith("-") ? s.slope : s.slope.startsWith("+") ? s.slope : `+${s.slope}`;
      let t: number;
      if (sl === "-x") t = 1 - px / w;
      else if (sl === "+z") t = pz / d;
      else if (sl === "-z") t = 1 - pz / d;
      else t = px / w;
      return py <= h * t + 0.5;
    }
  }
}

/** Fill the grid from the shapes. Later shapes paint over earlier ones; cut shapes remove cells. */
function voxelize(shapes: Shape[], warnings: string[]) {
  const solids = shapes.filter((s) => !s.cut && !s.paint);
  if (solids.length === 0) return null;
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity,
    maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  for (const s of solids) {
    minX = Math.min(minX, s.at[0]);
    minY = Math.min(minY, s.at[1]);
    minZ = Math.min(minZ, s.at[2]);
    maxX = Math.max(maxX, s.at[0] + s.size[0]);
    maxY = Math.max(maxY, s.at[1] + s.size[1]);
    maxZ = Math.max(maxZ, s.at[2] + s.size[2]);
  }
  let W = maxX - minX,
    H = maxY - minY,
    D = maxZ - minZ;
  if (W > MAX_SIDE || H > MAX_SIDE || D > MAX_SIDE) {
    warnings.push(`The model was larger than ${MAX_SIDE} studs on a side, so the edges were trimmed.`);
    W = Math.min(W, MAX_SIDE);
    H = Math.min(H, MAX_SIDE);
    D = Math.min(D, MAX_SIDE);
  }
  const grid = new Int16Array(W * H * D).fill(-1);
  const idx = (x: number, y: number, z: number) => (y * D + z) * W + x;

  for (const s of shapes) {
    const ox = s.at[0] - minX,
      oy = s.at[1] - minY,
      oz = s.at[2] - minZ;
    const x0 = Math.max(0, ox),
      y0 = Math.max(0, oy),
      z0 = Math.max(0, oz);
    const x1 = Math.min(W, ox + s.size[0]),
      y1 = Math.min(H, oy + s.size[1]),
      z1 = Math.min(D, oz + s.size[2]);
    for (let y = y0; y < y1; y++)
      for (let z = z0; z < z1; z++)
        for (let x = x0; x < x1; x++) {
          const px = x - ox + 0.5,
            py = y - oy + 0.5,
            pz = z - oz + 0.5;
          if (!inside(s, px, py, pz)) continue;
          if (s.hollow) {
            const shell =
              !inside(s, px - 1, py, pz) ||
              !inside(s, px + 1, py, pz) ||
              !inside(s, px, py - 1, pz) ||
              !inside(s, px, py + 1, pz) ||
              !inside(s, px, py, pz - 1) ||
              !inside(s, px, py, pz + 1);
            if (!shell) continue;
          }
          const k = idx(x, y, z);
          if (s.paint) {
            if (grid[k] >= 0) grid[k] = s.color;
          } else grid[k] = s.cut ? -1 : s.color;
        }
  }
  return { grid, W, H, D, idx };
}

/** Pack each layer into the biggest bricks that fit, turning direction every layer so joints overlap. */
function pack(
  v: NonNullable<ReturnType<typeof voxelize>>,
  stock: Map<string, number> | null,
  /** With a stock: when a color runs out, use the nearest color the user still has. */
  borrowColors = false,
): Brick[] {
  const { grid, W, H, D, idx } = v;
  const used = new Uint8Array(grid.length);
  const bricks: Brick[] = [];
  for (let y = 0; y < H; y++) {
    const alongX = y % 2 === 0;
    const outer = alongX ? D : W;
    const innerN = alongX ? W : D;
    for (let o = 0; o < outer; o++)
      for (let i = 0; i < innerN; i++) {
        const x = alongX ? i : o;
        const z = alongX ? o : i;
        const c = grid[idx(x, y, z)];
        if (c < 0 || used[idx(x, y, z)]) continue;
        const fits = (w: number, d: number) => {
          if (x + w > W || z + d > D) return false;
          for (let dz = 0; dz < d; dz++)
            for (let dx = 0; dx < w; dx++) {
              const k = idx(x + dx, y, z + dz);
              if (used[k] || grid[k] !== c) return false;
            }
          return true;
        };
        // Biggest brick that fits; with a stock, the biggest one the user still has.
        let fallback: [number, number] | null = null;
        let chosen: [number, number] | null = null;
        for (const [long, short] of BRICK_SIZES) {
          const ways: [number, number][] = alongX
            ? [[long, short], [short, long]]
            : [[short, long], [long, short]];
          for (const way of long === short ? ways.slice(0, 1) : ways) {
            if (!fits(...way)) continue;
            fallback ??= way;
            if (!stock || (stock.get(partKey(c, way[0], way[1])) ?? 0) > 0) {
              chosen = way;
              break;
            }
          }
          if (chosen) break;
        }
        let brickColor = c;
        // Out of this color: borrow the nearest color the user has a fitting brick in.
        if (stock && !chosen && borrowColors) {
          outer: for (const alt of nearColors(c)) {
            for (const [long, short] of BRICK_SIZES) {
              const ways: [number, number][] = alongX ? [[long, short], [short, long]] : [[short, long], [long, short]];
              for (const way of long === short ? ways.slice(0, 1) : ways) {
                if (fits(...way) && (stock.get(partKey(alt, way[0], way[1])) ?? 0) > 0) {
                  chosen = way;
                  brickColor = alt;
                  break outer;
                }
              }
            }
          }
        }
        const [w, d] = chosen ?? fallback ?? [1, 1];
        if (stock && chosen) {
          const k = partKey(brickColor, w, d);
          stock.set(k, (stock.get(k) ?? 0) - 1);
        }
        for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) used[idx(x + dx, y, z + dz)] = 1;
        bricks.push({ id: bricks.length, x, y, z, w, d, color: brickColor, step: 0 });
      }
  }
  return bricks;
}

function countParts(bricks: Brick[]): Part[] {
  const map = new Map<string, Part>();
  for (const b of bricks) {
    const long = Math.max(b.w, b.d);
    const short = Math.min(b.w, b.d);
    const key = partKey(b.color, long, short);
    const p = map.get(key);
    if (p) p.count++;
    else map.set(key, { key, color: b.color, long, short, name: brickName(long, short), count: 1 });
  }
  return [...map.values()].sort(
    (a, b) => a.color - b.color || b.long * b.short - a.long * a.short || b.long - a.long,
  );
}

/** Split the build into steps: bottom layer first, at most a handful of bricks per step. */
function makeSteps(bricks: Brick[], H: number): BuildStep[] {
  const per = Math.max(4, Math.min(12, Math.ceil(bricks.length / 40)));
  const steps: BuildStep[] = [];
  for (let y = 0; y < H; y++) {
    const layer = bricks.filter((b) => b.y === y).sort((a, b) => a.z - b.z || a.x - b.x);
    if (layer.length === 0) continue;
    const n = Math.ceil(layer.length / per);
    const size = Math.ceil(layer.length / n);
    for (let i = 0; i < layer.length; i += size) {
      const chunk = layer.slice(i, i + size);
      const index = steps.length;
      chunk.forEach((b) => (b.step = index));
      steps.push({ index, layer: y, bricks: chunk.map((b) => b.id), parts: countParts(chunk) });
    }
  }
  return steps;
}

const nearCache = new Map<number, number[]>();
/** Other colors from nearest to farthest, keeping clear and solid apart. */
function nearColors(color: number): number[] {
  const hit = nearCache.get(color);
  if (hit) return hit;
  const [r, g, b] = rgb(colorOf(color).hex);
  const clear = !!colorOf(color).transparent;
  const list = COLORS.map((c, i) => ({ i, c }))
    .filter(({ i, c }) => i !== color && !!c.transparent === clear)
    .map(({ i, c }) => {
      const [cr, cg, cb] = rgb(c.hex);
      return { i, dist: (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2 };
    })
    .sort((a, b) => a.dist - b.dist)
    .map((x) => x.i);
  nearCache.set(color, list);
  return list;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Swap colors the user doesn't have enough of for the nearest color they do have. */
function swapColors(grid: Int16Array, inventory: Inventory): { from: number; to: number }[] {
  const need = new Map<number, number>();
  for (const c of grid) if (c >= 0) need.set(c, (need.get(c) ?? 0) + 1);
  const left = new Map<number, number>(); // studs the user owns, per color
  for (const [key, count] of Object.entries(inventory)) {
    const [color, dims] = key.split("|");
    const [a, b] = dims.split("x").map(Number);
    if (count > 0) left.set(Number(color), (left.get(Number(color)) ?? 0) + count * a * b);
  }
  if (left.size === 0) return [];
  const map = new Map<number, number>();
  const swaps: { from: number; to: number }[] = [];
  for (const [color, studs] of [...need.entries()].sort((a, b) => b[1] - a[1])) {
    const own = left.get(color) ?? 0;
    if (own >= studs) {
      left.set(color, own - studs);
      continue;
    }
    const [r, g, b] = rgb(colorOf(color).hex);
    const clear = !!colorOf(color).transparent;
    const candidates = [...left.entries()]
      .filter(([c, n]) => c !== color && n > own && !!colorOf(c).transparent === clear)
      .map(([c, n]) => {
        const [cr, cg, cb] = rgb(colorOf(c).hex);
        return { c, n, dist: (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2 };
      })
      .sort((x, y) => x.dist - y.dist);
    const pick = candidates.find((x) => x.n >= studs) ?? candidates.sort((x, y) => y.n - x.n)[0];
    if (!pick) continue;
    map.set(color, pick.c);
    left.set(pick.c, pick.n - studs);
    swaps.push({ from: color, to: pick.c });
  }
  if (map.size) for (let i = 0; i < grid.length; i++) if (grid[i] >= 0 && map.has(grid[i])) grid[i] = map.get(grid[i])!;
  return swaps;
}

function fitCheck(parts: Part[], inventory: Inventory, swaps: FitCheck["swaps"]): FitCheck {
  let have = 0;
  let need = 0;
  const missing: Part[] = [];
  for (const p of parts) {
    const own = Math.max(0, inventory[p.key] ?? 0);
    need += p.count;
    have += Math.min(own, p.count);
    if (own < p.count) missing.push({ ...p, count: p.count - own });
  }
  return { have, need, coverage: need ? have / need : 1, missing, swaps };
}

export function inventorySize(inventory: Inventory | undefined) {
  return inventory ? Object.values(inventory).reduce((n, c) => n + Math.max(0, c), 0) : 0;
}

/** Shapes in, instructions out. Never throws: bad input gives an empty build with a warning. */
export function buildModel(input: unknown, options: BuildOptions = {}): Build {
  const warnings: string[] = [];
  const list = Array.isArray(input) ? input : [];
  const shapes = list.map((s) => normalizeShape(s as ShapeInput)).filter((s): s is Shape => s !== null);
  const vox = voxelize(shapes, warnings);
  if (!vox) return { bricks: [], steps: [], parts: [], size: [0, 0, 0], warnings };
  const inv = inventorySize(options.inventory) > 0 ? options.inventory! : undefined;
  const swaps = inv && options.swapColors ? swapColors(vox.grid, inv) : [];
  const stock = inv && options.useStock ? new Map(Object.entries(inv)) : null;
  let bricks = pack(vox, stock, !!options.swapColors);
  if (bricks.length > MAX_BRICKS) {
    warnings.push(`This design needs ${bricks.length} bricks; only the first ${MAX_BRICKS} are shown.`);
    bricks = bricks.slice(0, MAX_BRICKS);
  }
  const steps = makeSteps(bricks, vox.H);
  const parts = countParts(bricks);
  return {
    bricks,
    steps,
    parts,
    size: [vox.W, vox.H, vox.D],
    warnings,
    check: inv ? fitCheck(parts, inv, swaps) : undefined,
  };
}

export function colorOf(i: number) {
  return COLORS[i] ?? COLORS[0];
}
