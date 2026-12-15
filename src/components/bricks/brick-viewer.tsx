"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { buildEnvironment, SCENE_STYLE, type Environment, type SceneName } from "@/components/bricks/scenes";
import { colorOf, type Build } from "@/lib/bricks/build";

const BRICK_H = 1.2;
const GAP = 0.04;

export interface BrickViewerProps {
  build: Build;
  /** Show bricks up to and including this step; the step itself is highlighted. -1 = finished model. */
  step: number;
  height?: number;
  autoRotate?: boolean;
  /** Backdrop: road, space, water… */
  scene?: SceneName;
}

interface SceneState {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  root: THREE.Group;
  highlight: THREE.MeshBasicMaterial;
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  env: Environment | null;
  frame: number;
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const studGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);

/** A rotatable 3D view of a build at a given step, with the step's new bricks glowing. */
export function BrickViewer({ build, step, height = 540, autoRotate = false, scene = "studio" }: BrickViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef<SceneState | null>(null);

  // Set up the renderer once.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch {
      el.textContent = "3D view needs WebGL, which this browser has turned off.";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1.6);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(0.8, 2, 1.2);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-1.2, 0.6, -0.8);
    scene.add(fill);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotateSpeed = 1.2;

    const root = new THREE.Group();
    scene.add(root);
    const highlight = new THREE.MeshBasicMaterial({
      color: 0xffc83d,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });

    const s: SceneState = { renderer, scene, camera, controls, root, highlight, hemi, sun, env: null, frame: 0 };
    state.current = s;

    const resize = () => {
      const w = el.clientWidth || 600;
      const h = el.clientHeight || height;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const tick = (t: number) => {
      highlight.opacity = 0.22 + 0.2 * (0.5 + 0.5 * Math.sin(t / 260));
      s.env?.update(t);
      controls.update();
      renderer.render(scene, camera);
      s.frame = requestAnimationFrame(tick);
    };
    s.frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(s.frame);
      ro.disconnect();
      controls.dispose();
      disposeGroup(root);
      s.env?.dispose();
      highlight.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      state.current = null;
    };
  }, [height]);

  // Frame the camera whenever a new build arrives.
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    const [W, H, D] = build.size;
    const span = Math.max(W, H * BRICK_H, D, 6);
    // Frame the model tightly: fit its bounding sphere, seen from the front-right and a little above.
    const radius = Math.max(4, 0.5 * Math.hypot(W, H * BRICK_H, D));
    // Tall models (robots, towers) need a little more room above and below.
    const tallness = Math.min(1, Math.max(0, (H * BRICK_H) / Math.max(W, D, 1) - 1));
    const dist = radius * (2.75 + 0.45 * tallness);
    const dir = new THREE.Vector3(1.1, 0.75, 1.3).normalize();
    s.controls.target.set(0, (H * BRICK_H) / 2.2, 0);
    s.camera.position.copy(dir.multiplyScalar(dist)).add(s.controls.target);
    s.camera.near = span / 100;
    s.camera.far = span * 20;
    s.camera.updateProjectionMatrix();
    s.controls.update();
  }, [build]);

  useEffect(() => {
    if (state.current) state.current.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  // The backdrop: ground, props, lighting and haze for the scene.
  const [W, H, D] = build.size;
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    if (s.env) {
      s.scene.remove(s.env.group);
      s.env.dispose();
    }
    const env = buildEnvironment(scene, Math.max(W, 1), Math.max(H, 1) * BRICK_H, Math.max(D, 1));
    s.env = env;
    s.scene.add(env.group);
    const style = SCENE_STYLE[scene];
    s.hemi.color.set(style.hemi[0]);
    s.hemi.groundColor.set(style.hemi[1]);
    s.hemi.intensity = style.hemi[2];
    s.sun.color.set(style.sun[0]);
    s.sun.intensity = style.sun[1];
    const span = Math.max(W, H * BRICK_H, D, 8);
    s.scene.fog = style.haze !== undefined ? new THREE.Fog(style.haze, span * 2.5, span * 7) : null;
  }, [scene, W, H, D]);

  // Rebuild the bricks for this step.
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    disposeGroup(s.root);
    s.root.clear();
    const [W, , D] = build.size;
    const ox = -W / 2;
    const oz = -D / 2;
    const all = step < 0;
    const shown = build.bricks.filter((b) => all || b.step <= step);
    const current = all ? [] : shown.filter((b) => b.step === step);

    // Which cells are filled, so hidden studs are skipped.
    const filled = new Set<string>();
    for (const b of shown)
      for (let dx = 0; dx < b.w; dx++) for (let dz = 0; dz < b.d; dz++) filled.add(`${b.x + dx},${b.y},${b.z + dz}`);

    const opaque = shown.filter((b) => !colorOf(b.color).transparent);
    const clear = shown.filter((b) => colorOf(b.color).transparent);

    const addBricks = (list: typeof shown, transparent: boolean) => {
      if (!list.length) return;
      const mat = new THREE.MeshStandardMaterial({
        roughness: transparent ? 0.1 : 0.38,
        metalness: 0,
        transparent,
        opacity: transparent ? 0.55 : 1,
        depthWrite: !transparent,
      });
      const mesh = new THREE.InstancedMesh(boxGeo, mat, list.length);
      const studCount = list.reduce(
        (n, b) => n + countVisibleStuds(b, filled),
        0,
      );
      const studs = new THREE.InstancedMesh(studGeo, mat, Math.max(1, studCount));
      studs.count = studCount;
      const m = new THREE.Matrix4();
      const c = new THREE.Color();
      let si = 0;
      list.forEach((b, i) => {
        m.makeScale(b.w - GAP, BRICK_H - GAP, b.d - GAP);
        m.setPosition(ox + b.x + b.w / 2, b.y * BRICK_H + BRICK_H / 2, oz + b.z + b.d / 2);
        mesh.setMatrixAt(i, m);
        c.set(colorOf(b.color).hex);
        mesh.setColorAt(i, c);
        for (let dx = 0; dx < b.w; dx++)
          for (let dz = 0; dz < b.d; dz++) {
            if (filled.has(`${b.x + dx},${b.y + 1},${b.z + dz}`)) continue;
            m.makeTranslation(ox + b.x + dx + 0.5, (b.y + 1) * BRICK_H + 0.1, oz + b.z + dz + 0.5);
            studs.setMatrixAt(si, m);
            studs.setColorAt(si, c);
            si++;
          }
      });
      s.root.add(mesh, studs);
    };
    addBricks(opaque, false);
    addBricks(clear, true);

    if (current.length) {
      const glow = new THREE.InstancedMesh(boxGeo, s.highlight, current.length);
      const m = new THREE.Matrix4();
      current.forEach((b, i) => {
        m.makeScale(b.w + 0.12, BRICK_H + 0.22, b.d + 0.12);
        m.setPosition(ox + b.x + b.w / 2, b.y * BRICK_H + BRICK_H / 2 + 0.05, oz + b.z + b.d / 2);
        glow.setMatrixAt(i, m);
      });
      s.root.add(glow);
    }

  }, [build, step]);

  // Up to `height`, but never taller than a laptop window leaves room for (header, stats and composer).
  const minHeight = `max(320px, min(${height}px, calc(100vh - 230px)))`;
  return <div ref={host} className="bb-viewer" style={{ minHeight, background: SCENE_STYLE[scene].sky }} />;
}

function countVisibleStuds(b: { x: number; y: number; z: number; w: number; d: number }, filled: Set<string>) {
  let n = 0;
  for (let dx = 0; dx < b.w; dx++)
    for (let dz = 0; dz < b.d; dz++) if (!filled.has(`${b.x + dx},${b.y + 1},${b.z + dz}`)) n++;
  return n;
}

function disposeGroup(g: THREE.Group) {
  g.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry !== boxGeo && mesh.geometry !== studGeo) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material;
    // The shared highlight material lives as long as the viewer.
    if (mat && mat.type !== "MeshBasicMaterial") mat.dispose();
  });
}
