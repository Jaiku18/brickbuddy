"use client";

import { useThread } from "@openuidev/react-headless";
import { useEffect } from "react";

import { MyBricksEditor } from "@/components/bricks/my-bricks";
import { inventorySize } from "@/lib/bricks/build";
import { useInventory, useInventoryReady, useMyBricksPanel } from "@/lib/bricks/inventory-store";

/** The always-visible way in: "🧱 My bricks · 184", with a one-time "New" hint. */
export function MyBricksButton({ compact = false }: { compact?: boolean }) {
  const ready = useInventoryReady();
  const items = useInventory((s) => s.items);
  const seen = useInventory((s) => s.seenMyBricks);
  const setOpen = useMyBricksPanel((s) => s.setOpen);
  const total = ready ? inventorySize(items) : 0;
  return (
    <button className={`bb-mybricks-btn${compact ? " bb-mybricks-btn--compact" : ""}`} onClick={() => setOpen(true)}>
      <span aria-hidden>🧱</span>
      {!compact && <span>My bricks</span>}
      {total > 0 ? (
        <span className="bb-mybricks-btn__count">{total}</span>
      ) : ready && !seen ? (
        <span className="bb-mybricks-btn__new">New</span>
      ) : null}
    </button>
  );
}

/** A side panel with the user's bricks and the "What can I build?" button. */
export function MyBricksPanel() {
  const open = useMyBricksPanel((s) => s.open);
  const setOpen = useMyBricksPanel((s) => s.setOpen);
  const markSeen = useInventory((s) => s.markSeen);
  const processMessage = useThread((s) => s.processMessage);
  const isRunning = useThread((s) => s.isRunning);

  useEffect(() => {
    if (!open) return;
    markSeen();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, markSeen, setOpen]);

  if (!open) return null;
  return (
    <div className="bb-panel" role="dialog" aria-modal="true" aria-label="My bricks">
      <div className="bb-panel__scrim" onClick={() => setOpen(false)} />
      <aside className="bb-panel__sheet">
        <div className="bb-panel__top">
          <div>
            <div className="bb-panel__title">🧱 Build with the bricks you own</div>
            <div className="bb-panel__sub">
              List your pieces once. Every model then shows what you have and what’s missing, and you can ask what
              you can build.
            </div>
          </div>
          <button className="bb-panel__close" aria-label="Close" onClick={() => setOpen(false)}>
            ×
          </button>
        </div>
        <MyBricksEditor
          onAsk={
            isRunning
              ? undefined
              : (message) => {
                  void processMessage({ role: "user", content: message });
                  setOpen(false);
                }
          }
        />
      </aside>
    </div>
  );
}
