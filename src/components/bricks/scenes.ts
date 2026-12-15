/**
 * Backdrops for the 3D preview: a road for cars, space for ships, water for boats…
 * Each scene is a CSS sky behind a transparent canvas, plus a ground, props and lighting in three.js.
 * Props are placed outside the model's footprint so they never cover it.
 */
import * as THREE from "three";

export const SCENES = [
  "studio",
  "road",
  "city",
  "grass",
  "forest",
  "water",
  "space",
  "sky",
  "desert",
  "snow",
  "night",
] as const;
export type SceneName = (typeof SCENES)[number];

export interface SceneStyle {
  label: string;
  /** CSS background of the stage. */
  sky: string;
  /** Fog color, matching the bottom of the sky, so the ground fades into the horizon. */
  haze?: number;
  hemi: [number, number, number]; // sky color, ground color, intensity
  sun: [number, number]; // color, intensity
}

export const SCENE_STYLE: Record<SceneName, SceneStyle> = {
  studio: {
    label: "Studio",
    sky: "radial-gradient(circle at 50% 30%, #ffffff, #e9edf3 75%)",
    hemi: [0xffffff, 0x8a8f98, 1.6],
    sun: [0xffffff, 1.8],
  },
  road: {
    label: "Road",
    sky: "linear-gradient(#6fb6f0 0%, #b9dcf7 55%, #e4f1fb 100%)",
    haze: 0xd9ecf9,
    hemi: [0xdff1ff, 0x6b7a5a, 1.5],
    sun: [0xfff3dc, 2.0],
  },
  city: {
    label: "City",
    sky: "linear-gradient(#8fb3d9 0%, #c9d8e8 60%, #e6ebf1 100%)",
    haze: 0xdfe6ee,
    hemi: [0xe8f0ff, 0x707680, 1.5],
    sun: [0xfff1dd, 1.8],
  },
  grass: {
    label: "Meadow",
    sky: "linear-gradient(#5aa9ec 0%, #a8d4f5 55%, #e8f5e3 100%)",
    haze: 0xdcefe0,
    hemi: [0xe5f4ff, 0x5f8a45, 1.5],
    sun: [0xfff4d6, 2.0],
  },
  forest: {
    label: "Forest",
    sky: "linear-gradient(#7fb6d8 0%, #c2dccb 60%, #d7e6d2 100%)",
    haze: 0xcfe0cc,
    hemi: [0xe0f2e6, 0x3f6b35, 1.45],
    sun: [0xfff0cc, 1.8],
  },
  water: {
    label: "Sea",
    sky: "linear-gradient(#4f9fe6 0%, #a5d2f4 50%, #d6ecfa 100%)",
    haze: 0xc9e3f5,
    hemi: [0xe4f4ff, 0x2c6c96, 1.55],
    sun: [0xfff6e0, 2.1],
  },
  space: {
    label: "Space",
    sky: "radial-gradient(ellipse at 30% 20%, #2b2560 0%, #121233 45%, #05050f 100%)",
    hemi: [0xb9c6ff, 0x1a1530, 1.1],
    sun: [0xffffff, 2.6],
  },
  sky: {
    label: "Sky",
    sky: "linear-gradient(#3f8fe0 0%, #8cc4f2 55%, #d9eefc 100%)",
    hemi: [0xeaf6ff, 0x9fc3e0, 1.6],
    sun: [0xfff8e8, 2.0],
  },
  desert: {
    label: "Desert",
    sky: "linear-gradient(#f2a65a 0%, #f7cf8f 50%, #fbe8c4 100%)",
    haze: 0xf6e2bd,
    hemi: [0xfff0d8, 0xb08850, 1.5],
    sun: [0xffe2b0, 2.2],
  },
  snow: {
    label: "Snow",
    sky: "linear-gradient(#9fb8d2 0%, #d5e1ec 55%, #f2f6fa 100%)",
    haze: 0xeef3f8,
    hemi: [0xf2f7ff, 0xc9d6e4, 1.6],
    sun: [0xffffff, 1.7],
  },
  night: {
    label: "Night",
    sky: "linear-gradient(#070b24 0%, #18225a 55%, #2c3a75 100%)",
    haze: 0x24306a,
    hemi: [0x9fb2ff, 0x1c2238, 1.15],
    sun: [0xcfd9ff, 1.5],
  },
};

