/** Example designs: the prompt's examples and the /demo page both use these. */
import type { ShapeInput } from "@/lib/bricks/build";

export interface Sample {
  title: string;
  ask: string;
  blurb: string;
  /** The preview backdrop (see SCENES). */
  scene?: string;
  shapes: ShapeInput[];
}

export const CAR: Sample = {
  title: "Red sports car",
  ask: "a car",
  blurb: "A low two-seater with a sloped hood, glass cabin, racing stripe, big wheels with hubcaps and a rear spoiler.",
  scene: "road",
  shapes: [
    { shape: "box", at: [1, 1, 1], size: [20, 1, 8], color: "dark gray" },
    { shape: "box", at: [0, 2, 1], size: [22, 2, 8], color: "red" },
    { shape: "wedge", slope: "-x", at: [14, 4, 1], size: [8, 1, 8], color: "red" },
    { shape: "box", at: [0, 4, 1], size: [7, 1, 8], color: "red" },
    { shape: "box", at: [7, 4, 2], size: [6, 2, 6], color: "trans clear" },
    { shape: "wedge", slope: "-x", at: [13, 4, 2], size: [2, 2, 6], color: "trans clear" },
    { shape: "box", at: [7, 6, 2], size: [6, 1, 6], color: "red" },
    { shape: "box", at: [0, 5, 1], size: [2, 1, 8], color: "black" },
    { shape: "cylinder", axis: "z", at: [3, 0, 0], size: [5, 5, 2], color: "black" },
    { shape: "cylinder", axis: "z", at: [15, 0, 0], size: [5, 5, 2], color: "black" },
    { shape: "cylinder", axis: "z", at: [3, 0, 8], size: [5, 5, 2], color: "black" },
    { shape: "cylinder", axis: "z", at: [15, 0, 8], size: [5, 5, 2], color: "black" },
    { shape: "box", at: [5, 2, 0], size: [1, 1, 1], color: "light gray", paint: true },
    { shape: "box", at: [17, 2, 0], size: [1, 1, 1], color: "light gray", paint: true },
    { shape: "box", at: [5, 2, 9], size: [1, 1, 1], color: "light gray", paint: true },
    { shape: "box", at: [17, 2, 9], size: [1, 1, 1], color: "light gray", paint: true },
    { shape: "box", at: [21, 3, 1], size: [1, 1, 2], color: "trans yellow", paint: true },
    { shape: "box", at: [21, 3, 7], size: [1, 1, 2], color: "trans yellow", paint: true },
    { shape: "box", at: [21, 2, 3], size: [1, 1, 4], color: "black", paint: true },
    { shape: "box", at: [0, 3, 1], size: [1, 1, 2], color: "trans red", paint: true },
    { shape: "box", at: [0, 3, 7], size: [1, 1, 2], color: "trans red", paint: true },
    { shape: "box", at: [14, 4, 4], size: [8, 1, 2], color: "white", paint: true },
    { shape: "box", at: [7, 6, 4], size: [6, 1, 2], color: "white", paint: true },
    { shape: "box", at: [0, 4, 4], size: [7, 2, 2], color: "white", paint: true },
    { shape: "box", at: [-1, 2, 3], size: [1, 1, 1], color: "light gray" },
    { shape: "box", at: [-1, 2, 6], size: [1, 1, 1], color: "light gray" },
  ],
};

/** Scales a design up: positions and sizes grow, thin details stay at least 1 thick. */
export function scaleShapes(shapes: ShapeInput[], f: number): ShapeInput[] {
  const v = (a: unknown, min: number) =>
    Array.isArray(a) ? a.map((n) => Math.max(min, Math.round(Number(n) * f))) : a;
  return shapes.map((sh) => ({ ...sh, at: v(sh.at, -999), size: v(sh.size, 1) }));
}

