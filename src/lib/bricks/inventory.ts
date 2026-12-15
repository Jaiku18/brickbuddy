/**
 * The user's own bricks: parsing a pasted list, ready-made kits, and the summary sent to the AI.
 * Server-safe (no React): the store that saves it in the browser is in inventory-store.ts.
 */
import { partKey, type Inventory } from "@/lib/bricks/build";
import { BRICK_SIZES, COLORS, colorIndex, findColor } from "@/lib/bricks/catalog";

export interface InventoryItem {
  key: string;
  color: number;
  short: number;
  long: number;
  count: number;
}

export function itemsOf(inv: Inventory): InventoryItem[] {
  return Object.entries(inv)
    .filter(([, n]) => n > 0)
    .map(([key, count]) => {
      const [c, dims] = key.split("|");
      const [short, long] = dims.split("x").map(Number);
      return { key, color: Number(c), short, long, count };
    })
    .sort((a, b) => a.color - b.color || b.short * b.long - a.short * a.long);
}

const SIZE_OK = new Set(BRICK_SIZES.map(([l, s]) => `${s}x${l}`));
export const isKnownSize = (a: number, b: number) => SIZE_OK.has(`${Math.min(a, b)}x${Math.max(a, b)}`);

const NAMES_LONGEST_FIRST = [...COLORS.map((c) => c.name)].sort((a, b) => b.length - a.length);

/**
 * Reads lines like "12x Brick 2 x 4, red", "red 2x4 x12", "8 blue 2x2" or "2x4 white".
 * Returns what it understood and the lines it couldn't read.
 */
export function parseInventoryText(text: string): { inventory: Inventory; unread: string[] } {
  const inventory: Inventory = {};
  const unread: string[] = [];
  for (const raw of text.split(/\n|;/)) {
    const line = raw.trim();
    if (!line) continue;
    const lower = line.toLowerCase();
    const dims = /(\d+)\s*[x×*]\s*(\d+)/.exec(lower);
    if (!dims) {
      unread.push(line);
      continue;
    }
    const a = Number(dims[1]);
    const b = Number(dims[2]);
    if (!isKnownSize(a, b)) {
      unread.push(line);
      continue;
    }
    const rest = lower.slice(0, dims.index) + " " + lower.slice(dims.index + dims[0].length);
    const countMatch = /(?:^|[^\d])(\d+)\s*(?:x|×|pcs|pieces)?(?![\d])/.exec(rest);
    const count = countMatch ? Number(countMatch[1]) : 1;
    const name = NAMES_LONGEST_FIRST.find((n) => rest.includes(n));
    let color = name ? findColor(name) : -1;
    if (color < 0) {
      for (const w of rest.replace(/[^a-z\s]/g, " ").split(/\s+/)) {
        if (w && findColor(w) >= 0) {
          color = findColor(w);
          break;
        }
      }
    }
    if (color < 0 || count <= 0) {
      unread.push(line);
      continue;
    }
    const key = partKey(color, a, b);
    inventory[key] = (inventory[key] ?? 0) + count;
  }
  return { inventory, unread };
}

/** The inventory in a compact form for the AI: "12× red 2×4, 8× blue 2×2, …". */
export function inventorySummary(inv: Inventory): string {
  const items = itemsOf(inv);
  const total = items.reduce((n, i) => n + i.count, 0);
  const studs = items.reduce((n, i) => n + i.count * i.short * i.long, 0);
  const colors = new Set(items.map((i) => i.color)).size;
  const list = items
    .sort((a, b) => b.count - a.count)
    .map((i) => `${i.count}× ${COLORS[i.color].name} ${i.short}×${i.long}`)
    .join(", ");
  return `${total} pieces in ${colors} colors (${studs} studs of brick in all): ${list}`;
}

function kit(colors: string[], perColor: [number, number, number][], extras: [string, number, number, number][] = []) {
  const inv: Inventory = {};
  for (const name of colors)
    for (const [short, long, count] of perColor) inv[partKey(colorIndex(name), short, long)] = count;
  for (const [name, short, long, count] of extras) inv[partKey(colorIndex(name), short, long)] = count;
  return inv;
}

export const KITS: { id: string; name: string; inventory: Inventory }[] = [
  {
    id: "starter",
    name: "Starter box",
    inventory: kit(
      ["red", "blue", "yellow", "green", "white", "black"],
      [
        [2, 4, 6],
        [2, 3, 3],
        [2, 2, 6],
        [1, 4, 4],
        [1, 2, 6],
        [1, 1, 4],
      ],
      [
        ["trans clear", 1, 2, 4],
        ["trans yellow", 1, 1, 4],
        ["trans red", 1, 1, 2],
      ],
    ),
  },
  {
    id: "classic",
    name: "Big classic box",
    inventory: kit(
      ["red", "blue", "yellow", "green", "white", "black", "light gray", "dark gray", "orange", "tan", "brown", "azure"],
      [
        [2, 8, 2],
        [2, 6, 3],
        [2, 4, 8],
        [2, 3, 4],
        [2, 2, 8],
        [1, 6, 3],
        [1, 4, 6],
        [1, 3, 4],
        [1, 2, 8],
        [1, 1, 6],
      ],
      [
        ["trans clear", 1, 2, 8],
        ["trans clear", 2, 4, 2],
        ["trans blue", 1, 2, 6],
        ["trans yellow", 1, 1, 6],
        ["trans red", 1, 1, 6],
      ],
    ),
  },
];