/** Words in a model's name that suggest a scene, most specific first. */
const HINTS: [SceneName, RegExp][] = [
  ["space", /\b(space|star ?ship|starfighter|star fighter|rocket|ufo|satellite|station|planet|moon|astro|galax|alien|death ?star|x-?wing|shuttle|orbit)/i],
  ["water", /\b(boat|ship|yacht|sail|submarine|pirate|tug|ferry|canoe|kayak|whale|fish|shark|dolphin|lighthouse|island|harbou?r|dock)/i],
  ["sky", /\b(plane|jet|airplane|aeroplane|helicopter|drone|glider|bird|eagle|dragon|balloon|blimp|airship|kite)/i],
  ["snow", /\b(snow|igloo|penguin|sled|sleigh|polar|ski|ice|christmas|santa|reindeer|yeti)/i],
  ["desert", /\b(desert|camel|pyramid|sphinx|cactus|cowboy|western|scorpion|oasis)/i],
  ["night", /\b(night|vampire|haunted|ghost|owl|bat\b|halloween)/i],
  ["city", /\b(city|skyscraper|tower|building|office|bus|taxi|police|fire ?truck|ambulance|robot|mech|transformer|street|train|tram)/i],
  ["road", /\b(car|truck|racer|race|van|jeep|tractor|motor|bike|kart|lorry|vehicle|wheel|tank)/i],
  ["forest", /\b(forest|cabin|treehouse|bear|deer|fox|wolf|camp|elf)/i],
  ["grass", /\b(house|home|castle|farm|barn|cottage|tree|garden|dog|cat|horse|cow|sheep|pig|animal|dino|park|windmill|church|bridge|flower)/i],
];

export function isScene(v: unknown): v is SceneName {
  return typeof v === "string" && (SCENES as readonly string[]).includes(v);
}

export function guessScene(...texts: (string | undefined)[]): SceneName {
  const text = texts.filter(Boolean).join(" ");
  for (const [scene, re] of HINTS) if (re.test(text)) return scene;
  return "studio";
}

/* ------------------------------------------------------------------------- */

/** Small seeded random numbers, so props stay in the same place between renders. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mat = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });

function plane(size: number, color: number, y: number, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(size, 64), mat(color, extra));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}

/** The camera starts out toward +x, +z: tall props go in the half behind the model. */
const inCameraView = (x: number, z: number) => x * 0.65 + z * 0.76 > -2;

/** A spot outside the model, on a ring around it, out of the camera's first view. */
function around(r: () => number, inner: number, outer: number) {
  for (let i = 0; i < 40; i++) {
    const ang = r() * Math.PI * 2;
    const dist = inner + r() * (outer - inner);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (!inCameraView(x, z)) return [x, z] as const;
  }
  return [-inner, -inner] as const;
}

function tree(scale: number, leaf = 0x3f8f3a, snowy = false) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.2, 8), mat(0x6b4426));
  trunk.position.y = 1.1;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1 - i * 0.55, 2.4, 9), mat(leaf));
    cone.position.y = 2.6 + i * 1.3;
    g.add(cone);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9 - i * 0.2, 0.8, 9), mat(0xffffff));
      cap.position.y = 3.4 + i * 1.3;
      g.add(cap);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

function roundTree(scale: number, r: () => number) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 8), mat(0x7a4a2a));
  trunk.position.y = 1.2;
  g.add(trunk);
  const greens = [0x4caf50, 0x5cb85c, 0x3e9b45];
  for (let i = 0; i < 3; i++) {
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3 + r() * 0.5, 1), mat(greens[i % 3], { flatShading: true }));
    blob.position.set((r() - 0.5) * 1.2, 3.2 + r() * 0.8, (r() - 0.5) * 1.2);
    g.add(blob);
  }
  g.scale.setScalar(scale);
  return g;
}

function cloud(scale: number, r: () => number) {
  const g = new THREE.Group();
  const white = mat(0xffffff, { roughness: 1, flatShading: true });
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + r() * 0.8, 1), white);
    puff.position.set(i * 1.3 - n * 0.6, r() * 0.6, (r() - 0.5) * 1.2);
    g.add(puff);
  }
  g.scale.setScalar(scale);
  return g;
}

