"use client";

import { defineComponent, useIsStreaming } from "@openuidev/react-lang";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import { BrickIcon } from "@/components/bricks/brick-icon";
import { BrickViewer } from "@/components/bricks/brick-viewer";
import { MyBricksEditor } from "@/components/bricks/my-bricks";
import { guessScene, isScene, SCENE_STYLE, SCENES, type SceneName } from "@/components/bricks/scenes";
import { useInventory, useInventoryReady } from "@/lib/bricks/inventory-store";
import { buildModel, colorOf, inventorySize, type Build, type Part } from "@/lib/bricks/build";
import { COLOR_NAMES } from "@/lib/bricks/catalog";

/* ------------------------------- small pieces ------------------------------ */

function PartTile({ part, note }: { part: Part; note?: string }) {
  return (
    <div className="bb-part">
      <div className="bb-part__icon">
        <BrickIcon long={part.long} short={part.short} color={part.color} />
      </div>
      <div className="bb-part__text">
        <span className="bb-part__count">{part.count}×</span>
        <span className="bb-part__name">
          {part.short}×{part.long}
        </span>
        <span className="bb-part__color">{colorOf(part.color).name}</span>
        {note ? <span className="bb-part__note">{note}</span> : null}
      </div>
    </div>
  );
}

function difficulty(n: number) {
  if (n <= 60) return { label: "Easy", tone: "easy" };
  if (n <= 200) return { label: "Medium", tone: "medium" };
  if (n <= 600) return { label: "Hard", tone: "hard" };
  return { label: "Expert", tone: "expert" };
}

function partsText(title: string, build: Build) {
  const lines = build.parts.map((p) => `${p.count}x ${p.name}, ${colorOf(p.color).name}`);
  return `${title}: ${build.bricks.length} bricks\n${lines.join("\n")}`;
}

/* --------------------------------- the view -------------------------------- */