export const SPACESHIP: Sample = {
  title: "Star fighter",
  ask: "a spaceship",
  blurb: "A swept-wing fighter with a glass cockpit, twin engines and a tail fin.",
  scene: "space",
  shapes: scaleShapes([
    { shape: "cylinder", axis: "x", at: [0, 1, 3], size: [16, 4, 4], color: "white" },
    { shape: "cone", axis: "x", at: [16, 1, 3], size: [5, 4, 4], color: "white" },
    { shape: "dome", at: [11, 5, 4], size: [4, 1, 2], color: "trans blue" },
    { shape: "box", at: [3, 2, -1], size: [10, 1, 4], color: "light gray" },
    { shape: "box", at: [4, 2, -3], size: [7, 1, 2], color: "light gray" },
    { shape: "box", at: [5, 2, -5], size: [4, 1, 2], color: "red" },
    { shape: "box", at: [3, 2, 7], size: [10, 1, 4], color: "light gray" },
    { shape: "box", at: [4, 2, 11], size: [7, 1, 2], color: "light gray" },
    { shape: "box", at: [5, 2, 13], size: [4, 1, 2], color: "red" },
    { shape: "wedge", slope: "-x", at: [0, 5, 4], size: [5, 4, 2], color: "dark gray" },
    { shape: "cylinder", axis: "x", at: [1, 0, 0], size: [6, 2, 2], color: "dark gray" },
    { shape: "cylinder", axis: "x", at: [1, 0, 8], size: [6, 2, 2], color: "dark gray" },
    { shape: "box", at: [0, 0, 0], size: [1, 2, 2], color: "trans red" },
    { shape: "box", at: [0, 0, 8], size: [1, 2, 2], color: "trans red" },
    { shape: "box", at: [8, 1, 3], size: [1, 4, 4], color: "red", paint: true },
  ], 1.6),
};

export const STATION: Sample = {
  title: "Moon-sized battle station",
  ask: "a death star",
  blurb: "A fan-made sphere station 36 studs across: hollow gray hull, a dark equator trench and a dish, on a stand.",
  scene: "space",
  shapes: [
    { shape: "sphere", at: [0, 3, 0], size: [36, 30, 36], color: "dark gray", hollow: true },
    { shape: "box", at: [0, 18, 0], size: [36, 1, 36], color: "black", paint: true },
    { shape: "sphere", at: [21, 21, -1], size: [10, 8, 5], color: "light gray", paint: true },
    { shape: "sphere", at: [24, 24, -1], size: [4, 3, 4], color: "black", paint: true },
    { shape: "cylinder", at: [14, 0, 14], size: [8, 4, 8], color: "black" },
  ],
};

export const ROBOT: Sample = {
  title: "Truck robot",
  ask: "a transformer robot",
  blurb: "A fan-made robot with truck wheels on its legs, a windshield chest and a blue helmet.",
  scene: "city",
  shapes: scaleShapes([
    { shape: "box", at: [0, 0, 0], size: [3, 1, 4], color: "dark gray" },
    { shape: "box", at: [5, 0, 0], size: [3, 1, 4], color: "dark gray" },
    { shape: "box", at: [0, 1, 1], size: [3, 6, 2], color: "blue" },
    { shape: "box", at: [5, 1, 1], size: [3, 6, 2], color: "blue" },
    { shape: "cylinder", axis: "x", at: [-1, 2, 0], size: [1, 3, 3], color: "black" },
    { shape: "cylinder", axis: "x", at: [8, 2, 0], size: [1, 3, 3], color: "black" },
    { shape: "box", at: [0, 7, 0], size: [8, 2, 3], color: "light gray" },
    { shape: "box", at: [-1, 9, 0], size: [10, 6, 4], color: "red" },
    { shape: "box", at: [0, 12, 0], size: [4, 2, 1], color: "trans blue", paint: true },
    { shape: "box", at: [5, 12, 0], size: [4, 2, 1], color: "trans blue", paint: true },
    { shape: "box", at: [1, 9, 0], size: [7, 2, 1], color: "light gray", paint: true },
    { shape: "box", at: [-3, 13, 0], size: [2, 2, 4], color: "red" },
    { shape: "box", at: [9, 13, 0], size: [2, 2, 4], color: "red" },
    { shape: "box", at: [-3, 7, 1], size: [2, 6, 2], color: "light gray" },
    { shape: "box", at: [9, 7, 1], size: [2, 6, 2], color: "light gray" },
    { shape: "box", at: [-3, 5, 1], size: [2, 2, 2], color: "dark gray" },
    { shape: "box", at: [9, 5, 1], size: [2, 2, 2], color: "dark gray" },
    { shape: "box", at: [3, 15, 1], size: [2, 1, 2], color: "dark gray" },
    { shape: "box", at: [2, 16, 0], size: [4, 3, 4], color: "blue" },
    { shape: "box", at: [3, 17, 0], size: [2, 1, 1], color: "trans yellow", paint: true },
    { shape: "box", at: [3, 19, 1], size: [2, 1, 2], color: "blue" },
  ], 1.6),
};