function stars(count: number, radius: number, r: () => number, size = 0.9) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = r() * 2 - 1;
    const t = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    pos.set([Math.cos(t) * s * radius, u * radius, Math.sin(t) * s * radius], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0xffffff, size, sizeAttenuation: false, transparent: true, opacity: 0.9 }),
  );
}

function roadStrip(len: number, width: number, zCenter: number) {
  const g = new THREE.Group();
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(len, width), mat(0x3b3f45, { roughness: 0.95 }));
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.set(0, -0.02, zCenter);
  g.add(asphalt);
  const white = mat(0xf4f4f4, { roughness: 0.6 });
  const dash = new THREE.PlaneGeometry(3, 0.35);
  for (let x = -len / 2; x < len / 2; x += 6) {
    const d = new THREE.Mesh(dash, white);
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, -0.005, zCenter);
    g.add(d);
  }
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.3), white);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, -0.005, zCenter + side * (width / 2 - 0.6));
    g.add(edge);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 1.2), mat(0xc9ccd1));
    curb.position.set(0, 0.15, zCenter + side * (width / 2 + 0.6));
    g.add(curb);
  }
  return g;
}

function building(w: number, h: number, d: number, color: number, r: () => number) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, { roughness: 0.7 }));
  body.position.y = h / 2;
  g.add(body);
  const glass = mat(r() > 0.5 ? 0x9fc6e8 : 0xbcd6ec, { roughness: 0.2, metalness: 0.1 });
  for (let y = 2; y < h - 1; y += 2.4) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 1, d + 0.05), glass);
    band.position.y = y;
    g.add(band);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, 1, d * 0.4), mat(0x8a8f98));
  roof.position.y = h + 0.5;
  g.add(roof);
  return g;
}

function lamp(height: number, glow: boolean) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, height, 8), mat(0x4b5563));
  pole.position.y = height / 2;
  g.add(pole);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 8),
    glow ? new THREE.MeshBasicMaterial({ color: 0xffe9a8 }) : mat(0xf3f4f6),
  );
  head.position.y = height + 0.2;
  g.add(head);
  return g;
}

function cactus(scale: number) {
  const g = new THREE.Group();
  const green = mat(0x4f8a3c, { flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 4, 8), green);
  trunk.position.y = 2;
  g.add(trunk);
  for (const [side, y, h] of [
    [-1, 1.8, 1.6],
    [1, 2.4, 1.3],
  ]) {
    const out = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 8), green);
    out.rotation.z = Math.PI / 2;
    out.position.set(side * 0.9, y, 0);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, h, 8), green);
    up.position.set(side * 1.4, y + h / 2, 0);
    g.add(out, up);
  }
  g.scale.setScalar(scale);
  return g;
}

export interface Environment {
  group: THREE.Group;
  update: (t: number) => void;
  dispose: () => void;
}

/**
 * Builds the backdrop for a model of the given size (W x D studs, H in scene units),
 * centered on the origin with its base at y = 0.
 */
