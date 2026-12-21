"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group,
  HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Object3D, PMREMGenerator, PointsMaterial, Quaternion, Shape, SRGBColorSpace, Sprite,
  SpriteMaterial, Texture, TextureLoader, TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { makeGlow, makeSunDisc, makeTexture } from "../texture";
import { worlds, type World } from "@/data/worlds";
import type { Work } from "@/data/works";
import { input, sky, telemetry, type Phase } from "./input";
import { Blocks, Runner } from "./Toys";

type Props = { world: World; works: Work[]; hidden: number; onNear: (i: number) => void; onPick: (i: number) => void };

const EYE = 1.55;
const SUN_DIR = new Vector3(0.55, 0.62, -0.56).normalize();

// ── where things stand ──────────────────────────────────────────
function fib(n: number) {
  const out: Vector3[] = [], g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y); out.push(new Vector3(Math.cos(g * i) * r, y, Math.sin(g * i) * r)); }
  return out;
}
function step(n: Vector3, dir: Vector3, angle: number) { return n.clone().multiplyScalar(Math.cos(angle)).addScaledVector(dir, Math.sin(angle)).normalize(); }
function basis(n: Vector3) {
  const a = Math.abs(n.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  const t1 = new Vector3().crossVectors(n, a).normalize();
  return [t1, new Vector3().crossVectors(n, t1).normalize()];
}

export function layout(works: Work[]) {
  const R = works.length ? Math.max(9, Math.sqrt(works.length) * 2.7) : 8;
  const groups = [...new Set(works.map((w) => w.group))];
  const north = new Vector3(0, 1, 0);
  // the first group stands just ahead of where you land; the rest spread around the planet
  const anchors: Vector3[] = [];
  if (groups.length) anchors.push(step(north, new Vector3(0, 0, -1), 8 / R));
  const cands = fib(240);
  while (anchors.length < groups.length) {
    let best = cands[0], bestScore = -1;
    for (const c of cands) {
      const score = Math.min(c.angleTo(north) * 0.8, ...anchors.map((a) => c.angleTo(a)));
      if (score > bestScore) { bestScore = score; best = c; }
    }
    anchors.push(best.clone());
  }
  const spots = works.map((w) => {
    const gi = groups.indexOf(w.group), i = works.filter((x) => x.group === w.group).indexOf(w);
    const a = anchors[gi], [t1, t2] = basis(a);
    const d = 2.1 + 1.7 * Math.sqrt(i), th = i * 2.39996 + gi;
    const dir = t1.clone().multiplyScalar(Math.cos(th)).addScaledVector(t2, Math.sin(th));
    return step(a, dir, d / R);
  });
  return { R, groups, anchors, spots };
}

// ── pieces ───────────────────────────────────────────────────────
function useEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => { env.dispose(); pm.dispose(); scene.environment = null; };
  }, [gl, scene]);
}

function Planet({ world, R }: { world: World; R: number }) {
  const map = useMemo(() => makeTexture(world.colour, world.surface, 2), [world]);
  const air = useRef<Mesh>(null);
  // the glow of the atmosphere only shows from orbit; standing inside it would cover the whole view for nothing
  useFrame(({ camera }) => { if (air.current) air.current.visible = camera.position.length() > R * 1.06 + 0.5; });
  const tint = useMemo(() => new Color(world.colour).lerp(new Color("#9fb6ff"), 0.45), [world]);
  return (
    <group>
      <mesh>
        <sphereGeometry args={[R, 128, 96]} />
        <meshLambertMaterial map={map} />
      </mesh>
      <mesh ref={air} scale={1.06}>
        <sphereGeometry args={[R, 64, 48]} />
        <meshBasicMaterial color={tint} transparent opacity={0.07} side={BackSide} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Rocks({ world, R, avoid }: { world: World; R: number; avoid: Vector3[] }) {
  const ref = useRef<InstancedMesh>(null);
  const count = Math.round(R * 9);
  useEffect(() => {
    const m = ref.current!; const o = new Object3D(); let k = 0, seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let tries = 0; k < count && tries < count * 6; tries++) {
      const n = new Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize();
      if (avoid.some((a) => a.angleTo(n) * R < 1.4) || Math.acos(MathUtils.clamp(n.y, -1, 1)) * R < 3.2) continue;
      const s = 0.08 + Math.pow(rnd(), 3) * 0.55;
      o.position.copy(n).multiplyScalar(R - s * 0.25);
      o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), n);
      o.rotateY(rnd() * 6.28); o.rotateX(rnd() * 0.6);
      o.scale.set(s, s * (0.6 + rnd() * 0.5), s);
      o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
  }, [R, avoid, count]);
  const colour = useMemo(() => new Color(world.colour).multiplyScalar(0.45), [world]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={colour} roughness={1} flatShading />
    </instancedMesh>
  );
}