function BrickModelView({ title, shapes, scene: sceneProp }: { title?: string; shapes?: unknown[]; scene?: string }) {
  const streaming = useIsStreaming();
  const ready = useInventoryReady();
  const { items: inventory, useStock, swapColors, setUseStock, setSwapColors } = useInventory();
  const hasInventory = ready && inventorySize(inventory) > 0;
  const shapesKey = JSON.stringify(shapes ?? []);
  const inventoryKey = hasInventory ? JSON.stringify(inventory) : "";
  const build = useMemo(
    () =>
      buildModel(shapes ?? [], hasInventory ? { inventory, useStock, swapColors } : {}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shapesKey, inventoryKey, useStock, swapColors],
  );
  const [tab, setTab] = useState<"build" | "parts" | "mine">("build");
  const suggested: SceneName = isScene(sceneProp) ? sceneProp : guessScene(title);
  const [pickedScene, setPickedScene] = useState<SceneName | null>(null);
  const scene = pickedScene ?? suggested;
  const [rawStep, setStep] = useState(-1); // -1 = overview of the finished model
  const [copied, setCopied] = useState(false);
  const total = build.steps.length;
  const name = title || "Your model";

  // A new design can have fewer steps than the step we were on.
  const step = Math.min(rawStep, total - 1);

  const go = useCallback((n: number) => setStep(Math.max(0, Math.min(total - 1, n))), [total]);

  const onKey = (e: React.KeyboardEvent) => {
    if (step < 0) return;
    if (e.key === "ArrowRight") go(step + 1);
    if (e.key === "ArrowLeft") go(step - 1);
  };

  if (!build.bricks.length) {
    return (
      <div className="bb-model bb-model--empty">
        {streaming ? "Designing your model…" : "This design came out empty. Ask again with a little more detail."}
      </div>
    );
  }

  const [W, H, D] = build.size;
  const diff = difficulty(build.bricks.length);
  const current = step >= 0 ? build.steps[step] : null;
  const colorsUsed = new Set(build.parts.map((p) => p.color)).size;

  const check = build.check;
  const missingCount = check ? check.missing.reduce((n, p) => n + p.count, 0) : 0;

  const copy = async (text = partsText(name, build)) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard can be blocked; nothing else to do */
    }
  };

  return (
    <div className="bb-model" tabIndex={0} onKeyDown={onKey}>
      <div className="bb-model__stats">
        <span className={`bb-chip bb-chip--${diff.tone}`}>{diff.label}</span>
        <span className="bb-chip">{build.bricks.length} bricks</span>
        <span className="bb-chip">{total} steps</span>
        <span className="bb-chip">{build.parts.length} kinds of piece</span>
        <span className="bb-chip">
          {W}×{D} studs · {H} bricks tall
        </span>
        {check ? (
          <button
            className={`bb-chip bb-chip--fit ${missingCount === 0 ? "bb-chip--easy" : "bb-chip--hard"}`}
            onClick={() => setTab("mine")}
          >
            {missingCount === 0 ? "✓ You have every piece" : `You have ${Math.round(check.coverage * 100)}% · ${missingCount} missing`}
          </button>
        ) : ready ? (
          <button className="bb-chip bb-chip--fit bb-chip--invite" onClick={() => setTab("mine")}>
            🧱 Check with my bricks
          </button>
        ) : null}
        <div className="bb-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "build"} onClick={() => setTab("build")}>
            Build
          </button>
          <button role="tab" aria-selected={tab === "parts"} onClick={() => setTab("parts")}>
            Parts list
          </button>
          <button role="tab" aria-selected={tab === "mine"} onClick={() => setTab("mine")}>
            My bricks
          </button>
        </div>
      </div>

      {tab === "build" ? (
        <div className="bb-model__body">
          <div className="bb-model__stage">
            <BrickViewer build={build} step={step} autoRotate={step < 0} scene={scene} />
            <div className="bb-model__hint">Drag to rotate · scroll to zoom</div>
            <label className="bb-scene">
              <span>Scene</span>
              <select value={scene} onChange={(e) => setPickedScene(e.target.value as SceneName)}>
                {SCENES.map((sc) => (
                  <option key={sc} value={sc}>
                    {SCENE_STYLE[sc].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <aside className="bb-model__panel">
            {current ? (
              <>
                <div className="bb-step__head">
                  <div className="bb-step__num">
                    Step {step + 1}
                    <span> / {total}</span>
                  </div>
                  <div className="bb-step__layer">Layer {current.layer + 1} of {H}</div>
                </div>
                <div className="bb-progress">
                  <div style={{ width: `${((step + 1) / total) * 100}%` }} />
                </div>
                <div className="bb-step__label">Add these pieces (glowing in the view):</div>
                <div className="bb-parts bb-parts--step">
                  {current.parts.map((p) => (
                    <PartTile key={p.key} part={p} />
                  ))}
                </div>
                <div className="bb-nav">
                  <button onClick={() => go(step - 1)} disabled={step === 0}>
                    ← Back
                  </button>
                  {step < total - 1 ? (
                    <button className="bb-primary" onClick={() => go(step + 1)}>
                      Next →
                    </button>
                  ) : (
                    <button className="bb-primary" onClick={() => setStep(-1)}>
                      Finish 🎉
                    </button>
                  )}
                </div>
                <input
                  className="bb-slider"
                  type="range"
                  min={0}
                  max={total - 1}
                  value={step}
                  onChange={(e) => go(Number(e.target.value))}
                  aria-label="Jump to step"
                />
                <button className="bb-link" onClick={() => setStep(-1)}>
                  Show the finished model
                </button>
              </>
            ) : (
              <>
                <div className="bb-step__num">{name}</div>
                <p className="bb-overview">
                  {build.bricks.length} bricks in {colorsUsed} colors, built bottom-up in {total} steps. Gather the
                  pieces in the Parts list, then start.
                </p>
                <div className="bb-nav">
                  <button className="bb-primary" onClick={() => go(0)} disabled={streaming}>
                    {streaming ? "Still designing…" : "Start building →"}
                  </button>
                  <button onClick={() => setTab("parts")}>Parts list</button>
                </div>
                {build.warnings.map((w) => (
                  <p key={w} className="bb-warning">
                    {w}
                  </p>
                ))}
              </>
            )}
          </aside>
        </div>
      ) : tab === "mine" ? (
        <div className="bb-fit">
          {check ? (
            <>
              <div className="bb-fit__summary">
                <div className="bb-fit__big">
                  {missingCount === 0 ? "You can build this with your bricks 🎉" : `You have ${check.have} of ${check.need} pieces`}
                </div>
                <div className="bb-progress bb-progress--lg">
                  <div style={{ width: `${check.coverage * 100}%` }} />
                </div>
                <div className="bb-fit__toggles">
                  <label>
                    <input type="checkbox" checked={useStock} onChange={(e) => setUseStock(e.target.checked)} />
                    Plan with the brick sizes I have
                  </label>
                  <label>
                    <input type="checkbox" checked={swapColors} onChange={(e) => setSwapColors(e.target.checked)} />
                    Use similar colors when I run out
                  </label>
                </div>
                {check.swaps.length > 0 && (
                  <div className="bb-fit__swaps">
                    Color swaps:{" "}
                    {check.swaps.map((sw) => (
                      <span key={sw.from} className="bb-chip">
                        <i style={{ background: colorOf(sw.from).hex }} /> {colorOf(sw.from).name} →{" "}
                        <i style={{ background: colorOf(sw.to).hex }} /> {colorOf(sw.to).name}
                      </span>
                    ))}
                  </div>
                )}
                <p className="bb-overview">
                  The steps in the Build tab already follow this plan
                  {useStock ? ", using the sizes you own first" : ""}.
                </p>
              </div>
              {check.missing.length > 0 && (
                <div className="bb-partslist">
                  <div className="bb-partslist__head">
                    <span>Still missing: {missingCount} pieces</span>
                    <button
                      onClick={() =>
                        copy(
                          `Missing for ${name}:\n` +
                            check.missing.map((p) => `${p.count}x ${p.name}, ${colorOf(p.color).name}`).join("\n"),
                        )
                      }
                    >
                      {copied ? "Copied" : "Copy shopping list"}
                    </button>
                  </div>
                  <div className="bb-parts">
                    {check.missing.map((p) => (
                      <PartTile key={p.key} part={p} note="missing" />
                    ))}
                  </div>
                </div>
              )}
              <details className="bb-fit__edit">
                <summary>Edit my bricks</summary>
                <MyBricksEditor compact />
              </details>
            </>
          ) : (
            <>
              <p className="bb-overview">
                Add the bricks you own to see what you already have for this model, what’s missing, and steps
                planned around your pieces.
              </p>
              <MyBricksEditor compact />
            </>
          )}
        </div>
      ) : (
        <div className="bb-partslist">
          <div className="bb-partslist__head">
            <span>
              {build.bricks.length} bricks, {build.parts.length} kinds
            </span>
            <button onClick={() => copy()}>{copied ? "Copied" : "Copy list"}</button>
          </div>
          <div className="bb-parts">
            {build.parts.map((p) => (
              <PartTile key={p.key} part={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ OpenUI component --------------------------- */

const ShapeSchema = z.object({
  shape: z.string().optional(),
  at: z.array(z.number()).optional(),
  size: z.array(z.number()).optional(),
  color: z.string().optional(),
  axis: z.string().optional(),
  slope: z.string().optional(),
  cut: z.boolean().optional(),
  hollow: z.boolean().optional(),
  paint: z.boolean().optional(),
});

export const BrickModel = defineComponent({
  name: "BrickModel",
  description: `Designs a buildable brick model from simple shapes and shows it in 3D with step-by-step instructions and a parts list. The app turns the shapes into standard bricks itself; you only describe the object. shapes is a list of {shape, at, size, color, ...}: shape is box, cylinder, sphere, dome, cone or wedge, filling the box whose min corner is at [x, y, z] and whose size is [width x in studs, height y in bricks, depth z in studs]. y = 0 is the ground. A brick is 1.2 studs tall, so a round ball 10 studs wide is 8 bricks tall. Options: axis for cylinder and cone ("y" default, "x", "z"; a cone points toward "y", "-y", "x", "-x", "z" or "-z"); slope for wedge (the side it rises toward: "+x", "-x", "+z", "-z"); cut: true removes cells; hollow: true keeps a 1-brick shell; paint: true only recolors cells already there. Later shapes paint over earlier ones. Colors: ${COLOR_NAMES.join(", ")}. scene is the backdrop the model is shown in: ${SCENES.join(", ")} (a car on a road, a ship on water, a rocket in space, a plane in the sky, a house on grass).`,
  props: z.object({
    title: z.string(),
    shapes: z.array(ShapeSchema),
    scene: z.enum(SCENES).optional(),
  }),
  component: ({ props }) => (
    <BrickModelView title={props.title} shapes={props.shapes as unknown[]} scene={props.scene} />
  ),
});

export const brickComponents = [BrickModel];
