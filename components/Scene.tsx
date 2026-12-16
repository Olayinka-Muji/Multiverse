"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { CanvasTexture, Group, MathUtils, Mesh, SpriteMaterial, Vector3 } from "three";
import { worlds, type World } from "@/data/worlds";
import { makeTexture } from "./texture";
import { Label, Ships } from "./Extras";

type Props = {
  active: string | null; selected: string | null; still: boolean; paused: boolean;
  flight: MutableRefObject<{ p: number }>;
  onHover: (id: string | null) => void; onPick: (id: string) => void; onSun: () => void;
};

function Sun({ still, onSun, onHover }: Pick<Props, "still" | "onSun" | "onHover">) {
  const ref = useRef<Mesh>(null);
  const shell = useRef<Mesh>(null);
  const map = useMemo(() => makeTexture("#FFC93C", "sun"), []);
  useFrame((_, d) => { if (!still && ref.current) ref.current.rotation.y += d * 0.08; if (!still && shell.current) { shell.current.rotation.y -= d * 0.05; shell.current.rotation.x += d * 0.02; } });
  const tall = useThree((state) => state.size.width < 700);
  return (
    <group scale={tall ? 0.85 : 1}
      onClick={(e) => { e.stopPropagation(); if (e.delta < 6) onSun(); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover("sun"); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { onHover(null); document.body.style.cursor = ""; }}>
      <Label text="Olayinka" colour="#FFC93C" y={2} />
      <mesh ref={ref}><sphereGeometry args={[1.35, 48, 48]} /><meshBasicMaterial map={map} /></mesh>
      <mesh><sphereGeometry args={[1.65, 32, 32]} /><meshBasicMaterial color="#FFC93C" transparent opacity={0.12} depthWrite={false} /></mesh>
      <mesh ref={shell}><icosahedronGeometry args={[1.9, 2]} /><meshBasicMaterial color="#57110B" wireframe transparent opacity={0.35} depthWrite={false} /></mesh>
      <mesh><sphereGeometry args={[2.3, 32, 32]} /><meshBasicMaterial color="#E4432F" transparent opacity={0.06} depthWrite={false} /></mesh>
      <pointLight intensity={40} color="#FFE3A3" />
    </group>
  );
}

function Moon({ w, i, positions, active, selected, still, spin, onHover, onPick }: Props & {
  w: World; i: number; positions: Map<string, Vector3>; spin: MutableRefObject<number>;
}) {
  const group = useRef<Group>(null);
  const tall = useThree((state) => state.size.width < 700);
  const rx = tall ? 2.4 + (w.radius - 2.6) * 0.5 : w.radius;
  const rz = tall ? w.radius * 0.95 : w.radius;
  const body = useRef<Mesh>(null);
  const angle = useRef((i / worlds.length) * Math.PI * 2);
  const pace = useRef(1);
  const halo = useRef<SpriteMaterial>(null);
  const glow = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const fade = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    fade.addColorStop(0, "#FFF6B0"); fade.addColorStop(0.45, "rgba(255,196,40,.9)"); fade.addColorStop(1, "rgba(255,196,40,0)");
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  }, []);
  const map = useMemo(() => makeTexture(w.colour, w.surface), [w]);
  useFrame((_, delta) => {
    const d = Math.min(delta, 1 / 30); // no jumps after a slow frame
    pace.current = MathUtils.damp(pace.current, selected === w.id ? 0 : active || selected ? 0.1 : 1, 4, d);
    if (!still) angle.current += d * w.speed * pace.current;
    if (selected !== w.id) angle.current += d * spin.current;
    const x = Math.cos(angle.current) * rx, z = Math.sin(angle.current) * rz;
    group.current!.position.set(x, z * w.lift, z);
    positions.set(w.id, group.current!.position);
    halo.current!.opacity = MathUtils.damp(halo.current!.opacity, active === w.id ? 1 : 0, 8, d);
    if (!still) body.current!.rotation.y += d * 0.25;
    body.current!.scale.setScalar(MathUtils.damp(body.current!.scale.x, (active === w.id ? 1.25 : 1) * (tall ? 1.3 : 1), 7, d));
  });
  return (
    <>
      <mesh rotation={[-Math.PI / 2 - Math.atan(w.lift), 0, 0]} scale={[rx / w.radius, rz / w.radius, 1]}>
        <ringGeometry args={[w.radius - 0.007, w.radius + 0.007, 256, 1, i, 5.4]} />
        <meshBasicMaterial color="#57110B" transparent opacity={0.7} side={2} depthWrite={false} />
      </mesh>
      <group ref={group}>
        <sprite scale={w.size * 4.5} raycast={() => null}><spriteMaterial ref={halo} map={glow} transparent opacity={0} depthWrite={false} /></sprite>
        <mesh ref={body}><sphereGeometry args={[w.size, 64, 64]} /><meshStandardMaterial map={map} roughness={0.9} /></mesh>
        <mesh rotation={[1.2 + i * 0.3, i, 0]}><torusGeometry args={[w.size * 1.5, 0.006, 6, 96, 5]} /><meshBasicMaterial color={w.colour} /></mesh>
        {selected !== w.id && <Label text={w.name} colour={w.colour} y={w.size + 0.4} />}
        {/* invisible, larger target so moving moons are easy to hit */}
        <mesh
          onPointerOver={(e) => { e.stopPropagation(); onHover(w.id); document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { onHover(null); document.body.style.cursor = ""; }}
          onClick={(e) => { e.stopPropagation(); if (e.delta < 6) onPick(w.id); }}
        >
          <sphereGeometry args={[w.size * 1.8, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
}

function Spin({ spin }: { spin: MutableRefObject<number> }) {
  const el = useThree((state) => state.gl.domElement);
  useEffect(() => {
    let last: number | null = null;
    const push = (n: number) => { spin.current = MathUtils.clamp(spin.current + n, -4, 4); };
    const down = (e: PointerEvent) => { last = e.clientX; };
    const move = (e: PointerEvent) => { if (last === null) return; push((last - e.clientX) * 0.012); last = e.clientX; };
    const up = () => { last = null; };
    const wheel = (e: WheelEvent) => push(e.deltaY * 0.003);
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") push(0.6); if (e.key === "ArrowRight") push(-0.6); };
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", down); el.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up); window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down); el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up); window.removeEventListener("keydown", key);
    };
  }, [el, spin]);
  useFrame((_, d) => { spin.current = MathUtils.damp(spin.current, 0, 0.9, Math.min(d, 1 / 30)); });
  return null;
}

function Rig({ positions, selected, flight, still }: Props & { positions: Map<string, Vector3> }) {
  const { camera, size } = useThree();
  const v = useMemo(() => ({ home: new Vector3(), end: new Vector3(), look: new Vector3() }), []);
  const drift = useRef({ x: 0, y: 0 });
  useFrame(({ pointer }, d) => {
    drift.current.x = MathUtils.damp(drift.current.x, still ? 0 : pointer.x * 1.2, 2, d);
    drift.current.y = MathUtils.damp(drift.current.y, still ? 0 : pointer.y * 0.7, 2, d);
    const aspect = size.width / size.height;
    // Narrow screens: look from higher up and further away.
    if (size.width < 700) v.home.set(0, 1, 0.45).normalize().multiplyScalar(Math.max(12.3 / aspect, 17));
    else v.home.set(0, 7, 13);
    const target = selected ? positions.get(selected) : undefined;
    const p = target ? flight.current.p : 0;
    v.look.set(0, 0, 0);
    v.home.x += drift.current.x;
    v.home.y += drift.current.y;
    camera.position.copy(v.home);
    if (target) {
      const size = worlds.find((w) => w.id === selected)!.size;
      v.end.copy(target).add(new Vector3(0, 0, size * 2.6));
      camera.position.lerp(v.end, p);
      v.look.lerp(target, p);
    }
    camera.lookAt(v.look);
  });
  return null;
}

const stars = new Float32Array(2400).map(() => (Math.random() - 0.5) * 70);

export default function Scene(props: Props) {
  const positions = useMemo(() => new Map<string, Vector3>(), []);
  const spin = useRef(0);
  return (
    <Canvas dpr={[1, 1.75]} frameloop={props.paused ? "never" : "always"} camera={{ fov: 45, position: [0, 7, 13] }}>
      <ambientLight intensity={1.7} />
      <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[stars, 3]} /></bufferGeometry><pointsMaterial size={0.06} color="#2A211A" transparent opacity={0.5} /></points>
      <Ships still={props.still} />
      <Sun still={props.still} onSun={props.onSun} onHover={props.onHover} />
      {worlds.map((w, i) => <Moon key={w.id} {...props} w={w} i={i} positions={positions} spin={spin} />)}
      <Spin spin={spin} />
      <Rig {...props} positions={positions} />
    </Canvas>
  );
}
