"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { CanvasTexture, Group, MathUtils, Mesh, PerspectiveCamera, SpriteMaterial, Vector3 } from "three";
import { worlds, type World } from "@/data/worlds";
import { makeGlow, makeSunDisc, makeTexture } from "./texture";
import { useStarburst } from "./useStarburst";
import { Label, Ships, useDisc } from "./Extras";
import { changed, useZoomedIn, view, ZOOM_MAX, ZOOM_MIN } from "./view";

type Props = {
  active: string | null; selected: string | null; still: boolean; paused: boolean; film?: boolean;
  flight: MutableRefObject<{ p: number }>;
  onHover: (id: string | null) => void; onPick: (id: string) => void; onSun: () => void;
};

// On phones the orbits get narrower or wider to match the space between the title and the menu.
const phoneSquash = (aspect: number) => MathUtils.clamp(aspect * 0.98, 0.52, 1);
const phoneScale = 1.12;

function Sun({ still, active, onSun, onHover }: Pick<Props, "still" | "active" | "onSun" | "onHover">) {
  const shell = useRef<Mesh>(null);
  const disc = useMemo(() => makeSunDisc(), []);
  const dark = useStarburst();
  const glow = useMemo(() => makeGlow(dark ? "rgba(255,196,80,.85)" : "rgba(255,190,60,.55)"), [dark]);
  useFrame((_, d) => { if (!still && shell.current) { shell.current.rotation.y -= d * 0.05; shell.current.rotation.x += d * 0.02; } });
  const tall = useThree((state) => state.size.width < 700);
  const me = useRef<Group>(null);
  useDisc("sun", me, tall ? 1.25 : 1.5);
  return (
    <group ref={me} scale={tall ? 0.85 : 1}
      onClick={(e) => { e.stopPropagation(); if (e.delta < 6 && !view.touched) onSun(); }}
      onPointerOver={(e) => { e.stopPropagation(); onHover("sun"); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { onHover(null); document.body.style.cursor = ""; }}>
      {(!active || active === "sun") && <Label id="sun" priority={active === "sun" ? 3 : 1} text="Olayinka" sub={active === "sun" ? "The sun behind it all. Tap to meet him." : undefined} position={[1.5, 0.3, tall ? -1.1 : 1.3]} />}
      <sprite scale={dark ? 8 : 6.2} raycast={() => null}><spriteMaterial map={glow} transparent depthWrite={false} /></sprite>
      <sprite scale={3.05}><spriteMaterial map={disc} transparent /></sprite>
      <mesh ref={shell} raycast={() => null}><icosahedronGeometry args={[1.95, 2]} /><meshBasicMaterial color={dark ? "#FFD9B0" : "#57110B"} wireframe transparent opacity={dark ? 0.2 : 0.14} depthWrite={false} /></mesh>
      <mesh><sphereGeometry args={[1.5, 16, 16]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      <pointLight intensity={40} color="#FFE3A3" />
    </group>
  );
}

function DiscTag({ id, r }: { id: string; r: number }) {
  const g = useRef<Group>(null);
  useDisc(id, g, r);
  return <group ref={g} />;
}

function Moon({ w, i, positions, active, selected, still, spin, onHover, onPick }: Props & {
  w: World; i: number; positions: Map<string, Vector3>; spin: MutableRefObject<number>;
}) {
  const group = useRef<Group>(null);
  const dark = useStarburst();
  const tall = useThree((state) => state.size.width < 700);
  const zoomed = useZoomedIn(); // phones: names appear once you pinch in
  const aspect = useThree((state) => state.size.width / state.size.height);
  const rx = tall ? w.radius * phoneSquash(aspect) : w.radius;
  const rz = w.radius;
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
  const map = useMemo(() => makeTexture(w.colour, w.surface, tall ? 1 : 2), [w, tall]);
  useFrame((_, delta) => {
    const d = Math.min(delta, 1 / 30); // no jumps after a slow frame
    pace.current = MathUtils.damp(pace.current, selected === w.id ? 0 : active || selected ? 0.1 : 1, 4, d);
    if (!still) angle.current += d * (tall ? 0.11 : w.speed) * pace.current; // phones: one shared pace keeps neighbours spaced, so globes never overlap
    if (selected !== w.id) angle.current += d * spin.current;
    const x = Math.cos(angle.current) * rx, z = Math.sin(angle.current) * rz;
    group.current!.position.set(x, z * w.lift, z);
    positions.set(w.id, group.current!.position);
    halo.current!.opacity = MathUtils.damp(halo.current!.opacity, active === w.id ? 1 : dark ? 0.3 : 0, 8, d);
    if (!still) body.current!.rotation.y += d * 0.25;
    body.current!.scale.setScalar(MathUtils.damp(body.current!.scale.x, (active === w.id ? 1.25 : 1) * (tall ? phoneScale : 1), 7, d));
  });
  return (
    <>
      <mesh rotation={[-Math.PI / 2 - Math.atan(w.lift), 0, 0]} scale={[rx / w.radius, rz / w.radius, 1]}>
        <ringGeometry args={[w.radius - 0.006, w.radius + 0.006, 256]} />
        <meshBasicMaterial color={dark ? "#E9DFC2" : "#57110B"} transparent opacity={dark ? 0.3 : 0.38} side={2} depthWrite={false} />
      </mesh>
      <group ref={group}>
        <DiscTag id={w.id} r={w.size * (tall ? phoneScale : 1) * 1.1} />
        <sprite scale={w.size * 4.5} raycast={() => null}><spriteMaterial ref={halo} map={glow} transparent opacity={0} depthWrite={false} /></sprite>
        <mesh ref={body}><sphereGeometry args={[w.size, 64, 48]} /><meshStandardMaterial map={map} roughness={0.95} /></mesh>
        {selected !== w.id && (tall ? active === w.id || (zoomed && !active) : !active || active === w.id) && (
          <Label id={w.id} priority={active === w.id ? 3 : 0} text={w.name} sub={!tall && active === w.id ? w.blurb : undefined}
            position={[w.size * (tall ? phoneScale : 1) * 0.8, w.size * 0.5, -w.size * (tall ? phoneScale : 1) * 0.75]} />
        )}
        {/* invisible, larger target so moving moons are easy to hit */}
        <mesh
          onPointerOver={(e) => { e.stopPropagation(); onHover(w.id); document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { onHover(null); document.body.style.cursor = ""; }}
          onClick={(e) => { e.stopPropagation(); if (e.delta < 6 && !view.touched) onPick(w.id); }}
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
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    const phone = () => window.innerWidth < 700;
    const push = (n: number) => { spin.current = MathUtils.clamp(spin.current + n, -4, 4); };
    const fingers = new Map<number, { x: number; y: number }>();
    let pair: { d: number; a: number; mx: number; my: number } | null = null;
    const measure = () => {
      const [p, q] = [...fingers.values()];
      return { d: Math.hypot(q.x - p.x, q.y - p.y), a: Math.atan2(q.y - p.y, q.x - p.x), mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2 };
    };
    // how many world units one screen pixel covers at the current distance
    const unit = () => (2 * camera.position.distanceTo(new Vector3(view.panX, 0, view.panZ)) * Math.tan((45 * Math.PI) / 360)) / size.height;
    const panBy = (dx: number, dy: number) => {
      const u = unit(), c = Math.cos(view.yaw), s = Math.sin(view.yaw);
      // screen right/up mapped onto the ground plane, turned with the camera
      const rx = -dx * u, rz = -dy * u / Math.max(0.35, Math.sin(Math.atan2(1, 0.45) + view.tilt));
      const lim = Math.max(...worlds.map((w) => w.radius));
      view.panX = MathUtils.clamp(view.panX + rx * c + rz * s, -lim, lim);
      view.panZ = MathUtils.clamp(view.panZ - rx * s + rz * c, -lim, lim);
    };
    const down = (e: PointerEvent) => {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2 && phone()) { pair = measure(); view.touched = true; }
    };
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      const dx = e.clientX - f.x, dy = e.clientY - f.y;
      f.x = e.clientX; f.y = e.clientY;
      if (pair && fingers.size >= 2) {
        const m = measure();
        const z = MathUtils.clamp(view.zoom * (pair.d / Math.max(m.d, 1)), ZOOM_MIN, ZOOM_MAX);
        // zoom towards the spot between the fingers, not just the middle of the screen
        const r = el.getBoundingClientRect(), keep = 1 - z / view.zoom;
        panBy(-(m.mx - r.left - r.width / 2) * keep, -(m.my - r.top - r.height / 2) * keep);
        view.zoom = z;
        let da = m.a - pair.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        view.yaw += da;
        panBy(m.mx - pair.mx, m.my - pair.my);
        pair = m; changed();
        return;
      }
      if (fingers.size !== 1) return;
      push(-dx * 0.012);
      if (phone() && e.pointerType === "touch") {
        view.tilt = MathUtils.clamp(view.tilt + dy * 0.006, -0.95, 0.38); // drag down to look from straight above, up to see it side-on
        changed();
      }
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      if (fingers.size < 2) pair = null;
      if (fingers.size === 0) setTimeout(() => { view.touched = false; }, 60);
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) { // trackpad pinch
        e.preventDefault();
        view.zoom = MathUtils.clamp(view.zoom * Math.exp(e.deltaY * 0.01), ZOOM_MIN, ZOOM_MAX); changed();
      } else push(e.deltaY * 0.003);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") push(0.6); if (e.key === "ArrowRight") push(-0.6); };
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", down); el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up); window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down); el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up); window.removeEventListener("keydown", key);
    };
  }, [el, spin, camera, size.height]);
  useFrame((_, d) => { spin.current = MathUtils.damp(spin.current, 0, 0.9, Math.min(d, 1 / 30)); });
  return null;
}

