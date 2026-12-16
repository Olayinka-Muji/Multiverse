"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CanvasTexture, Group, SRGBColorSpace, Vector3 } from "three";

// Name tag that floats with a moon and stays the same size on screen.
export function Label({ text, colour, y }: { text: string; colour: string; y: number }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 96;
    const g = c.getContext("2d")!;
    g.font = `500 36px ${getComputedStyle(document.body).fontFamily}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    const width = g.measureText(text.toUpperCase()).width + 44;
    g.fillStyle = "#171310"; g.fillRect(256 - width / 2, 14, width, 68);
    g.fillStyle = colour; g.fillRect(256 - width / 2, 14, 10, 68);
    g.fillStyle = "#E9E6DA"; g.fillText(text.toUpperCase(), 260, 50);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [text, colour]);
  const k = useThree((state) => (state.size.width < 700 ? 19 / (state.size.height * 0.036) : 1));
  return (
    <sprite position={[0, y, 0]} scale={[0.19 * k, 0.036 * k, 1]} renderOrder={10} raycast={() => null}>
      <spriteMaterial map={map} sizeAttenuation={false} depthTest={false} transparent />
    </sprite>
  );
}

const routes = [
  { rx: 8, rz: 5, y: 1.8, speed: 0.17, start: 0, colour: "#171310" },
  { rx: 5.5, rz: 7, y: -1.2, speed: -0.12, start: 2, colour: "#57110B" },
  { rx: 9.5, rz: 3.5, y: 0.9, speed: 0.09, start: 4, colour: "#BE1E14" },
];

function Ship({ route, still }: { route: (typeof routes)[number]; still: boolean }) {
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
      <mesh rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.11, 0.5, 8]} /><meshStandardMaterial color="#2A211A" metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[0, 0, -0.13]}><boxGeometry args={[0.55, 0.02, 0.14]} /><meshStandardMaterial color={route.colour} /></mesh>
      <mesh position={[0, 0, -0.65]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.06, 0.75, 8, 1, true]} /><meshBasicMaterial color={route.colour} transparent opacity={0.5} depthWrite={false} /></mesh>
    </group>
  );
}

export function Ships({ still }: { still: boolean }) {
  return <>{routes.map((r) => <Ship key={r.colour} route={r} still={still} />)}</>;
}