// ── day and night ────────────────────────────────────────────────
// The sun circles the little planet. How high it stands over the astronaut sets the sky, the light and the time of day.
type Cycle = { sun: Vector3; day: number; dusk: number };
const DAY_SECONDS = 180;          // one full day; nights pass three times faster
const SKIP_SECONDS = 12;          // fast-forward speed for the time button (seconds per full day)
const NIGHT_BG = new Color("#03040a"), DUSK_BG = new Color("#b4513a");
const WARM = new Color("#ff9a5a"), NOON = new Color("#fff1dc");
const SKY_NIGHT = new Color("#26305c"), SKY_DAY = new Color("#cfe0ff");
const GLOW_DUSK = new Color("#ff7a3a"), GLOW_DAY = new Color("#ffb060");
const sunAt = (theta: number, out: Vector3) => out.set(0.28, Math.cos(theta), -Math.sin(theta)).normalize();

function Daylight({ world, cycle }: { world: World; cycle: Cycle }) {
  const scene = useThree((s) => s.scene);
  const sunL = useRef<DirectionalLight>(null), moonL = useRef<DirectionalLight>(null), hemi = useRef<HemisphereLight>(null);
  const theta = useRef(-0.8); // land mid-morning
  const skipFrom = useRef<Phase | null>(null);
  const bg = useMemo(() => new Color(), []);
  const dayBg = useMemo(() => new Color("#4a7fc8").lerp(new Color(world.colour), 0.22), [world]);
  useEffect(() => { scene.background = bg; return () => { scene.background = null; scene.environmentIntensity = 1; }; }, [scene, bg]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1), th = theta.current, up = telemetry.up;
    sunAt(th, cycle.sun);
    const e = up.dot(cycle.sun);                                     // 1 = overhead, 0 = horizon, below 0 = night
    const rising = up.y * -Math.sin(th) + up.z * -Math.cos(th) > 0;
    const phase: Phase = e < -0.1 ? "Night" : rising ? "Day" : e > 0.3 ? "Afternoon" : "Evening";

    let rate = ((Math.PI * 2) / DAY_SECONDS) * (phase === "Night" ? 3 : 1);
    if (sky.skip) {
      if (!skipFrom.current) skipFrom.current = phase;
      if (phase !== skipFrom.current) { sky.skip = false; skipFrom.current = null; }
      else rate = (Math.PI * 2) / SKIP_SECONDS;
    }
    theta.current += rate * dt;
    sky.phase = phase;

    const day = MathUtils.smoothstep(e, -0.08, 0.35);
    const dusk = Math.max(0, 1 - Math.abs(e - 0.04) / 0.22);        // the warm band around sunrise and sunset
    cycle.day = day; cycle.dusk = dusk;
    bg.copy(NIGHT_BG).lerp(dayBg, day).lerp(DUSK_BG, dusk * 0.55);
    scene.environmentIntensity = 0.3 + 0.7 * day;
    if (sunL.current) {
      sunL.current.position.copy(cycle.sun).multiplyScalar(50);
      sunL.current.intensity = 2.6 * MathUtils.smoothstep(e, -0.04, 0.25);
      sunL.current.color.copy(WARM).lerp(NOON, MathUtils.smoothstep(e, 0.05, 0.5));
    }
    if (moonL.current) { moonL.current.position.copy(cycle.sun).multiplyScalar(-50); moonL.current.intensity = 0.45 * (1 - day); }
    if (hemi.current) { hemi.current.intensity = 0.25 + 0.45 * day; hemi.current.color.copy(SKY_NIGHT).lerp(SKY_DAY, day); }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={["#b9c4ff", "#2a1a12", 0.55]} />
      <directionalLight ref={sunL} position={SUN_DIR.clone().multiplyScalar(50)} intensity={2.4} color="#ffe2c0" />
      <directionalLight ref={moonL} intensity={0} color="#8ea6ff" />
    </>
  );
}

