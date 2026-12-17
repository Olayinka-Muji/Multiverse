"use client";
// Things to play with on a planet: loose letter blocks at The Creative Block, and a creative on the run at the Case File.
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { telemetry } from "./input";

const Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const AXES = [new Vector3(1, 0, 0), new Vector3(-1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, -1, 0), new Vector3(0, 0, 1), new Vector3(0, 0, -1)];

function basis(n: Vector3) {
  const a = Math.abs(n.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  const t1 = new Vector3().crossVectors(n, a).normalize();
  return [t1, new Vector3().crossVectors(n, t1).normalize()];
}
// the direction along the ground at n that points away from p
function away(n: Vector3, p: Vector3, out: Vector3) {
  out.copy(n).multiplyScalar(p.dot(n)).sub(p);
  return out.lengthSq() < 1e-10 ? out.copy(basis(n)[0]) : out.normalize();
}
const shadowGeo = new CircleGeometry(0.5, 20);
const shadowMat = new MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.32, depthWrite: false });
const pointer = { over: () => { document.body.style.cursor = "pointer"; }, out: () => { document.body.style.cursor = ""; } };

// ── The Creative Block: concrete blocks you can kick about ───────
// Hollow concrete building blocks (two cores, like a real one), each spray-painted with a letter of CREATIVE BLOCK.
const WORDS = ["CREATIVE", "BLOCK"];
const PAINT = ["#d1241a", "#f2c14e", "#f3eee6", "#3a7bd5", "#2fb37a"];
const BX = 0.39, BY = 0.19, BZ = 0.19; // half sizes: long, tall, deep
const HALF = [BX, BX, BY, BY, BZ, BZ];   // matches AXES