function Rig({ positions, selected, flight, still }: Props & { positions: Map<string, Vector3> }) {
  const { camera, size } = useThree();
  const v = useMemo(() => ({ home: new Vector3(), end: new Vector3(), look: new Vector3() }), []);
  const drift = useRef({ x: 0, y: 0 });
  const eye = useRef({ zoom: 1, tilt: 0, yaw: 0, panX: 0, panZ: 0 }); // eased copy of `view`
  const phoneDistance = useMemo(() => {
    const aspect = size.width / size.height;
    const cam = new PerspectiveCamera(45, aspect, 0.1, 200);
    const outer = Math.max(...worlds.map((w) => w.radius));
    const dir = new Vector3(0, 1, 0.45).normalize();
    const pad = 0.8; // room for the biggest moon and its glow
    const points: Vector3[] = [];
    for (let a = 0; a < 64; a++) {
      const t = (a / 64) * Math.PI * 2;
      points.push(new Vector3(Math.cos(t) * (outer * phoneSquash(aspect) + pad), 0, Math.sin(t) * (outer + pad)));
    }
    const fits = (dist: number) => {
      cam.position.copy(dir).multiplyScalar(dist); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      return points.every((p) => { const n = p.clone().project(cam); return Math.abs(n.x) < 0.985 && Math.abs(n.y) < 0.985; });
    };
    let lo = 6, hi = 80;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
    return hi;
  }, [size.width, size.height]);
  useFrame(({ pointer }, d) => {
    const calm = still || size.width < 700; // no mouse drift on phones
    drift.current.x = MathUtils.damp(drift.current.x, calm ? 0 : pointer.x * 1.2, 2, d);
    drift.current.y = MathUtils.damp(drift.current.y, calm ? 0 : pointer.y * 0.7, 2, d);
    const aspect = size.width / size.height;
    // Phones: look from above, as close as still shows every orbit and moon.
    const e = eye.current, k = Math.min(d, 1 / 30);
    for (const key of ["zoom", "tilt", "yaw", "panX", "panZ"] as const) e[key] = MathUtils.damp(e[key], view[key], 9, k);
    if (size.width < 700) {
      const elev = Math.atan2(1, 0.45) + e.tilt, dist = phoneDistance * e.zoom;
      v.home.set(Math.sin(e.yaw) * Math.cos(elev), Math.sin(elev), Math.cos(e.yaw) * Math.cos(elev)).multiplyScalar(dist);
      v.home.x += e.panX; v.home.z += e.panZ;
    } else v.home.set(0, 6.2, 11.5);
    const target = selected ? positions.get(selected) : undefined;
    const p = target ? flight.current.p : 0;
    if (size.width < 700) v.look.set(e.panX, 0, e.panZ); else v.look.set(0, 0, 0);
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

function ShipsOnDesktop({ still }: { still: boolean }) {
  const phone = useThree((state) => state.size.width < 700);
  return phone ? null : <Ships still={still} />;
}

const stars = new Float32Array(2400).map(() => (Math.random() - 0.5) * 70);

export default function Scene(props: Props) {
  const positions = useMemo(() => new Map<string, Vector3>(), []);
  const spin = useRef(0);
  const dark = useStarburst();
  return (
    <Canvas dpr={[1, 1.5]} gl={{ powerPreference: "high-performance" }} onPointerMissed={() => props.onHover(null)} frameloop={props.paused ? "never" : props.film ? "demand" : "always"} camera={{ fov: 45, position: [0, 7, 13] }}>
      <ambientLight intensity={1.35} />
      <directionalLight position={[-6, 9, 7]} intensity={1.7} />
      {!dark && <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[stars, 3]} /></bufferGeometry><pointsMaterial size={0.06} color="#2A211A" transparent opacity={0.5} /></points>}
      <ShipsOnDesktop still={props.still} />
      <Sun still={props.still} active={props.active} onSun={props.onSun} onHover={props.onHover} />
      {worlds.map((w, i) => <Moon key={w.id} {...props} w={w} i={i} positions={positions} spin={spin} />)}
      <Spin spin={spin} />
      <Rig {...props} positions={positions} />
    </Canvas>
  );
}