function Sky({ world, cycle }: { world: World; cycle: Cycle }) {
  const starMat = useRef<PointsMaterial>(null);
  const glowSpr = useRef<Sprite>(null), discSpr = useRef<Sprite>(null), moonSpr = useRef<Sprite>(null);
  useFrame(() => {
    const s = cycle.sun;
    if (starMat.current) starMat.current.opacity = 0.85 * Math.pow(1 - cycle.day, 1.5);
    if (glowSpr.current) {
      glowSpr.current.position.copy(s).multiplyScalar(300);
      glowSpr.current.scale.setScalar(70 + 50 * cycle.dusk);
      (glowSpr.current.material as SpriteMaterial).color.copy(GLOW_DUSK).lerp(GLOW_DAY, 1 - cycle.dusk);
    }
    discSpr.current?.position.copy(s).multiplyScalar(299);
    moonSpr.current?.position.copy(s).multiplyScalar(-299);
  });
  const stars = useMemo(() => {
    const g = new BufferGeometry(), n = 2600, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = new Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(380); p.set([v.x, v.y, v.z], i * 3); }
    g.setAttribute("position", new BufferAttribute(p, 3));
    return g;
  }, []);
  const disc = useMemo(() => makeSunDisc(), []);
  const glow = useMemo(() => makeGlow("rgba(255,190,90,.9)"), []);
  // the other verses hang in the sky
  const others = useMemo(() => worlds.filter((w) => w.id !== world.id).map((w, i, all) => {
    const a = (i / all.length) * Math.PI * 2 + 0.6;
    return { w, pos: new Vector3(Math.cos(a) * 150, 40 + Math.sin(a * 2) * 30, Math.sin(a) * 150), map: makeTexture(w.colour, w.surface, 1) };
  }), [world]);
  return (
    <group>
      <points geometry={stars}><pointsMaterial ref={starMat} size={1.1} sizeAttenuation={false} color="#e9e6ff" transparent opacity={0.85} depthWrite={false} /></points>
      <sprite ref={glowSpr} position={SUN_DIR.clone().multiplyScalar(300)} scale={70}><spriteMaterial map={glow} color="#ffb060" transparent opacity={0.8} depthWrite={false} blending={AdditiveBlending} /></sprite>
      <sprite ref={discSpr} position={SUN_DIR.clone().multiplyScalar(299)} scale={30}><spriteMaterial map={disc} transparent depthWrite={false} /></sprite>
      <sprite ref={moonSpr} position={SUN_DIR.clone().multiplyScalar(-299)} scale={16}><spriteMaterial map={disc} color="#cfd8ff" transparent depthWrite={false} /></sprite>
      {others.map(({ w, pos, map }) => (
        <mesh key={w.id} position={pos}><sphereGeometry args={[w.size * 9, 32, 24]} /><meshStandardMaterial map={map} roughness={0.9} /></mesh>
      ))}
    </group>
  );
}

