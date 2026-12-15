"use client";

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { useState } from "react";
import { z } from "zod";

import { BrickIcon } from "@/components/bricks/brick-icon";
import { inventorySize, partKey } from "@/lib/bricks/build";
import { BRICK_SIZES, COLORS } from "@/lib/bricks/catalog";
import { KITS, itemsOf, parseInventoryText } from "@/lib/bricks/inventory";
import { useInventory, useInventoryReady } from "@/lib/bricks/inventory-store";

const SIZE_OPTIONS = [...BRICK_SIZES]
  .map(([long, short]) => ({ long, short, label: `${short}×${long}` }))
  .sort((a, b) => a.short - b.short || a.long - b.long);

/**
 * The message "What can I build?" sends. It stays short: the full list of saved bricks
 * goes to the AI with every request (see cloud-chat.tsx and the chat route).
 */
export function whatCanIBuildMessage(total: number) {
  return `What can I build with my ${total} bricks?`;
}

/**
 * Add, edit and save the bricks the user owns. With onAsk, it also shows the
 * "What can I build?" button, which hands the question (with the whole list) to onAsk.
 */
export function MyBricksEditor({ compact = false, onAsk }: { compact?: boolean; onAsk?: (message: string) => void }) {
  const ready = useInventoryReady();
  const { items, setCount, add, replace, clear } = useInventory();
  const [size, setSize] = useState("2x4");
  const [color, setColor] = useState(0);
  const [count, setCountInput] = useState(4);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [paste, setPaste] = useState("");
  const [unread, setUnread] = useState<string[]>([]);

  const list = itemsOf(items);
  const total = inventorySize(items);
  const colors = new Set(list.map((i) => i.color)).size;

  const addPiece = () => {
    const [short, long] = size.split("x").map(Number);
    if (count > 0) add({ [partKey(color, short, long)]: count });
  };

  const addFromText = () => {
    const { inventory, unread: bad } = parseInventoryText(paste);
    add(inventory);
    setUnread(bad);
    if (!bad.length) {
      setPaste("");
      setPasteOpen(false);
    }
  };

  if (!ready) return <div className="bb-inv bb-inv--loading">Loading your bricks…</div>;

  return (
    <div className="bb-inv">
      <div className="bb-inv__head">
        <div>
          <div className="bb-inv__title">My bricks</div>
          <div className="bb-inv__sub">
            {total ? `${total} pieces · ${list.length} kinds · ${colors} colors · saved in this browser` : "Add the bricks you own. They’re saved in this browser."}
          </div>
        </div>
        {total > 0 && (
          <button className="bb-ghost" onClick={clear}>
            Clear all
          </button>
        )}
      </div>

      <div className="bb-inv__add">
        <label>
          <span>Size</span>
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            {SIZE_OPTIONS.map((o) => (
              <option key={o.label} value={`${o.short}x${o.long}`}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="bb-inv__color">
          <span>Color</span>
          <div className="bb-inv__colorrow">
            <i style={{ background: COLORS[color].hex }} />
            <select value={color} onChange={(e) => setColor(Number(e.target.value))}>
              {COLORS.map((c, i) => (
                <option key={c.name} value={i}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </label>
        <label>
          <span>How many</span>
          <input
            type="number"
            min={1}
            max={999}
            value={count}
            onChange={(e) => setCountInput(Math.max(0, Number(e.target.value) || 0))}
          />
        </label>
        <div className="bb-inv__preview">
          <BrickIcon long={Number(size.split("x")[1])} short={Number(size.split("x")[0])} color={color} unit={8} />
        </div>
        <button className="bb-primary-sm" onClick={addPiece}>
          Add
        </button>
      </div>

      <div className="bb-inv__quick">
        <span>Quick start:</span>
        {KITS.map((k) => (
          <button key={k.id} className="bb-pill" onClick={() => replace(k.inventory)}>
            {k.name} ({inventorySize(k.inventory)})
          </button>
        ))}
        <button className="bb-pill" onClick={() => setPasteOpen((o) => !o)}>
          Paste a list
        </button>
      </div>

      {pasteOpen && (
        <div className="bb-inv__paste">
          <textarea
            rows={4}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={"One piece per line, e.g.\n12x red 2x4\n8 blue 2x2\nwhite 1x2 x10"}
          />
          <div className="bb-inv__pasterow">
            <button className="bb-primary-sm" onClick={addFromText} disabled={!paste.trim()}>
              Add from list
            </button>
            {unread.length > 0 && <span className="bb-warning">Couldn’t read: {unread.slice(0, 3).join(" · ")}</span>}
          </div>
        </div>
      )}

      {list.length > 0 ? (
        <div className={`bb-inv__grid${compact ? " bb-inv__grid--compact" : ""}`}>
          {list.map((i) => (
            <div key={i.key} className="bb-part bb-inv__item">
              <div className="bb-part__icon">
                <BrickIcon long={i.long} short={i.short} color={i.color} />
              </div>
              <div className="bb-part__text">
                <span className="bb-part__name">
                  {i.short}×{i.long}
                </span>
                <span className="bb-part__color">{COLORS[i.color].name}</span>
              </div>
              <div className="bb-stepper">
                <button aria-label="One fewer" onClick={() => setCount(i.key, i.count - 1)}>
                  −
                </button>
                <input
                  aria-label="Count"
                  value={i.count}
                  onChange={(e) => setCount(i.key, Number(e.target.value) || 0)}
                />
                <button aria-label="One more" onClick={() => setCount(i.key, i.count + 1)}>
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bb-inv__empty">No bricks yet. Add a few above, or start from a box.</div>
      )}

      {onAsk && !compact && (
        <div className="bb-nav">
          <button
            className="bb-primary"
            disabled={total === 0}
            onClick={() => onAsk(whatCanIBuildMessage(total))}
          >
            What can I build? →
          </button>
        </div>
      )}
    </div>
  );
}

export const MyBricks = defineComponent({
  name: "MyBricks",
  description:
    "The user's own brick collection: they add pieces by size, color and count (or start from a box or paste a list), it's saved in their browser, and its button asks you what they can build. Show it when they want to enter, check or change their bricks.",
  props: z.object({}),
  component: function MyBricksInChat() {
    const trigger = useTriggerAction();
    return <MyBricksEditor onAsk={(message) => trigger(message)} />;
  },
});
