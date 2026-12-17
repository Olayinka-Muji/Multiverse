"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { worlds } from "@/data/worlds";

// The opening film: a short chronicle told over drifting stars, then a warp jump into the solar system.
// Plays every time the home page is loaded or refreshed (not when you click back to it), and can be skipped.

type Beat = { line?: string; sun?: 0 | 1 | 2; stars: number; ms: number };
// The script, word for word. sun = 0 hidden / 1 rising with its planets / 2 full; stars = sky brightness (0 to 1); ms = time on screen.
const beats: Beat[] = [
  { line: "Not every creator belongs on Earth", stars: 0.15, ms: 3800 },
  { line: "Some have a universe of their own", sun: 1, stars: 1, ms: 4200 },
  { sun: 2, stars: 1, ms: 5200 }, // Welcome to the Multiverse of Madness
];
const WARP_MS = 1500;
const OPEN_MS = 1300;

export default function Intro() {
  const home = usePathname() === "/";
  const [shown, setOn] = useState(true); // the server always sends the veil; CSS shows it only when the head script asked for it
  const on = shown && home; // never runs on other pages
  const [beat, setBeat] = useState(0);
  const beatRef = useRef(0);
  beatRef.current = beat;
  const [phase, setPhase] = useState<"story" | "warp" | "open">("story");
  const canvas = useRef<HTMLCanvasElement>(null);
  const warp = useRef(0); // 0 = drifting, 1 = full jump
  const glow = useRef(beats[0].stars); // eased sky brightness
  const sunEl = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    setPhase("open");
    document.documentElement.classList.remove("intro-film"); // wake the solar system for the reveal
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
    const c = canvas.current;
    if (!on || !c) return;
    const g = c.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now();
    const stars = Array.from({ length: innerWidth < 700 ? 420 : 650 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), t: Math.random() * 6 }));
    const fit = () => { dpr = Math.min(devicePixelRatio || 1, 1); W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; }; // stars are tiny: full resolution is wasted work
    fit(); addEventListener("resize", fit);
    // the seven planets circle the sun on this same canvas (far cheaper than moving page elements)
    const planets = worlds.map((w, k) => {
      const dot = document.createElement("canvas"); dot.width = dot.height = 48;
      const d = dot.getContext("2d")!, grad = d.createRadialGradient(24, 24, 0, 24, 24, 24);
      grad.addColorStop(0, "#fff"); grad.addColorStop(0.18, w.colour); grad.addColorStop(0.38, w.colour + "88"); grad.addColorStop(1, w.colour + "00");
      d.fillStyle = grad; d.fillRect(0, 0, 48, 48);
      return { dot, ring: 1.08 + k * 0.16, period: 14 + k * 5, start: (k * 97 * Math.PI) / 180, delay: 600 + k * 180 };
    });
    let litAt = 0;
    const draw = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000; last = now;
      const w = warp.current;
      glow.current += (Math.max(beats[beatRef.current].stars, w) - glow.current) * Math.min(1, dt * 1.2);
      const speed = calm ? 0 : 0.035 + w * w * 2.6;
      g.globalAlpha = 1;
      g.fillStyle = w > 0 ? `rgba(4,4,10,${0.55 - w * 0.35})` : "#04040a";
      g.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.5, f = Math.max(W, H) * 0.5;
      g.fillStyle = "rgb(235,232,255)";
      for (const s of stars) {
        const z0 = s.z;
        s.z -= speed * dt;
        if (s.z <= 0.02) { s.z = 1; s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; continue; }
        const px = cx + (s.x / s.z) * f, py = cy + (s.y / s.z) * f;
        if (px < 0 || px > W || py < 0 || py > H) continue;
        const near = 1 - s.z;
        const a = Math.min(1, near * 1.4) * (0.55 + 0.45 * Math.sin(now / 700 + s.t)) * glow.current;
        const r = (0.4 + near * 1.6) * dpr;
        if (w > 0.05) {
          const qx = cx + (s.x / z0) * f, qy = cy + (s.y / z0) * f;
          g.globalAlpha = a;
          g.strokeStyle = "rgb(225,232,255)";
          g.lineWidth = r; g.beginPath(); g.moveTo(qx, qy); g.lineTo(px, py); g.stroke();
        } else {
          g.globalAlpha = a;
          g.fillRect(px - r, py - r, r * 2, r * 2); // squares this small look round and cost far less than arcs
        }
      }
      // planets
      g.globalAlpha = 1;
      const sunOn = (beats[beatRef.current].sun ?? 0) >= 1;
      if (sunOn && !litAt) litAt = now;
      const box = sunEl.current?.getBoundingClientRect();
      if (litAt && box) {
        const sx = (box.left + box.width / 2) * dpr, sy = (box.top + box.height / 2) * dpr, R = (box.width / 2) * dpr;
        const fade = Math.min(1, Math.max(0, (now - litAt - 600) / 2000));
        const size = Math.max(14, Math.min(W, H) * 0.045);
        for (const p of planets) {
          const r = R * p.ring;
          g.globalAlpha = 0.13 * fade; g.strokeStyle = "rgb(255,225,190)"; g.lineWidth = 1;
          g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.stroke();
          const a = Math.min(1, Math.max(0, (now - litAt - p.delay) / 1200));
          if (!a) continue;
          const ang = p.start - Math.PI / 2 + (calm ? 0 : ((now - litAt) / 1000 / p.period) * Math.PI * 2);
          const s2 = size * (0.4 + 0.6 * a);
          g.globalAlpha = a;
          g.drawImage(p.dot, sx + Math.cos(ang) * r - s2 / 2, sy + Math.sin(ang) * r - s2 / 2, s2, s2);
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

  if (!on) return null;
  const b = beats[beat];
  const title = beat === beats.length - 1;
  const words = (text: string, from = 0.35) =>
    text.split(" ").map((w, i) => <span key={i} className="w" style={{ animationDelay: `${from + i * 0.12}s` }}>{w} </span>);

  return (
    <div className="intro" data-phase={phase} data-title={title} onClick={next} role="dialog" aria-label="Intro">
      <canvas ref={canvas} aria-hidden />
      <div ref={sunEl} className={`intro-sun${(b.sun ?? 0) >= 1 ? " lit" : ""}${(b.sun ?? 0) >= 2 ? " wide" : ""}`} aria-hidden>
        <i />
      </div>
      <div className="intro-flare" key={`f${beat}`} aria-hidden />
      <div className="intro-bar top" aria-hidden />
      <div className="intro-bar bottom" aria-hidden />

      <div className="intro-stage" key={beat} style={{ ["--ms" as string]: `${b.ms + 600}ms` }}>
        {title ? (
          <div className="intro-title">
            <span className="shock" aria-hidden />
            <small>Welcome to the</small>
            <h1>Multiverse <span>of <em>Madness</em></span></h1>
            <button onClick={(e) => { e.stopPropagation(); jump(); }}>Enter</button>
          </div>
        ) : (
          b.line && <p className="intro-line">{words(b.line)}</p>
        )}
      </div>

      <button className="intro-skip" onClick={(e) => { e.stopPropagation(); finish(); }}>Skip intro</button>
      <p className="intro-tap" aria-hidden>Tap to continue</p>
    </div>
  );
}