// a metal dog tag on a post, with the work printed on both faces
const TAG_W = 0.66, TAG_H = 0.9, TAG_D = 0.03;
function tagShape() {
  const s = new Shape(), w = TAG_W / 2, h = TAG_H / 2, r = 0.11;
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const hole = new Shape(); hole.absarc(0, h - 0.075, 0.035, 0, Math.PI * 2, true); s.holes.push(hole);
  return s;
}
function useParts() {
  return useMemo(() => {
    const plate = new ExtrudeGeometry(tagShape(), { depth: TAG_D, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 });
    plate.translate(0, 0, -TAG_D / 2);
    const post = new CylinderGeometry(0.035, 0.05, 2.2, 8); post.translate(0, 1.1, 0);
    const arm = new CylinderGeometry(0.025, 0.025, 0.55, 6); arm.rotateZ(Math.PI / 2); arm.translate(0.26, 2.12, 0);
    const chain = new CylinderGeometry(0.008, 0.008, 0.2, 4); chain.translate(0.5, 2.02, 0);
    const ring = new TorusGeometry(0.045, 0.01, 6, 12); ring.translate(0.5, 1.92, 0);
    const stand = mergeGeometries([post, arm, chain, ring])!;
    const metal = new MeshStandardMaterial({ color: "#d6d9de", metalness: 0.9, roughness: 0.28 });
    const dark = new MeshStandardMaterial({ color: "#3a3734", metalness: 0.6, roughness: 0.5 });
    return { plate, stand, metal, dark };
  }, []);
}

function cover(t: Texture, aspect: number) {
  const img = t.image as { width: number; height: number };
  const a = img.width / img.height;
  if (a > aspect) { t.repeat.set(aspect / a, 1); t.offset.set((1 - aspect / a) / 2, 0); } else { t.repeat.set(1, a / aspect); t.offset.set(0, (1 - a / aspect) / 2); }
  t.colorSpace = SRGBColorSpace; t.needsUpdate = true;
}

function Tag({ work, spot, R, i, parts, hidden, onPick }: { work: Work; spot: Vector3; R: number; i: number; parts: ReturnType<typeof useParts>; hidden: boolean; onPick: (i: number) => void }) {
  const swing = useRef<Group>(null);
  const [front, back] = useMemo(() => {
    const t = new TextureLoader().load(work.tag, (tx) => { cover(tx, 0.52 / 0.7); cover(b, 0.52 / 0.7); });
    const b = t.clone();
    return [t, b];
  }, [work.tag]);
  const q = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), spot).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (i * 1.7) % 6.28)), [spot, i]);
  useFrame(({ clock }) => {
    const g = swing.current; if (!g) return;
    const t = clock.elapsedTime;
    g.rotation.y = Math.sin(t * 0.5 + i) * 0.7;
    g.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.05;
  });
  return (
    <group position={spot.clone().multiplyScalar(R)} quaternion={q}>
      <mesh geometry={parts.stand} material={parts.dark} />
      <group position={[0.5, 1.92, 0]}>
        <group ref={swing} visible={!hidden}>
          <group position={[0, -TAG_H / 2 + 0.02, 0]}
            onClick={(e) => { e.stopPropagation(); if (e.distance < 7) onPick(i); }}
            onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
            <mesh geometry={parts.plate} material={parts.metal} />
            <mesh position={[0, -0.04, TAG_D / 2 + 0.014]}><planeGeometry args={[0.52, 0.7]} /><meshBasicMaterial map={front} toneMapped={false} /></mesh>
            <mesh position={[0, -0.04, -TAG_D / 2 - 0.014]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.52, 0.7]} /><meshBasicMaterial map={back} toneMapped={false} /></mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

function sign(text: string, sub: string) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#14110f"; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 3; g.strokeRect(8, 8, 496, 144);
  g.fillStyle = "#f3eee6"; g.textAlign = "center";
  let size = 46; g.font = `500 ${size}px Axiforma, sans-serif`;
  while (g.measureText(text.toUpperCase()).width > 460 && size > 20) { size -= 2; g.font = `500 ${size}px Axiforma, sans-serif`; }
  g.fillText(text.toUpperCase(), 256, 80);
  g.fillStyle = "#e0b36a"; g.font = "500 24px Axiforma, sans-serif"; g.fillText(sub, 256, 124);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
