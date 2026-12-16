"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Object3D, PerspectiveCamera, Sprite, SpriteMaterial } from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStarburst } from "./useStarburst";
import { CanvasTexture, Group, SRGBColorSpace, Vector2, Vector3 } from "three";

// Small caption with a hairline leader, anchored at the planet and always the same size on screen.
type Box = { x0: number; y0: number; x1: number; y1: number; rank: number };
const discs = new Map<string, { x: number; y: number; r: number }>(); // globes and sun on screen
const boxes = new Map<string, Box>(); // where every caption sits on screen this frame

// Tell the captions where a globe is on screen (r = its world radius).
export function useDisc(id: string, ref: { current: Object3D | null }, radius: number) {
  const v = useMemo(() => new Vector3(), []);
  useEffect(() => () => { discs.delete(id); }, [id]);
  useFrame((state) => {
    const o = ref.current; if (!o) return;
    const { camera, size: sz } = state;
    o.getWorldPosition(v);
    const dist = v.distanceTo(camera.position);
    const fov = (camera as PerspectiveCamera).fov ?? 45;
    const r = (radius / (dist * Math.tan((fov * Math.PI) / 360))) * (sz.height / 2);
    v.project(camera);
    discs.set(id, { x: (v.x * 0.5 + 0.5) * sz.width, y: (-v.y * 0.5 + 0.5) * sz.height, r });
  });
}

// Captions never sit on top of each other: of two that collide, the one nearer the viewer stays, the other fades out.
export function Label({ text, sub, position, id, priority = 0 }: { text: string; sub?: string; colour?: string; position: [number, number, number]; id: string; priority?: number }) {
  const spr = useRef<Sprite>(null);
  const mat = useRef<SpriteMaterial>(null);
  const metrics = useRef({ w: 100, top: 40, base: 104 });
  const family = typeof document === "undefined" ? "sans-serif" : getComputedStyle(document.body).fontFamily;
  const [ready, setReady] = useState(false);
  const dark = useStarburst();
  const ink = dark ? "#FF8A7A" : "#8F0000";
  const plate = dark ? "rgba(2,5,15,.78)" : "rgba(252,250,248,.97)";
  useEffect(() => { document.fonts?.load(`500 28px ${family}`).then(() => setReady(true)); }, [family]);
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 224;
    const g = c.getContext("2d")!;
    g.scale(2, 2);
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.font = `500 28px ${family}`;
    const w1 = g.measureText(text).width;
    g.font = `400 20px ${family}`;
    const w2 = sub ? g.measureText(sub).width : 0;
    const w = Math.max(w1, w2) + 18;
    const base = 104; // the hairline sits on the bottom edge
    metrics.current = { w, top: (sub ? base - 38 : base - 10) - 27, base };
    // a soft plate keeps the red readable over orbits and other globes
    const top = (sub ? base - 38 : base - 10) - 27;
    g.fillStyle = plate; g.beginPath(); g.roundRect(0, top, w + 6, base + 7 - top, 3); g.fill();
    g.strokeStyle = dark ? "rgba(255,138,122,.35)" : "rgba(143,0,0,.28)"; g.lineWidth = 1; g.stroke();
    g.fillStyle = ink;
    g.font = `500 28px ${family}`; g.fillText(text, 10, sub ? base - 38 : base - 10);
    if (sub) { g.font = `400 20px ${family}`; g.fillStyle = dark ? "rgba(255,138,122,.82)" : "rgba(160,0,0,.8)"; g.fillText(sub, 10, base - 10); }
    g.strokeStyle = ink; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(1, base); g.lineTo(w, base); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(2, base, 3.2, 0, 7); g.fill();
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    return t;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, sub, family, ready, dark]);
  const size = 2.5; // caption size: raise to make every globe caption bigger
  const k = useThree((state) => (state.size.width < 700 ? 41 / (state.size.height * 0.0328 * size) : 1));
  const v = useMemo(() => new Vector3(), []);
  useEffect(() => () => { boxes.delete(id); }, [id]);
  useFrame((state, d) => {
    const sp = spr.current, m = mat.current;
    if (!sp || !m) return;
    const { camera, size: sz } = state;
    sp.getWorldPosition(v);
    const dist = v.distanceTo(camera.position);
    v.project(camera);
    const H = sz.height, hp = sp.scale.y * H * 0.828, wp = sp.scale.x * H * 0.828;
    const ax = (v.x * 0.5 + 0.5) * sz.width, ay = (-v.y * 0.5 + 0.5) * H;
    const yTop = ay + 0.03 * hp - hp, { w, top, base } = metrics.current;
    const me: Box = { x0: ax, x1: ax + ((w + 6) / 512) * wp, y0: yTop + (top / 112) * hp, y1: yTop + ((base + 7) / 112) * hp, rank: priority * 1000 - dist };
    boxes.set(id, me);
    let hidden = false;
    boxes.forEach((o, k) => { if (k !== id && o.rank > me.rank && o.x0 < me.x1 + 10 && o.x1 > me.x0 - 10 && o.y0 < me.y1 + 8 && o.y1 > me.y0 - 8) hidden = true; });
    discs.forEach((c, k) => {
      if (k === id) return;
      const nx = Math.max(me.x0 - 3, Math.min(c.x, me.x1 + 3)), ny = Math.max(me.y0 - 3, Math.min(c.y, me.y1 + 3));
      if ((nx - c.x) ** 2 + (ny - c.y) ** 2 < (c.r + 2) ** 2) hidden = true;
    });
    m.opacity = MathUtils.damp(m.opacity, hidden ? 0 : 1, hidden ? 40 : 12, Math.min(d, 1 / 30));
  });
  return (
    <sprite ref={spr} position={position} center={new Vector2(0, 0.03)} scale={[0.15 * k * size, 0.0328 * k * size, 1]} renderOrder={10} raycast={() => null}>
      <spriteMaterial ref={mat} map={map} sizeAttenuation={false} depthTest={false} transparent />
    </sprite>
  );
}