function concrete() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#9b9a96"; g.fillRect(0, 0, 256, 256);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) { // grit
    const l = 120 + rnd() * 70 | 0; g.fillStyle = `rgba(${l},${l - 2},${l - 6},${0.25 + rnd() * 0.4})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  for (let i = 0; i < 160; i++) { // air pockets
    g.fillStyle = `rgba(60,58,55,${0.35 + rnd() * 0.4})`; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 0.6 + rnd() * 1.8, 0, 7); g.fill();
  }
  for (let i = 0; i < 5; i++) { // stains
    const x = rnd() * 256, y = rnd() * 256, r = 30 + rnd() * 60, grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, "rgba(80,76,70,.16)"); grd.addColorStop(1, "rgba(80,76,70,0)"); g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
// a spray-painted letter with a soft overspray and a couple of drips
function sprayed(ch: string, colour: string) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d")!;
  g.font = "900 104px Impact, 'Arial Black', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = colour; g.shadowColor = colour; g.shadowBlur = 9;
  g.fillText(ch, 128, 66); g.shadowBlur = 0; g.fillText(ch, 128, 66);
  g.strokeStyle = colour; g.lineCap = "round";
  for (const [x, len, w] of [[112, 26, 3], [146, 16, 2.4]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x, 100); g.lineTo(x, 100 + len); g.stroke(); g.beginPath(); g.arc(x, 100 + len, w * 0.9, 0, 7); g.fillStyle = colour; g.fill(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
// two long faces, two ends and the web between the cores; open at top and bottom
function hollowBlock() {
  const wall = 0.055, parts: BoxGeometry[] = [];
  for (const z of [-1, 1]) { const b = new BoxGeometry(BX * 2, BY * 2, wall); b.translate(0, 0, z * (BZ - wall / 2)); parts.push(b); }
  for (const x of [-1, 0, 1]) { const b = new BoxGeometry(x ? wall * 1.3 : wall, BY * 2, BZ * 2 - wall * 2); b.translate(x * (BX - wall * 0.65), 0, 0); parts.push(b); }
  return mergeGeometries(parts)!;
}

type Block = { n: Vector3; vel: Vector3; h: number; vh: number; q: Quaternion; axis: Vector3; w: number; half: number };
const REACH = 0.5; // collision radius of a block lying flat

export function Blocks({ at, R, solid }: { at: Vector3; R: number; solid: Vector3[] }) {
  const roots = useRef<(Group | null)[]>([]);
  const shadows = useRef<(Mesh | null)[]>([]);
  const { geo, stone, plane } = useMemo(() => ({
    geo: hollowBlock(),
    stone: new MeshStandardMaterial({ map: concrete(), roughness: 0.96, metalness: 0, color: "#d8d6d0" }),
    plane: new PlaneGeometry(BX * 1.7, BY * 1.6),
  }), []);
  const { blocks, paints } = useMemo(() => {
    const [t1, t2] = basis(at);
    const blocks: Block[] = [], paints: MeshStandardMaterial[] = [];
    let k = 0;
    WORDS.forEach((word, row) => {
      const across = row === 0 ? 1.6 : -1.6;
      [...word].forEach((ch, i) => {
        const x = (i - (word.length - 1) / 2) * 0.95;
        const n = at.clone().multiplyScalar(R).addScaledVector(t1, x).addScaledVector(t2, across + Math.sin(i * 1.7) * 0.1).normalize();
        // long side along the row, so the letters read across it
        const tx = t1.clone().addScaledVector(n, -t1.dot(n)).normalize(), tz = new Vector3().crossVectors(tx, n);
        const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(tx, n, tz)).multiply(new Quaternion().setFromAxisAngle(Y, Math.sin(k * 2.3) * 0.12));
        blocks.push({ n, vel: new Vector3(), h: 0, vh: 0, q, axis: new Vector3(1, 0, 0), w: 0, half: BY });
        paints.push(new MeshStandardMaterial({ map: sprayed(ch, PAINT[k % PAINT.length]), transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
        k++;
      });
    });
    return { blocks, paints };
  }, [at, R]);
  const v = useMemo(() => ({ a: new Vector3(), b: new Vector3(), axis: new Vector3(), rot: new Quaternion(), m: new Vector3(), best: new Vector3() }), []);

  const kick = (e: ThreeEvent<MouseEvent>, i: number) => {
    e.stopPropagation();
    if (e.delta > 8 || e.distance > 12) return; // a drag to look around, or too far away
    const b = blocks[i];
    away(b.n, v.a.copy(e.camera.position).normalize(), v.b);
    b.vel.addScaledVector(v.b, 2.6);
    b.vh = 3.4 + Math.random() * 0.9; // concrete is heavy: lower kicks than a toy block
    b.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    b.w = 5 + Math.random() * 3;
  };

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30), up = telemetry.up;
    for (const b of blocks) {
      // the astronaut walks into it: it gets shoved along the ground
      const d = b.n.angleTo(up) * R;
      if (d < REACH + 0.4 && b.h < 0.6) {
        away(b.n, up, v.a);
        const along = b.vel.dot(v.a);
        if (along < 2.4) b.vel.addScaledVector(v.a, 2.4 - along);
      }
      // posts and signposts are solid
      for (const s of solid) {
        const ds = b.n.angleTo(s) * R, min = REACH * 0.8;
        if (ds < min && b.h < 2.2) {
          away(b.n, s, v.a);
          const into = b.vel.dot(v.a);
          if (into < 0) b.vel.addScaledVector(v.a, -into * 1.4);
          v.axis.crossVectors(b.n, v.a).normalize();
          b.n.applyQuaternion(v.rot.setFromAxisAngle(v.axis, (min - ds) / R));
        }
      }
      // gravity, a dull bounce, and grinding friction
      b.vh -= 14 * dt; b.h += b.vh * dt;
      if (b.h <= 0) {
        b.h = 0;
        b.vh = b.vh < -2.5 ? -b.vh * 0.18 : 0;
        b.vel.multiplyScalar(Math.exp(-4.2 * dt)); b.w *= Math.exp(-8 * dt);
      }
      // slide along the curved ground, carrying its turn with it
      const speed = b.vel.length();
      if (speed > 1e-4) {
        v.axis.crossVectors(b.n, b.vel).normalize();
        v.rot.setFromAxisAngle(v.axis, (speed * dt) / R);
        b.n.applyQuaternion(v.rot).normalize(); b.vel.applyQuaternion(v.rot); b.q.premultiply(v.rot);
        b.vel.addScaledVector(b.n, -b.vel.dot(b.n));
      }
      if (b.w > 0.05) b.q.multiply(v.rot.setFromAxisAngle(b.axis, b.w * dt));
      // which face is down decides how high it sits; on the ground it settles flat onto that face
      let top = -2, half = BY;
      AXES.forEach((ax, k) => { v.m.copy(ax).applyQuaternion(b.q); const dot = v.m.dot(b.n); if (dot > top) { top = dot; v.best.copy(v.m); half = HALF[k]; } });
      b.half = MathUtils.damp(b.half, half, 12, dt);
      if (b.h === 0 && b.vh === 0) {
        v.rot.setFromUnitVectors(v.best, b.n);
        b.q.premultiply(v.rot.slerp(new Quaternion(), Math.exp(-9 * dt)));
      }
    }
    // blocks knock into each other
    for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
      const p = blocks[i], o = blocks[j];
      const d = p.n.angleTo(o.n) * R, min = REACH * 1.7;
      if (d >= min || Math.abs(p.h - o.h) > 0.5) continue;
      away(p.n, o.n, v.a); away(o.n, p.n, v.b);
      const push = (min - d) / 2 / R;
      p.n.applyQuaternion(v.rot.setFromAxisAngle(v.axis.crossVectors(p.n, v.a).normalize(), push));
      o.n.applyQuaternion(v.rot.setFromAxisAngle(v.axis.crossVectors(o.n, v.b).normalize(), push));
      const rel = o.vel.dot(v.a) - p.vel.dot(v.a);
      if (rel < 0) { p.vel.addScaledVector(v.a, rel * 0.4); o.vel.addScaledVector(v.a, -rel * 0.4); }
    }
    blocks.forEach((b, i) => {
      const g = roots.current[i], sh = shadows.current[i];
      if (g) { g.position.copy(b.n).multiplyScalar(R + b.h + b.half); g.quaternion.copy(b.q); }
      if (sh) {
        sh.position.copy(b.n).multiplyScalar(R + 0.02); sh.quaternion.setFromUnitVectors(Z, b.n);
        sh.scale.setScalar(1.05 * Math.max(0.4, 1 - b.h * 0.2));
      }
    });
  });

  return (
    <group>
      {blocks.map((b, i) => (
        <group key={i}>
          <group ref={(el) => { roots.current[i] = el; }} onClick={(e) => kick(e, i)} onPointerOver={pointer.over} onPointerOut={pointer.out}>
            <mesh geometry={geo} material={stone} />
            <mesh geometry={plane} material={paints[i]} position={[0, 0, BZ + 0.002]} />
            <mesh geometry={plane} material={paints[i]} position={[0, 0, -BZ - 0.002]} rotation={[0, Math.PI, 0]} />
          </group>
          <mesh ref={(el) => { shadows.current[i] = el; }} geometry={shadowGeo} material={shadowMat} raycast={() => null} />
        </group>
      ))}
    </group>
  );
}

// ── Case File: a creative on the run ─────────────────────────────
const RING = 8.4;      // how far from the signpost he runs his laps
const JOG = 2.4, FLEE = 5.8;

export function Runner({ at, R }: { at: Vector3; R: number }) {
  const root = useRef<Group>(null), body = useRef<Group>(null), shadow = useRef<Mesh>(null);
  const legL = useRef<Group>(null), legR = useRef<Group>(null), armL = useRef<Group>(null), armR = useRef<Group>(null), scarf = useRef<Mesh>(null);
  const st = useMemo(() => ({ phi: 0, speed: JOG, stride: 0, jump: -10, now: 0, basis: basis(at) }), [at]); // tap him and he leaps
  const v = useMemo(() => ({ p: new Vector3(), p2: new Vector3(), fwd: new Vector3(), right: new Vector3(), m: new Matrix4() }), []);
  const mat = useMemo(() => ({
    coat: new MeshStandardMaterial({ color: "#b8955a", roughness: 0.8 }),
    dark: new MeshStandardMaterial({ color: "#23232b", roughness: 0.7 }),
    hat: new MeshStandardMaterial({ color: "#16161a", roughness: 0.6 }),
    skin: new MeshStandardMaterial({ color: "#7a4b30", roughness: 0.7 }),
    red: new MeshStandardMaterial({ color: "#b3140c", roughness: 0.6 }),
    file: new MeshStandardMaterial({ color: "#d9b26b", roughness: 0.9 }),
  }), []);

  const spot = (phi: number, out: Vector3) => {
    const [t1, t2] = st.basis, r = RING + Math.sin(phi * 3) * 0.7;
    return out.copy(at).multiplyScalar(R).addScaledVector(t1, Math.cos(phi) * r).addScaledVector(t2, Math.sin(phi) * r).normalize();
  };

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20), t = clock.elapsedTime;
    st.now = t;
    spot(st.phi, v.p);
    // get too close and he bolts
    const near = v.p.angleTo(telemetry.up) * R < 4.5 || t - st.jump < 1.2;
    st.speed = MathUtils.damp(st.speed, near ? FLEE : JOG, 3, dt);
    st.phi += (st.speed * dt) / RING;
    st.stride += st.speed * dt * 2.3;
    spot(st.phi, v.p); spot(st.phi + 0.02, v.p2);
    v.fwd.copy(v.p2).sub(v.p).addScaledVector(v.p, -v.p2.clone().sub(v.p).dot(v.p)).normalize();
    v.right.crossVectors(v.p, v.fwd);
    const hop = Math.max(0, Math.sin(Math.min(1, (t - st.jump) / 0.6) * Math.PI)) * 0.9;
    const g = root.current;
    if (g) { g.position.copy(v.p).multiplyScalar(R); g.quaternion.setFromRotationMatrix(v.m.makeBasis(v.right, v.p, v.fwd)); }
    const k = st.speed / FLEE, swing = 0.55 + 0.45 * k;
    const s = Math.sin(st.stride);
    if (legL.current) legL.current.rotation.x = s * swing;
    if (legR.current) legR.current.rotation.x = -s * swing;
    if (armL.current) armL.current.rotation.x = -s * swing * 0.85;
    if (armR.current) armR.current.rotation.x = s * swing * 0.85 - 0.4;
    if (body.current) { body.current.position.y = Math.abs(Math.cos(st.stride)) * 0.08 * (0.5 + k) + hop; body.current.rotation.x = 0.1 + k * 0.22; }
    if (scarf.current) scarf.current.rotation.x = -0.9 - k * 0.5 + Math.sin(t * 14) * 0.12;
    if (shadow.current) shadow.current.scale.setScalar(1.1 * (1 - hop * 0.4));
  });

  return (
    <group ref={root}>
      <mesh ref={shadow} geometry={shadowGeo} material={shadowMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} raycast={() => null} />
      <group ref={body}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 8) st.jump = st.now; }}
        onPointerOver={pointer.over} onPointerOut={pointer.out}>
        {/* legs */}
        <group ref={legL} position={[-0.11, 0.8, 0]}>
          <mesh material={mat.dark} position={[0, -0.38, 0]}><boxGeometry args={[0.15, 0.76, 0.17]} /></mesh>
          <mesh material={mat.hat} position={[0, -0.78, 0.06]}><boxGeometry args={[0.16, 0.09, 0.3]} /></mesh>
        </group>
        <group ref={legR} position={[0.11, 0.8, 0]}>
          <mesh material={mat.dark} position={[0, -0.38, 0]}><boxGeometry args={[0.15, 0.76, 0.17]} /></mesh>
          <mesh material={mat.hat} position={[0, -0.78, 0.06]}><boxGeometry args={[0.16, 0.09, 0.3]} /></mesh>
        </group>
        {/* trench coat */}
        <mesh material={mat.coat} position={[0, 1.13, 0]}><cylinderGeometry args={[0.21, 0.31, 0.78, 10]} /></mesh>
        <mesh material={mat.dark} position={[0, 0.98, 0]}><cylinderGeometry args={[0.27, 0.28, 0.06, 10]} /></mesh>
        {/* arms; the right hand carries the case file */}
        <group ref={armL} position={[-0.29, 1.43, 0]}>
          <mesh material={mat.coat} position={[0, -0.27, 0]}><boxGeometry args={[0.12, 0.56, 0.13]} /></mesh>
          <mesh material={mat.skin} position={[0, -0.58, 0]}><sphereGeometry args={[0.06, 8, 6]} /></mesh>
        </group>
        <group ref={armR} position={[0.29, 1.43, 0]}>
          <mesh material={mat.coat} position={[0, -0.27, 0]}><boxGeometry args={[0.12, 0.56, 0.13]} /></mesh>
          <mesh material={mat.skin} position={[0, -0.58, 0]}><sphereGeometry args={[0.06, 8, 6]} /></mesh>
          <mesh material={mat.file} position={[0.02, -0.66, 0.08]} rotation={[0.2, 0, 0]}><boxGeometry args={[0.04, 0.3, 0.36]} /></mesh>
        </group>
        {/* head, red scarf and hat */}
        <mesh material={mat.red} position={[0, 1.53, 0]}><cylinderGeometry args={[0.13, 0.15, 0.1, 10]} /></mesh>
        <mesh ref={scarf} material={mat.red} position={[0.06, 1.52, -0.1]}><boxGeometry args={[0.1, 0.05, 0.45]} /></mesh>
        <mesh material={mat.skin} position={[0, 1.7, 0]}><sphereGeometry args={[0.15, 14, 10]} /></mesh>
        <mesh material={mat.hat} position={[0, 1.81, 0]}><cylinderGeometry args={[0.26, 0.26, 0.025, 16]} /></mesh>
        <mesh material={mat.hat} position={[0, 1.89, 0]}><cylinderGeometry args={[0.13, 0.15, 0.15, 14]} /></mesh>
        <mesh material={mat.red} position={[0, 1.835, 0]}><cylinderGeometry args={[0.152, 0.152, 0.03, 14]} /></mesh>
      </group>
    </group>
  );
}