function Signpost({ at, R, text, sub }: { at: Vector3; R: number; text: string; sub: string }) {
  const map = useMemo(() => sign(text, sub), [text, sub]);
  const q = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), at), [at]);
  const board = useRef<Group>(null);
  // the board always turns to face you
  useFrame(({ camera }) => {
    const b = board.current; if (!b) return;
    const local = b.parent!.worldToLocal(camera.position.clone());
    b.rotation.y = Math.atan2(local.x, local.z);
  });
  return (
    <group position={at.clone().multiplyScalar(R)} quaternion={q}>
      <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.05, 0.07, 2.4, 8]} /><meshStandardMaterial color="#2a2522" roughness={0.6} metalness={0.4} /></mesh>
      <group ref={board} position={[0, 2.55, 0]}>
        <mesh><boxGeometry args={[2.3, 0.72, 0.06]} /><meshStandardMaterial color="#14110f" roughness={0.7} /></mesh>
        <mesh position={[0, 0, 0.032]}><planeGeometry args={[2.24, 0.7]} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>
        <mesh position={[0, 0, -0.032]} rotation={[0, Math.PI, 0]}><planeGeometry args={[2.24, 0.7]} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>
      </group>
    </group>
  );
}

function Beacon({ R }: { R: number }) {
  const at = useMemo(() => step(new Vector3(0, 1, 0), new Vector3(0, 0, -1), 6 / R), [R]);
  const q = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), at), [at]);
  const lamp = useRef<Sprite>(null);
  const glow = useMemo(() => makeGlow("rgba(255,60,40,.95)"), []);
  useFrame(({ clock }) => { if (lamp.current) lamp.current.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(clock.elapsedTime * 3)); });
  return (
    <group position={at.clone().multiplyScalar(R)} quaternion={q}>
      <mesh position={[0, 1.3, 0]}><cylinderGeometry args={[0.04, 0.06, 2.6, 8]} /><meshStandardMaterial color="#cfd2d6" metalness={0.9} roughness={0.3} /></mesh>
      <mesh position={[0.36, 2.35, 0]}><planeGeometry args={[0.7, 0.45]} /><meshStandardMaterial color="#A00000" side={2} /></mesh>
      <sprite ref={lamp} position={[0, 2.7, 0]} scale={0.9}><spriteMaterial map={glow} color="#ff3020" transparent depthWrite={false} blending={AdditiveBlending} /></sprite>
    </group>
  );
}

