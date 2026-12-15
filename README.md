# BrickBuddy

**Name anything. Build it in bricks.**

BrickBuddy is a generative UI app built with [OpenUI](https://openui.com) for the Burn The Chat buildathon (Application track). Type *"a car"*, *"a spaceship"*, *"a death star"* or *"a transformer robot"*. The AI designs it as a brick model, and the answer is a working instruction booklet:

- a **3D model** you can rotate and zoom, shown **in a scene that fits it**: cars on a road, ships at sea, rockets in space, planes among clouds, houses on a meadow (11 scenes; the AI picks one, and the Scene menu lets you switch)
- **step-by-step instructions**, built bottom-up, with the new bricks glowing at each step (Next / Back, a slider, arrow keys)
- **the pieces for each step**: size, color and how many
- the **full parts list** for the whole model, with a Copy button
- difficulty, brick count, step count and size
- big, detailed models by default (a car is about 22 studs long and 130 bricks; a battle station is about 1,000 bricks), with buttons to make it smaller or simpler, add detail or change colors
- **My bricks:** save the bricks you own, ask *"What can I build?"*, and see exactly what you have and what's missing for every model (see Phase 2 below)

![car](docs/car.png)

## Run it

You need Node.js 20+ and a free OpenUI account.

```bash
npm install
npx @openuidev/cli@latest generate-api-key   # opens your browser, writes THESYS_API_KEY to .env
npm run dev
```

Open http://localhost:3000 and try a starter prompt.

**No API key yet?** Open http://localhost:3000/demo for four sample builds (car, spaceship, robot, sphere battle station) plus the My bricks and "What can I build?" screens, rendered with the real components and no model. It's handy for recording the demo video.

## How it works

The AI is good at picturing an object but bad at placing hundreds of bricks one by one. So the work is split:

1. **The model** describes the object as simple shapes: boxes, cylinders, spheres, domes, cones and wedges, plus `cut` (holes), `hollow` (shells) and `paint` (windows, stripes). For example, a sports car is a red box, four black wheel cylinders, a glass cabin and painted lights.
2. **The brick engine** (`src/lib/bricks/build.ts`, runs in the browser) fills the shapes into a stud grid. It packs each layer into the biggest standard bricks that fit (2×8 down to 1×1), turning direction every layer so joints overlap, then splits the build into steps and counts every part.
3. **The 3D viewer** (`src/components/bricks/brick-viewer.tsx`, three.js) draws the bricks with studs and highlights the current step.

Because code places the bricks, the instructions always match the model, whatever the user asks for, and the same answer always gives the same steps. A 400-brick sphere is designed and packed in about 10 ms.

The model writes OpenUI Lang like this:

```
model = BrickModel("Red sports car", shapes)
shapes = [
  {shape: "box", at: [0, 1, 0], size: [12, 2, 6], color: "red"},
  {shape: "cylinder", axis: "z", at: [1, 0, -1], size: [3, 3, 1], color: "black"},
  {shape: "box", at: [11, 2, 1], size: [1, 1, 1], color: "trans yellow", paint: true}
]
```

Units: x and z are studs, y is bricks (a brick is 1.2 studs tall). The optional third argument is the scene, e.g. `BrickModel("Red sports car", shapes, "road")`. When the AI leaves it out, the app guesses one from the title ("boat" → sea, "rocket" → space).

| Piece | File |
| --- | --- |
| Brick colors and sizes | `src/lib/bricks/catalog.ts` |
| Brick engine: shapes → bricks → steps → parts | `src/lib/bricks/build.ts` |
| Sample designs (prompt examples and /demo) | `src/lib/bricks/samples.ts` |
| Prompt rules and examples | `src/lib/bricks/prompt.ts` |
| `BrickModel` OpenUI component (stats, steps, parts list) | `src/components/bricks/brick-model.tsx` |
| 3D viewer | `src/components/bricks/brick-viewer.tsx` |
| Scenes: studio, road, city, meadow, forest, sea, space, sky, desert, snow, night | `src/components/bricks/scenes.ts` |
| Library = built-in intelligent UI library + `BrickModel` | `src/lib/library.ts` |

After changing a component or the prompt, run `npm run generate` to refresh `src/generated/spec.json`. `npm run dev` runs it automatically.

## Phase 2: build with the bricks you own

Users can save the bricks they own, and BrickBuddy plans around them.

- **Always one tap away.** A **🧱 My bricks** button sits in the top bar on every screen (and in the mobile header). It shows how many bricks you've saved, or a "New" badge until it's first opened. The welcome screen points to it, and every model has a "Check with my bricks" chip.
- **My bricks.** Add pieces by size, color and count, start from a ready-made box (Starter box, 184 pieces; Big classic box, 652 pieces), or paste a list such as `12x red 2x4`, `navy 1x4 x5` or the app's own "Copy list" output. Counts can be changed with − / +. The collection is saved in the browser, so it's still there next visit.
- **What can I build?** Sends a short question ("What can I build with my 184 bricks?"). The saved list itself goes to the AI with every request (`myBricks` in the request body, added to the system prompt in `src/app/api/chat/route.ts`), so follow-ups like "Build the house with my bricks" also know your pieces. The AI suggests three builds that fit and gives instructions for the best one.
- **Fit check on every model.** Each build shows "You have 97% · 2 missing" and a **My bricks** tab with:
  - **Plan with the brick sizes I have:** the packer uses the sizes you own first, using more, smaller bricks when needed, and the build steps follow this plan.
  - **Use similar colors when I run out:** a color you lack is swapped for the nearest one you have, brick by brick.
  - what's still missing, with a **Copy shopping list** button.

How much the planner helps, measured on the sample builds:

| Model | Box | Sizes only | + similar colors |
| --- | --- | --- | --- |
| Red sports car | Starter box | 73% | 97% |
| Star fighter | Starter box | 54% | 100% |
| Truck robot | Starter box | 53% | 99% |
| Truck robot | Big classic box | 99% | 100% |
| Sphere station (460 bricks) | Big classic box | 17% | 69% |

| Piece | File |
| --- | --- |
| Inventory-aware packing, color swaps, fit check | `src/lib/bricks/build.ts` (`buildModel(shapes, { inventory, useStock, swapColors })`) |
| Kits, list parsing, the summary sent to the AI | `src/lib/bricks/inventory.ts` |
| Saved collection (zustand + localStorage) | `src/lib/bricks/inventory-store.ts` |
| `MyBricks` OpenUI component | `src/components/bricks/my-bricks.tsx` |
| Top-bar button and side panel | `src/components/bricks/my-bricks-panel.tsx` |

**Ideas for later:** scan your bricks with the camera; prefer brick colors only where they show and use any color inside; give each suggestion a "you own 100%" badge computed in the app instead of estimated by the AI.

## Public deploys

- **Each visitor gets their own chats.** A cookie gives every browser an anonymous id (`src/lib/visitor.ts`), so visitors never see each other's history.
- **Requests are capped** so a public link can't run up your OpenUI bill: 30 per visitor per hour and 600 in all per hour by default (`src/lib/rate-limit.ts`; change them with `RATE_LIMIT_PER_VISITOR_PER_HOUR` and `RATE_LIMIT_TOTAL_PER_HOUR`). Counts are kept in server memory, so they're approximate across server instances.

## Deploy

```bash
npm run deploy            # preview on Vercel, via the OpenUI CLI
```

## Buildathon submission checklist (closes December 20)

- [ ] Name: **BrickBuddy**. One line: *"Name anything, or tell it which bricks you own, and get a 3D brick model with step-by-step instructions, a parts list and what you're missing."*
- [ ] Track: **Application (Slow Burn)**
- [ ] Public GitHub repo link
- [ ] ~1 minute demo video (script below)
- [ ] Public post on X or LinkedIn tagging @openuidev with the project link
- [ ] Optional try-it link (`npm run deploy -- --prod`)

**Demo video script (~60 s):**
1. (0–8 s) Type "a spaceship". The 3D model streams in and rotates.
2. (8–25 s) Click Start building. Step through: the new bricks glow, and the panel shows which pieces to add.
3. (25–35 s) Open the Parts list and copy it.
4. (35–45 s) Ask "a death star". It builds a big sphere station; drag the slider halfway to show the inside of the shell.
5. (45–60 s) Open My bricks, tap Starter box, then "What can I build?". Show the ideas, the "You have every piece" badge and the missing list on a bigger model. End with "Built with OpenUI."

---

Brick-built models in BrickBuddy are original designs. The app isn't affiliated with any toy brand; models of famous designs are fan-made and inspired by the original.
