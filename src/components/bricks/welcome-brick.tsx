import { BrickIcon } from "@/components/bricks/brick-icon";

/** The welcome screen's mark: a small stack of bricks. */
export function WelcomeBrick() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
      <BrickIcon long={2} short={2} color={3} unit={14} />
      <BrickIcon long={4} short={2} color={0} unit={14} />
      <BrickIcon long={6} short={2} color={10} unit={14} />
    </div>
  );
}