// ── the astronaut ────────────────────────────────────────────────
function Astronaut({ R, spots, anchors, solid, hidden, onNear, onPick }: { R: number; spots: Vector3[]; anchors: Vector3[]; solid: Vector3[]; hidden: number; onNear: (i: number) => void; onPick: (i: number) => void }) {
  const q = useRef(new Quaternion());
  const pitch = useRef(-1.25);
  const born = useRef(-1);
  const near = useRef(-2);
  const calm = useMemo(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const v = useMemo(() => ({ up: new Vector3(), d: new Vector3(), axis: new Vector3(), rot: new Quaternion(), pq: new Quaternion(), fwd: new Vector3(), to: new Vector3(), x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0) }), []);
  // jumping section by section: a short hop along the planet to stand in front of the next collection's signpost
  const cursor = useRef(-1);
  const walked = useRef(false);
  const hop = useRef<null | { q0: Quaternion; q1: Quaternion; p0: number; t0: number; dur: number; lift: number }>(null);
  useEffect(() => { telemetry.tags = spots; telemetry.radius = R; telemetry.landed = false; telemetry.at = -1; input.jump = 0; }, [spots, R]);

  const startHop = (dir: number, t: number) => {
    const n = anchors.length;
    v.up.set(0, 1, 0).applyQuaternion(q.current);
    // after walking about, carry on from whichever section is closest
    let base = cursor.current;
    if (walked.current || base < 0) {
      let best = Infinity; base = -1;
      if (walked.current) anchors.forEach((a, i) => { const d = v.up.angleTo(a); if (d < best) { best = d; base = i; } });
    }
    const target = base < 0 ? (dir > 0 ? 0 : n - 1) : (((base + dir) % n) + n) % n;
    const s = anchors[target];
    // stand on our side of the signpost, a few steps back, facing it
    const toward = v.up.clone().addScaledVector(s, -v.up.dot(s));
    if (toward.lengthSq() < 1e-6) toward.copy(basis(s)[0]);
    const stand = step(s, toward.normalize(), 3.4 / R);
    const face = s.clone().addScaledVector(stand, -s.dot(stand)).normalize();
    const right = new Vector3().crossVectors(face, stand);
    const q1 = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, stand, face.clone().negate()));
    const dist = v.up.angleTo(stand) * R;
    hop.current = { q0: q.current.clone(), q1, p0: pitch.current, t0: t, dur: calm ? 0.05 : MathUtils.clamp(0.6 + dist * 0.05, 0.7, 1.8), lift: calm ? 0 : Math.min(3, 0.4 + dist * 0.15) };
    cursor.current = target; telemetry.at = target; walked.current = false;
  };

  useFrame(({ camera, clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20), t = clock.elapsedTime;
    if (born.current < 0) born.current = t;
    const land = Math.min(1, (t - born.current) / (calm ? 0.6 : 2.8));
    const ease = 1 - Math.pow(1 - land, 3);
    const ready = land >= 1;
    if (ready && !telemetry.landed) telemetry.landed = true;

    if (input.jump) {
      const dir = input.jump; input.jump = 0;
      if (ready && !input.frozen && anchors.length) startHop(dir, t);
    }
    let lift = 0;
    if (hop.current) {
      const h = hop.current, k = Math.min(1, (t - h.t0) / h.dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      q.current.slerpQuaternions(h.q0, h.q1, e);
      pitch.current = MathUtils.lerp(h.p0, -0.08, e);
      lift = Math.sin(Math.PI * k) * h.lift;
      if (k >= 1) hop.current = null;
    }

    let fwd = 0, strafe = 0, turn = 0, run = 1;
    if (ready && !input.frozen && !hop.current) {
      const k = input.keys;
      if (k.has("w") || k.has("arrowup")) fwd += 1;
      if (k.has("s") || k.has("arrowdown")) fwd -= 1;
      if (k.has("a")) strafe -= 1;
      if (k.has("d")) strafe += 1;
      if (k.has("arrowleft")) turn += 1;
      if (k.has("arrowright")) turn -= 1;
      if (k.has("shift")) run = 1.7;
      fwd += -input.joy.y; turn += -input.joy.x * 0.9;
      // drag to look around
      q.current.multiply(v.rot.setFromAxisAngle(v.y, -input.look.x * 0.0042));
      pitch.current = MathUtils.clamp(pitch.current - input.look.y * 0.0036, -1.15, 0.85);
    }
    input.look.x = input.look.y = 0;
    if (turn) q.current.multiply(v.rot.setFromAxisAngle(v.y, turn * 1.9 * dt));
    const moving = ready && (fwd || strafe);
    if (moving || turn) walked.current = true;
    if (moving) {
      v.d.set(strafe, 0, -fwd).normalize().multiplyScalar(4.2 * run * dt).applyQuaternion(q.current);
      v.up.set(0, 1, 0).applyQuaternion(q.current);
      v.axis.crossVectors(v.up, v.d);
      const len = v.axis.length();
      if (len > 1e-6) q.current.premultiply(v.rot.setFromAxisAngle(v.axis.divideScalar(len), v.d.length() / R));
    }
    // posts are solid: step around them
    v.up.set(0, 1, 0).applyQuaternion(q.current);
    if (!hop.current) for (const s of solid) {
      const gap = v.up.angleTo(s) * R;
      if (gap < 1.15) { // posts, the tags swinging off them, and signposts
        v.axis.crossVectors(s, v.up); const l = v.axis.length();
        if (l > 1e-6) q.current.premultiply(v.rot.setFromAxisAngle(v.axis.divideScalar(l), (1.15 - gap) / R));
      }
    }
    q.current.normalize();
    if (!ready) pitch.current = MathUtils.lerp(-1.3, -0.12, ease);

    const bob = moving && !calm ? Math.sin(t * 9 * run) * 0.045 : 0;
    const height = ready ? EYE + bob + lift : MathUtils.lerp(36, EYE, ease);
    v.up.set(0, 1, 0).applyQuaternion(q.current);
    camera.position.copy(v.up).multiplyScalar(R + height);
    camera.quaternion.copy(q.current).multiply(v.pq.setFromAxisAngle(v.x, pitch.current));

    telemetry.up.copy(v.up);
    telemetry.forward.set(0, 0, -1).applyQuaternion(q.current);
    telemetry.right.set(1, 0, 0).applyQuaternion(q.current);

    // the closest tag you are facing can be picked up
    let best = -1, bestD = 3.4;
    if (ready) {
      camera.getWorldDirection(v.fwd);
      spots.forEach((s, i) => {
        if (i === hidden) return;
        const d = v.up.angleTo(s) * R;
        if (d < bestD) {
          v.to.copy(s).multiplyScalar(R).addScaledVector(s, 1.45).sub(camera.position).normalize();
          if (v.to.dot(v.fwd) > 0.45) { best = i; bestD = d; }
        }
      });
    }
    if (best !== near.current) { near.current = best; onNear(best); }
    if (input.pickNow) { input.pickNow = false; if (best >= 0 && !input.frozen) onPick(best); }
  });
  return null;
}

