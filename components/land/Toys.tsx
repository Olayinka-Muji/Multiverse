"use client";
// Things to play with on a planet: loose letter blocks at The Creative Block, and a creative on the run at the Case File.
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SRGBColorSpace, Vector3,
} from "three";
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

// ── The Creative Block: letter blocks you can kick about ─────────
const WORDS = ["CREATIVE", "BLOCK"];
const COLOURS = ["#A00000", "#e0b36a", "#f3eee6", "#1d2a4a", "#6fae98"];

function letter(ch: string, bg: string) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 6; g.strokeRect(9, 9, 110, 110);
  const light = bg === "#f3eee6" || bg === "#e0b36a" || bg === "#6fae98";
  g.fillStyle = light ? "#14110f" : "#f3eee6";
  g.font = "900 82px system-ui, 'Segoe UI', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(ch, 64, 70);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

type Block = { n: Vector3; vel: Vector3; h: number; vh: number; s: number; q: Quaternion; axis: Vector3; w: number; spin: number };

export function Blocks({ at, R, solid }: { at: Vector3; R: number; solid: Vector3[] }) {
  const meshes = useRef<(Mesh | null)[]>([]);
  const shadows = useRef<(Mesh | null)[]>([]);
  const box = useMemo(() => new BoxGeometry(1, 1, 1), []);
  const { blocks, mats } = useMemo(() => {
    const [t1, t2] = basis(at);
    const blocks: Block[] = [], mats: MeshStandardMaterial[] = [];
    let k = 0;
    WORDS.forEach((word, row) => {
      const across = row === 0 ? 1.5 : -1.5;
      [...word].forEach((ch, i) => {
        const x = (i - (word.length - 1) / 2) * 0.78;
        const p = at.clone().multiplyScalar(R).addScaledVector(t1, x).addScaledVector(t2, across + Math.sin(i * 1.7) * 0.12);
        const n = p.normalize();
        const s = 0.56 + ((k * 37) % 10) * 0.012;
        const q = new Quaternion().setFromUnitVectors(Y, n).multiply(new Quaternion().setFromAxisAngle(Y, Math.sin(k * 2.3) * 0.25));
        blocks.push({ n, vel: new Vector3(), h: 0, vh: 0, s, q, axis: new Vector3(1, 0, 0), w: 0, spin: 0 });
        mats.push(new MeshStandardMaterial({ map: letter(ch, COLOURS[k % COLOURS.length]), roughness: 0.55, metalness: 0.05 }));
        k++;
      });
    });
    return { blocks, mats };
  }, [at, R]);
  const v = useMemo(() => ({ a: new Vector3(), b: new Vector3(), axis: new Vector3(), rot: new Quaternion(), m: new Vector3(), best: new Vector3() }), []);

  const kick = (e: ThreeEvent<MouseEvent>, i: number) => {
    e.stopPropagation();
    if (e.delta > 8 || e.distance > 12) return; // a drag to look around, or too far away
    const b = blocks[i];
    away(b.n, v.a.copy(e.camera.position).normalize(), v.b);
    b.vel.addScaledVector(v.b, 3.4);
    b.vh = 4.6 + Math.random() * 1.2;
    b.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    b.w = 7 + Math.random() * 5;
  };

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30), up = telemetry.up;
    for (const b of blocks) {
      // the astronaut walks into it: it gets shoved along
      const d = b.n.angleTo(up) * R, reach = b.s / 2 + 0.42;
      if (d < reach && b.h < 0.7) {
        away(b.n, up, v.a);
        const along = b.vel.dot(v.a);
        if (along < 3.2) b.vel.addScaledVector(v.a, 3.2 - along);
        if (b.h === 0 && b.vh === 0) { b.vh = 1.4; b.axis.crossVectors(b.n, v.a).normalize(); b.w = 5; }
      }
      // posts and signposts are solid
      for (const s of solid) {
        const ds = b.n.angleTo(s) * R, min = b.s / 2 + 0.14;
        if (ds < min && b.h < 2.2) {
          away(b.n, s, v.a);
          const into = b.vel.dot(v.a);
          if (into < 0) b.vel.addScaledVector(v.a, -into * 1.6);
          v.axis.crossVectors(b.n, v.a).normalize();
          b.n.applyQuaternion(v.rot.setFromAxisAngle(v.axis, (min - ds) / R));
        }
      }
      // gravity, bounce and friction
      b.vh -= 13 * dt; b.h += b.vh * dt;
      if (b.h <= 0) {
        b.h = 0;
        b.vh = b.vh < -2 ? -b.vh * 0.32 : 0;
        b.vel.multiplyScalar(Math.exp(-2.6 * dt)); b.w *= Math.exp(-6 * dt);
      }
      // slide along the curved ground, carrying its turn with it
      const speed = b.vel.length();
      if (speed > 1e-4) {
        v.axis.crossVectors(b.n, b.vel).normalize();
        v.rot.setFromAxisAngle(v.axis, (speed * dt) / R);
        b.n.applyQuaternion(v.rot).normalize(); b.vel.applyQuaternion(v.rot); b.q.premultiply(v.rot);
        b.vel.addScaledVector(b.n, -b.vel.dot(b.n)); // keep it flat to the ground
      }
      if (b.w > 0.05) b.q.multiply(v.rot.setFromAxisAngle(b.axis, b.w * dt));
      // on the ground it settles flat on whichever face is lowest
      if (b.h === 0 && b.vh === 0) {
        let top = -2;
        for (const ax of AXES) { v.m.copy(ax).applyQuaternion(b.q); const dot = v.m.dot(b.n); if (dot > top) { top = dot; v.best.copy(v.m); } }
        v.rot.setFromUnitVectors(v.best, b.n);
        b.q.premultiply(v.rot.slerp(new Quaternion(), Math.exp(-9 * dt)));
      }
    }
    // blocks knock into each other
    for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
      const p = blocks[i], o = blocks[j];
      const d = p.n.angleTo(o.n) * R, min = (p.s + o.s) * 0.5 * 0.96;
      if (d >= min || Math.abs(p.h - o.h) > min) continue;
      away(p.n, o.n, v.a); away(o.n, p.n, v.b);
      const push = (min - d) / 2 / R;
      p.n.applyQuaternion(v.rot.setFromAxisAngle(v.axis.crossVectors(p.n, v.a).normalize(), push));
      o.n.applyQuaternion(v.rot.setFromAxisAngle(v.axis.crossVectors(o.n, v.b).normalize(), push));
      const rel = o.vel.dot(v.a) - p.vel.dot(v.a); // closing speed
      if (rel < 0) { p.vel.addScaledVector(v.a, rel * 0.45); o.vel.addScaledVector(v.a, -rel * 0.45); }
    }
    blocks.forEach((b, i) => {
      const m = meshes.current[i], sh = shadows.current[i];
      if (m) { m.position.copy(b.n).multiplyScalar(R + b.h + b.s / 2); m.quaternion.copy(b.q); }
      if (sh) {
        sh.position.copy(b.n).multiplyScalar(R + 0.02); sh.quaternion.setFromUnitVectors(Z, b.n);
        sh.scale.setScalar(b.s * 1.25 * Math.max(0.4, 1 - b.h * 0.18));
      }
    });
  });

  return (
    <group>
      {blocks.map((b, i) => (
        <group key={i}>
          <mesh ref={(el) => { meshes.current[i] = el; }} geometry={box} material={mats[i]} scale={b.s}
            onClick={(e) => kick(e, i)} onPointerOver={pointer.over} onPointerOut={pointer.out} />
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