export const TUGBOAT: Sample = {
  title: "Harbor tugboat",
  ask: "a boat",
  blurb: "A sturdy red tug with a white wheelhouse, a black funnel and a pointed bow.",
  scene: "water",
  shapes: scaleShapes([
    { shape: "box", at: [0, 0, 0], size: [12, 2, 6], color: "red" },
    { shape: "box", at: [12, 0, 1], size: [2, 2, 4], color: "red" },
    { shape: "box", at: [14, 1, 2], size: [1, 1, 2], color: "red" },
    { shape: "box", at: [0, 1, 0], size: [15, 1, 6], color: "white", paint: true },
    { shape: "box", at: [5, 2, 1], size: [5, 3, 4], color: "white" },
    { shape: "box", at: [5, 3, 1], size: [5, 1, 4], color: "trans blue", paint: true },
    { shape: "box", at: [4, 5, 1], size: [7, 1, 4], color: "dark blue" },
    { shape: "cylinder", at: [1, 2, 2], size: [2, 4, 2], color: "black" },
    { shape: "box", at: [1, 4, 2], size: [2, 1, 2], color: "yellow", paint: true },
    { shape: "box", at: [7, 6, 2], size: [1, 3, 1], color: "dark gray" },
    { shape: "box", at: [12, 2, 2], size: [1, 1, 2], color: "black" },
  ], 1.6),
};

export const SAMPLES = [CAR, SPACESHIP, STATION, ROBOT, TUGBOAT];

/** Ideas that fit the Starter box: the prompt's example answer to "What can I build with my bricks?". */
export const STARTER_IDEAS = [
  { title: "Mini race car", blurb: "A low blue racer with yellow stripes and black wheels.", bricks: "~30 bricks" },
  { title: "Little house", blurb: "White walls, a red roof, a door and two windows.", bricks: "~60 bricks" },
  { title: "Tugboat", blurb: "A red hull with a white cabin and a black funnel.", bricks: "~45 bricks" },
];

export const MINI_RACER: Sample = {
  title: "Mini race car",
  ask: "What can I build with my bricks?",
  blurb: "Fits your Starter box: a low blue racer with yellow stripes, black wheels and a glass windshield.",
  scene: "road",
  shapes: [
    { shape: "box", at: [1, 0, 0], size: [2, 1, 1], color: "black" },
    { shape: "box", at: [7, 0, 0], size: [2, 1, 1], color: "black" },
    { shape: "box", at: [1, 0, 5], size: [2, 1, 1], color: "black" },
    { shape: "box", at: [7, 0, 5], size: [2, 1, 1], color: "black" },
    { shape: "box", at: [0, 1, 0], size: [10, 1, 6], color: "blue" },
    { shape: "box", at: [0, 2, 1], size: [10, 1, 4], color: "blue" },
    { shape: "box", at: [0, 2, 2], size: [10, 1, 2], color: "yellow", paint: true },
    { shape: "box", at: [5, 3, 2], size: [1, 1, 2], color: "trans clear" },
    { shape: "box", at: [2, 3, 1], size: [3, 1, 4], color: "white" },
    { shape: "box", at: [0, 3, 1], size: [1, 1, 4], color: "red" },
    { shape: "box", at: [9, 2, 1], size: [1, 1, 1], color: "trans yellow", paint: true },
    { shape: "box", at: [9, 2, 4], size: [1, 1, 1], color: "trans yellow", paint: true },
  ],
};