function Halo({ R, spots, near }: { R: number; spots: Vector3[]; near: number }) {
  const glow = useMemo(() => makeGlow("rgba(255,225,170,.9)"), []);
  const s = near >= 0 ? spots[near] : null;
  if (!s) return null;
  return (
    <sprite position={s.clone().multiplyScalar(R + 1.45)} scale={1.8}>
      <spriteMaterial map={glow} color="#ffd9a0" transparent opacity={0.55} depthWrite={false} blending={AdditiveBlending} />
    </sprite>
  );
}

function World3D({ world, works, hidden, near, onNear, onPick }: Props & { near: number }) {
  useEnvironment();
  const { R, groups, anchors, spots } = useMemo(() => layout(works), [works]);
  const parts = useParts();
  const avoid = useMemo(() => [...spots, ...anchors], [spots, anchors]);
  const solid = useMemo(() => (works.length ? [...spots, ...anchors] : [step(new Vector3(0, 1, 0), new Vector3(0, 0, -1), 6 / R)]), [spots, anchors, works.length, R]);
  const cycle = useMemo<Cycle>(() => ({ sun: SUN_DIR.clone(), day: 1, dusk: 0 }), []);
  // sections with something extra to play with, found by their collection id
  const sectionId = (g: string) => works.find((w) => w.group === g)?.key.replace(/-\d+$/, "") ?? "";
  const blockAt = groups.findIndex((g) => sectionId(g) === "creative-block");
  const runAt = groups.findIndex((g) => sectionId(g) === "case-file");
  return (
    <>
      <Daylight world={world} cycle={cycle} />
      <Sky world={world} cycle={cycle} />
      <Planet world={world} R={R} />
      <Rocks world={world} R={R} avoid={avoid} />
      {groups.map((g, k) => <Signpost key={g} at={anchors[k]} R={R} text={g}
        sub={`${works.filter((w) => w.group === g).length} tags${k === blockAt ? " · kick the blocks about" : k === runAt ? " · catch him if you can" : ""}`} />)}
      {works.map((w, i) => <Tag key={w.key} work={w} spot={spots[i]} R={R} i={i} parts={parts} hidden={i === hidden} onPick={onPick} />)}
      {!works.length && <Beacon R={R} />}
      {blockAt >= 0 && <Blocks at={anchors[blockAt]} R={R} solid={solid} />}
      {runAt >= 0 && <Runner at={anchors[runAt]} R={R} />}
      <Halo R={R} spots={spots} near={near} />
      <Astronaut R={R} spots={spots} anchors={anchors} solid={solid} hidden={hidden} onNear={onNear} onPick={onPick} />
    </>
  );
}

export default function LandScene(props: Props & { near: number }) {
  return (
    <Canvas dpr={[1, 1.25]} camera={{ fov: 62, near: 0.05, far: 900, position: [0, 40, 0] }} gl={{ powerPreference: "high-performance", antialias: true }}>
      <World3D {...props} />
    </Canvas>
  );
}