export function buildEnvironment(scene: SceneName, W: number, H: number, D: number): Environment {
  const group = new THREE.Group();
  const span = Math.max(W, D, H, 8);
  const foot = Math.hypot(W, D) / 2 + 3; // keep props outside this radius
  const far = span * 6;
  const r = rng(W * 73856093 + D * 19349663 + Math.round(H * 83492791) + scene.length * 977);
  const updates: ((t: number) => void)[] = [];

  switch (scene) {
    case "studio": {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(W + 4, 0.3, D + 4), mat(0xdfe3e8, { roughness: 0.9 }));
      plate.position.y = -0.15;
      group.add(plate);
      break;
    }

    case "road":
    case "city": {
      const roadW = Math.max(D + 10, 14);
      const roadZ = -roadW / 4 + D / 4; // the model sits in the near lane
      group.add(plane(far, scene === "city" ? 0xb8bcc2 : 0x7cb35a, -0.05));
      group.add(roadStrip(far * 1.6, roadW, roadZ));
      const sideZ = roadZ - roadW / 2 - 3; // far side, away from the camera
      for (let x = -far * 0.6; x < far * 0.6; x += Math.max(14, span * 1.2)) {
        const l = lamp(Math.max(6, span * 0.5), false);
        l.position.set(x + 4, 0, sideZ);
        group.add(l);
      }
      if (scene === "city") {
        const tones = [0xd5d9de, 0xb9c3cf, 0xe8e1d5, 0xc9d1da, 0xa7b4c2];
        const backZ = roadZ - roadW / 2 - 4;
        for (let x = -far * 0.7; x < far * 0.7; ) {
          const w = 6 + r() * 8;
          const h = span * (0.8 + r() * 1.8);
          const b = building(w, h, 6 + r() * 6, tones[Math.floor(r() * tones.length)], r);
          b.position.set(x + w / 2, 0, backZ - 4 - r() * 6);
          group.add(b);
          x += w + 1.5 + r() * 3;
        }
      } else {
        for (let i = 0; i < 14; i++) {
          const zSide = r() > 0.35 ? -1 : 1;
          // Trees on the near side only where they can't block the view.
          const x = zSide > 0 ? -span - r() * far * 0.5 : (r() - 0.5) * far * 1.2;
          const z = roadZ + zSide * (roadW / 2 + 6 + r() * span * 1.5);
          const t = roundTree(1.2 + r() * 0.8, r);
          t.position.set(x, 0, z);
          group.add(t);
        }
      }
      break;
    }

    case "grass":
    case "forest": {
      const forest = scene === "forest";
      group.add(plane(far, forest ? 0x5c8f45 : 0x86c262, -0.05));
      // A dirt patch the model stands on.
      group.add(plane(foot, forest ? 0x7a6a4a : 0x9bcf74, -0.03));
      const n = forest ? 34 : 12;
      for (let i = 0; i < n; i++) {
        const [x, z] = around(r, foot + 3, span * (forest ? 2.6 : 2.4));
        const t = forest || r() > 0.5 ? tree(0.9 + r() * 0.9, forest ? 0x2f6b34 : 0x3f8f3a) : roundTree(1 + r() * 0.6, r);
        t.position.set(x, 0, z);
        t.rotation.y = r() * Math.PI;
        group.add(t);
      }
      const petals = [0xffd23f, 0xff6b8b, 0xffffff, 0xb57bff];
      for (let i = 0; i < (forest ? 10 : 40); i++) {
        const ang = r() * Math.PI * 2;
        const dist = foot + r() * span * 1.6;
        const [x, z] = [Math.cos(ang) * dist, Math.sin(ang) * dist];
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), mat(petals[i % petals.length]));
        f.position.set(x, 0.2, z);
        group.add(f);
      }
      break;
    }

    case "water": {
      const floor = plane(far, 0x1d4e6e, -2.5);
      const sea = plane(far, 0x2d8ccf, 0.55, { transparent: true, opacity: 0.8, roughness: 0.55, metalness: 0 });
      group.add(floor, sea);
      // Ripples that drift around the model.
      const rippleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
      const ripples: THREE.Mesh[] = [];
      for (let i = 0; i < 18; i++) {
        const ang = r() * Math.PI * 2;
        const dist = foot + r() * span * 2.2;
        const [x, z] = [Math.cos(ang) * dist, Math.sin(ang) * dist];
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 24), rippleMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 0.6, z);
        ring.userData.phase = r() * Math.PI * 2;
        ripples.push(ring);
        group.add(ring);
      }
      const island = new THREE.Mesh(new THREE.SphereGeometry(span * 0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe3c78f));
      island.scale.y = 0.25;
      island.position.set(-span * 2.4, 0.3, -span * 2.2);
      const palm = roundTree(1.4, r);
      palm.position.set(-span * 2.4, span * 0.1, -span * 2.2);
      group.add(island, palm);
      updates.push((t) => {
        sea.position.y = 0.55 + Math.sin(t / 900) * 0.08;
        for (const ring of ripples) {
          const p = (t / 1400 + ring.userData.phase) % (Math.PI * 2);
          ring.scale.setScalar(1 + p * 0.6);
          (ring.material as THREE.MeshBasicMaterial).opacity = 0.3;
          ring.visible = p < Math.PI * 1.6;
        }
      });
      break;
    }

    case "space": {
      const field = stars(1400, far * 1.5, r, 1.4);
      group.add(field);
      const planet = new THREE.Mesh(new THREE.SphereGeometry(span * 0.9, 40, 24), mat(0xd9824f, { roughness: 0.9 }));
      planet.position.set(-span * 2.6, span * 0.9, -span * 3.2);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(span * 1.2, span * 1.7, 64),
        new THREE.MeshBasicMaterial({ color: 0xf2d3a6, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
      );
      ring.position.copy(planet.position);
      ring.rotation.set(Math.PI / 2.4, 0.3, 0);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(span * 0.25, 24, 16), mat(0xbfc5d2));
      moon.position.set(span * 2.4, span * 1.6, -span * 2.4);
      group.add(planet, ring, moon);
      updates.push((t) => {
        field.rotation.y = t / 90000;
        planet.rotation.y = t / 20000;
      });
      break;
    }

    case "sky": {
      for (let i = 0; i < 14; i++) {
        const [x, z] = around(r, foot + 4, span * 3);
        const c = cloud(1.4 + r() * 1.6, r);
        c.position.set(x, -span * 0.8 + r() * span * 1.6, z);
        c.userData.speed = 0.4 + r();
        group.add(c);
        updates.push((t) => {
          c.position.x = x + Math.sin(t / 6000 + c.userData.speed * 3) * 1.5;
        });
      }
      break;
    }

    case "desert": {
      group.add(plane(far, 0xe7c88f, -0.05));
      for (let i = 0; i < 8; i++) {
        const [x, z] = around(r, foot + 6, span * 3);
        const dune = new THREE.Mesh(new THREE.SphereGeometry(span * (0.4 + r() * 0.5), 20, 10), mat(0xdcb878));
        dune.scale.y = 0.18;
        dune.position.set(x, 0, z);
        group.add(dune);
      }
      for (let i = 0; i < 9; i++) {
        const [x, z] = around(r, foot + 2, span * 2.2);
        const c = cactus(0.7 + r() * 0.7);
        c.position.set(x, 0, z);
        c.rotation.y = r() * Math.PI;
        group.add(c);
      }
      const sun = new THREE.Mesh(new THREE.SphereGeometry(span * 0.35, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c2 }));
      sun.position.set(-span * 2.2, span * 1.3, -span * 3.4);
      group.add(sun);
      break;
    }

    case "snow": {
      group.add(plane(far, 0xf5f8fc, -0.05, { roughness: 1 }));
      for (let i = 0; i < 16; i++) {
        const [x, z] = around(r, foot + 3, span * 2.6);
        const t = tree(0.9 + r() * 0.8, 0x2e5e3e, true);
        t.position.set(x, 0, z);
        group.add(t);
      }
      const count = 700;
      const pos = new Float32Array(count * 3);
      const top = span * 2.2;
      for (let i = 0; i < count; i++) pos.set([(r() - 0.5) * span * 5, r() * top, (r() - 0.5) * span * 5], i * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const flakes = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false }));
      group.add(flakes);
      let last = 0;
      updates.push((t) => {
        const dt = last ? Math.min(64, t - last) : 16;
        last = t;
        const a = geo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < count; i++) {
          let y = a.getY(i) - dt * 0.004 * (1 + (i % 5) * 0.2);
          if (y < 0) y += top;
          a.setY(i, y);
          a.setX(i, a.getX(i) + Math.sin(t / 1200 + i) * 0.004);
        }
        a.needsUpdate = true;
      });
      break;
    }

    case "night": {
      group.add(plane(far, 0x263247, -0.05));
      group.add(plane(foot + 2, 0x34405a, -0.03));
      group.add(stars(900, far * 1.5, r, 1.2));
      const moon = new THREE.Mesh(new THREE.SphereGeometry(span * 0.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfdf6d8 }));
      moon.position.set(span * 2.2, span * 2, -span * 3);
      group.add(moon);
      for (let i = 0; i < 6; i++) {
        const [x, z] = around(r, foot + 2, span * 1.8);
        const l = lamp(Math.max(5, span * 0.45), true);
        l.position.set(x, 0, z);
        group.add(l);
        const glow = new THREE.PointLight(0xffd88a, 6, span * 0.8, 1.6);
        glow.position.set(x, Math.max(5, span * 0.45), z);
        group.add(glow);
      }
      for (let i = 0; i < 8; i++) {
        const [x, z] = around(r, foot + 4, span * 2.6);
        const t = tree(1 + r() * 0.6, 0x1f3d2a);
        t.position.set(x, 0, z);
        group.add(t);
      }
      break;
    }
  }

  return {
    group,
    update: (t) => updates.forEach((u) => u(t)),
    dispose: () =>
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const material = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((x) => x.dispose());
        else material?.dispose();
      }),
  };
}
