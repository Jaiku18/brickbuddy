import { colorOf } from "@/lib/bricks/build";

/** A brick seen from above: its footprint and studs, in its color. */
export function BrickIcon({ long, short, color, unit = 9 }: { long: number; short: number; color: number; unit?: number }) {
  const c = colorOf(color);
  const w = long * unit;
  const h = short * unit;
  return (
    <svg width={w + 2} height={h + 2} viewBox={`-1 -1 ${w + 2} ${h + 2}`} className="bb-brick-icon" aria-hidden>
      <rect x={0} y={0} width={w} height={h} rx={2} fill={c.hex} stroke="rgba(0,0,0,0.25)" opacity={c.transparent ? 0.7 : 1} />
      {Array.from({ length: long * short }, (_, i) => (
        <circle
          key={i}
          cx={(i % long) * unit + unit / 2}
          cy={Math.floor(i / long) * unit + unit / 2}
          r={unit * 0.3}
          fill="rgba(255,255,255,0.28)"
          stroke="rgba(0,0,0,0.18)"
          strokeWidth={0.6}
        />
      ))}
    </svg>
  );
}