const routes = [
  { rx: 8, rz: 5, y: 1.8, speed: 0.17, start: 0, colour: "#171310" },
  { rx: 5.5, rz: 7, y: -1.2, speed: -0.12, start: 2, colour: "#57110B" },
  { rx: 9.5, rz: 3.5, y: 0.9, speed: 0.09, start: 4, colour: "#BE1E14" },
];

function Ship({ route, still }: { route: (typeof routes)[number]; still: boolean }) {
  const dark = useStarburst();
  const ref = useRef<Group>(null);
  const t = useRef(route.start);
  const next = useMemo(() => new Vector3(), []);
  const at = (a: number, v: Vector3) =>
    v.set(Math.cos(a) * route.rx, route.y + Math.sin(a * 3) * 0.35, Math.sin(a) * route.rz);
  useFrame((_, d) => {
    if (!still) t.current += Math.min(d, 1 / 30) * route.speed;
    at(t.current, ref.current!.position);
    ref.current!.lookAt(at(t.current + Math.sign(route.speed) * 0.05, next));
  });
  return (
    <group ref={ref} scale={0.8}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.11, 0.5, 8]} /><meshStandardMaterial color={dark ? "#E9DFC2" : "#2A211A"} metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[0, 0, -0.13]}><boxGeometry args={[0.55, 0.02, 0.14]} /><meshStandardMaterial color={route.colour} /></mesh>
      <mesh position={[0, 0, -0.65]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.06, 0.75, 8, 1, true]} /><meshBasicMaterial color={dark ? "#FFD27A" : route.colour} transparent opacity={0.5} depthWrite={false} /></mesh>
    </group>
  );
}

export function Ships({ still }: { still: boolean }) {
  return <>{routes.map((r) => <Ship key={r.colour} route={r} still={still} />)}</>;
}
