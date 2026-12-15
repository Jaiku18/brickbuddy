/** Brick colors and sizes. Server-safe: the prompt and the engine both read these. */

export interface BrickColor {
  name: string;
  hex: string;
  transparent?: boolean;
}

/** Standard brick colors, by the names the model uses. */
export const COLORS: BrickColor[] = [
  { name: "red", hex: "#c91a09" },
  { name: "dark red", hex: "#720e0f" },
  { name: "orange", hex: "#fe8a18" },
  { name: "yellow", hex: "#f2cd37" },
  { name: "tan", hex: "#e4cd9e" },
  { name: "brown", hex: "#583927" },
  { name: "lime", hex: "#bbe90b" },
  { name: "green", hex: "#237841" },
  { name: "dark green", hex: "#184632" },
  { name: "azure", hex: "#36aebf" },
  { name: "blue", hex: "#0055bf" },
  { name: "dark blue", hex: "#0a3463" },
  { name: "purple", hex: "#81007b" },
  { name: "pink", hex: "#fc97ac" },
  { name: "white", hex: "#f4f4f4" },
  { name: "light gray", hex: "#a0a5a9" },
  { name: "dark gray", hex: "#6c6e68" },
  { name: "black", hex: "#1b1f23" },
  { name: "trans clear", hex: "#e8f4fb", transparent: true },
  { name: "trans blue", hex: "#3d8fd6", transparent: true },
  { name: "trans red", hex: "#e3393c", transparent: true },
  { name: "trans yellow", hex: "#f5d742", transparent: true },
];

export const COLOR_NAMES = COLORS.map((c) => c.name);

const BY_NAME = new Map(COLORS.map((c, i) => [c.name, i]));
const ALIASES: Record<string, string> = {
  grey: "light gray",
  gray: "light gray",
  "light grey": "light gray",
  "dark grey": "dark gray",
  silver: "light gray",
  gold: "yellow",
  beige: "tan",
  navy: "dark blue",
  "light blue": "azure",
  cyan: "azure",
  violet: "purple",
  glass: "trans clear",
  clear: "trans clear",
  transparent: "trans clear",
  maroon: "dark red",
  olive: "dark green",
};

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Index of a color in COLORS. Unknown names fall back to light gray; a hex color snaps to the nearest brick color. */
export function colorIndex(input: unknown): number {
  const fallback = BY_NAME.get("light gray")!;
  if (typeof input !== "string") return fallback;
  const raw = input.trim().toLowerCase().replace(/[-_]/g, " ").replace(/\s+/g, " ");
  const named = BY_NAME.get(raw) ?? BY_NAME.get(ALIASES[raw] ?? "");
  if (named !== undefined) return named;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(raw)) {
    const [r, g, b] = hexToRgb(raw);
    let best = fallback;
    let bestD = Infinity;
    COLORS.forEach((c, i) => {
      if (c.transparent) return;
      const [cr, cg, cb] = hexToRgb(c.hex);
      const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }
  // "bright red", "metallic silver"…: try the last word or two.
  const words = raw.split(" ");
  for (let n = Math.min(2, words.length); n >= 1; n--) {
    const tail = words.slice(-n).join(" ");
    const hit = BY_NAME.get(tail) ?? BY_NAME.get(ALIASES[tail] ?? "");
    if (hit !== undefined) return hit;
  }
  return fallback;
}

/** A color by exact name or common alias ("grey", "navy"), or -1 if the word isn't a color. */
export function findColor(word: string): number {
  const w = word.trim().toLowerCase();
  return BY_NAME.get(w) ?? BY_NAME.get(ALIASES[w] ?? "") ?? -1;
}

/** Brick footprints the packer may use, as [long, short] studs, biggest first. */
export const BRICK_SIZES: [number, number][] = [
  [8, 2],
  [6, 2],
  [4, 2],
  [3, 2],
  [2, 2],
  [8, 1],
  [6, 1],
  [4, 1],
  [3, 1],
  [2, 1],
  [1, 1],
];

export function brickName(long: number, short: number): string {
  return `Brick ${short} x ${long}`;
}
