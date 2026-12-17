"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { worlds } from "@/data/worlds";

// The opening film: a short chronicle told over drifting stars, then a warp jump into the solar system.
// Plays on the home page once per visit (sessionStorage), and can be skipped.

type Beat = { n: string; cap: string; line?: string; name?: string; ms: number };
const beats: Beat[] = [
  { n: "I", cap: "Before the first sketch", line: "Not every creator belongs on Earth.", ms: 3200 },
  { n: "II", cap: "Beyond the edge of every map", line: "Some are born with a universe of their own.", ms: 3400 },
  { n: "III", cap: "At its heart burns a single sun", name: "Olayinka", ms: 3800 },
  { n: "IV", cap: "And his light reaches every world", line: "He shines on every planet he touches.", ms: 4600 },
  { n: "", cap: "", ms: 4600 }, // the title card
];
const WARP_MS = 1500;
const OPEN_MS = 1300;

export default function Intro() {
  const home = usePathname() === "/";
  const [on, setOn] = useState(true); // the server always sends the veil; CSS shows it only when the head script asked for it
  const [beat, setBeat] = useState(0);
  const [phase, setPhase] = useState<"story" | "warp" | "open">("story");
  const canvas = useRef<HTMLCanvasElement>(null);
  const warp = useRef(0); // 0 = drifting, 1 = full jump

  const finish = useCallback(() => {
    try { sessionStorage.setItem("intro-seen", "1"); } catch {}
    setPhase("open");
    setTimeout(() => { document.documentElement.classList.remove("intro-on"); setOn(false); }, OPEN_MS);
  }, []);
  const jump = useCallback(() => {
    if (phase !== "story") return;
    setPhase("warp");
    setTimeout(finish, WARP_MS);
  }, [phase, finish]);

  // only run if the head script decided this visit gets the intro
  useEffect(() => {
    if (!document.documentElement.classList.contains("intro-on")) setOn(false);
  }, []);

  // story timeline
  useEffect(() => {
    if (!on || phase !== "story") return;
    const t = setTimeout(() => (beat < beats.length - 1 ? setBeat(beat + 1) : jump()), beats[beat].ms);
    return () => clearTimeout(t);
  }, [on, beat, phase, jump]);

  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); else if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") next(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  function next() {
    if (phase !== "story") return;
    if (beat < beats.length - 1) setBeat(beat + 1); else jump();
  }

  // stars: drift towards the viewer, then stretch into streaks for the jump
  useEffect(() => {
    if (!on) return;
    const c = canvas.current!, g = c.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now();
    const stars = Array.from({ length: 900 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), t: Math.random() * 6 }));
    const fit = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; };
    fit(); addEventListener("resize", fit);
    const draw = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000; last = now;
      const w = warp.current;
      const speed = calm ? 0 : 0.035 + w * w * 2.6;
      g.fillStyle = w > 0 ? `rgba(4,4,10,${0.55 - w * 0.35})` : "#04040a";
      g.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.5, f = Math.max(W, H) * 0.5;
      for (const s of stars) {
        const z0 = s.z;
        s.z -= speed * dt;
        if (s.z <= 0.02) { s.z = 1; s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; continue; }
        const px = cx + (s.x / s.z) * f, py = cy + (s.y / s.z) * f;
        if (px < 0 || px > W || py < 0 || py > H) continue;
        const near = 1 - s.z;
        const a = Math.min(1, near * 1.4) * (0.55 + 0.45 * Math.sin(now / 700 + s.t));
        const r = (0.4 + near * 1.6) * dpr;
        if (w > 0.05) {
          const qx = cx + (s.x / z0) * f, qy = cy + (s.y / z0) * f;
          g.strokeStyle = `rgba(${200 + near * 55},${210 + near * 45},255,${a})`;
          g.lineWidth = r; g.beginPath(); g.moveTo(qx, qy); g.lineTo(px, py); g.stroke();
        } else {
          g.fillStyle = `rgba(235,232,255,${a})`;
          g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", fit); };
  }, [on]);

  // ease the warp in when the jump starts
  useEffect(() => {
    if (phase === "story") return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => { warp.current = Math.min(1, (now - start) / WARP_MS) ** 1.6; if (warp.current < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  if (!home || !on) return null;
  const b = beats[beat];
  const title = beat === beats.length - 1;

  return (
    <div className="intro" data-phase={phase} onClick={next} role="dialog" aria-label="Intro">
      <canvas ref={canvas} aria-hidden />
      <div className={`intro-sun${beat >= 2 ? " lit" : ""}${beat >= 3 ? " wide" : ""}`} aria-hidden />
      <div className="intro-bar top" aria-hidden><span>The Chronicles of the Multiverse</span><span>Est. before time</span></div>
      <div className="intro-bar bottom" aria-hidden><span>{title ? "Now entering" : `Chapter ${b.n}`}</span><span>{String(beat + 1).padStart(2, "0")} / {String(beats.length).padStart(2, "0")}</span></div>

      <div className="intro-stage" key={beat}>
        {title ? (
          <div className="intro-title">
            <small>Welcome to the</small>
            <h1>Multiverse <span>of <em>Madness</em></span></h1>
            <p>To be creative is to be mad.</p>
            <button onClick={(e) => { e.stopPropagation(); jump(); }}>Enter the multiverse</button>
          </div>
        ) : (
          <>
            <p className="intro-cap"><b>{b.n}</b>{b.cap}</p>
            {b.line && <p className="intro-line">{b.line}</p>}
            {b.name && <p className="intro-name">{b.name}</p>}
            {beat === 3 && (
              <ul className="intro-worlds">
                {worlds.map((w, i) => <li key={w.id} style={{ ["--c" as string]: w.colour, ["--i" as string]: i }}>{w.name}</li>)}
              </ul>
            )}
          </>
        )}
      </div>

      <button className="intro-skip" onClick={(e) => { e.stopPropagation(); finish(); }}>Skip intro</button>
      <p className="intro-tap" aria-hidden>Tap to continue</p>
    </div>
  );
}
