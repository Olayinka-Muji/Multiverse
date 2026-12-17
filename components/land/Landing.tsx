"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { World } from "@/data/worlds";
import type { Work } from "@/data/works";
import { input, sky, telemetry, type Phase } from "./input";

const LandScene = dynamic(() => import("./LandScene"), { ssr: false });

// The astronaut's view of a verse: walk the little planet, pick up dog tags to see the work.
export default function Landing({ world, works, gallery }: { world: World; works: Work[]; gallery: string }) {
  const [near, setNear] = useState(-1);
  const [open, setOpen] = useState(-1);
  const [found, setFound] = useState<string[]>([]);
  const [landed, setLanded] = useState(false);
  const [touch, setTouch] = useState(false);
  const [hint, setHint] = useState(true);
  const [webgl, setWebgl] = useState(true);
  const [phase, setPhase] = useState<Phase>("Day");
  const shownPhase = useRef<Phase>("Day");
  const [at, setAt] = useState(-1); // the project last jumped to
  const radar = useRef<HTMLCanvasElement>(null);
  const store = `found:${world.id}`;

  useEffect(() => {
    setTouch(matchMedia("(pointer: coarse)").matches);
    setWebgl(!!document.createElement("canvas").getContext("webgl2"));
    try { setFound(JSON.parse(localStorage.getItem(store) || "[]")); } catch {}
    document.documentElement.classList.add("landed");
    return () => { document.documentElement.classList.remove("landed"); input.keys.clear(); input.frozen = false; };
  }, [store]);

  const pick = useCallback((i: number) => {
    if (i < 0 || i >= works.length) return;
    input.frozen = true; input.keys.clear(); input.joy.x = input.joy.y = 0;
    setOpen(i);
    setFound((f) => {
      if (f.includes(works[i].key)) return f;
      const next = [...f, works[i].key];
      try { localStorage.setItem(store, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [works, store]);
  const putBack = useCallback(() => { setOpen(-1); input.frozen = false; }, []);
  const shift = useCallback((n: number) => setOpen((o) => (o < 0 ? o : (o + n + works.length) % works.length)), [works.length]);

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (open >= 0) {
        if (k === "escape" || k === "e") putBack();
        if (k === "arrowright") shift(1);
        if (k === "arrowleft") shift(-1);
        return;
      }
      if (k === "e" || k === "enter") { input.pickNow = true; return; }
      if (k === "t") { sky.skip = true; return; }
      if (k === "n" || k === "]") { input.jump = 1; setHint(false); return; }
      if (k === "p" || k === "[") { input.jump = -1; setHint(false); return; }
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) { input.keys.add(k); e.preventDefault(); setHint(false); }
    };
    const up = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase());
    const blur = () => input.keys.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, [open, putBack, shift]);

  // drag anywhere on the view to look around
  useEffect(() => {
    let id: number | null = null, lx = 0, ly = 0;
    const down = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(".land-view")) return;
      id = e.pointerId; lx = e.clientX; ly = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      input.look.x += e.clientX - lx; input.look.y += e.clientY - ly; lx = e.clientX; ly = e.clientY;
      if (Math.abs(input.look.x) + Math.abs(input.look.y) > 4) setHint(false);
    };
    const up = (e: PointerEvent) => { if (e.pointerId === id) id = null; };
    window.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    return () => { window.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);

  // radar + touchdown
  useEffect(() => {
    let raf = 0;
    const c = radar.current, g = c?.getContext("2d");
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (telemetry.landed && !landed) setLanded(true);
      if (sky.phase !== shownPhase.current) { shownPhase.current = sky.phase; setPhase(sky.phase); }
      setAt(telemetry.at); // React skips the render when it hasn't changed
      if (!c || !g) return;
      const S = c.width, mid = S / 2, reach = 1.1; // radians of planet shown
      g.clearRect(0, 0, S, S);
      g.strokeStyle = "rgba(160,220,255,.25)"; g.lineWidth = 1;
      for (const r of [0.33, 0.66, 0.98]) { g.beginPath(); g.arc(mid, mid, mid * r, 0, 7); g.stroke(); }
      g.beginPath(); g.moveTo(mid, 6); g.lineTo(mid, S - 6); g.moveTo(6, mid); g.lineTo(S - 6, mid); g.stroke();
      const { up, forward, right, tags } = telemetry;
      tags.forEach((t, i) => {
        const a = up.angleTo(t); if (a > reach) return;
        const x = t.dot(right), y = t.dot(forward), l = Math.hypot(x, y) || 1;
        const r = (a / reach) * (mid - 8);
        const done = found.includes(works[i]?.key);
        g.fillStyle = i === near ? "#ffd9a0" : done ? "rgba(160,220,255,.35)" : "#7fe3ff";
        g.beginPath(); g.arc(mid + (x / l) * r, mid - (y / l) * r, i === near ? 4.5 : 3, 0, 7); g.fill();
      });
      g.fillStyle = "#fff"; g.beginPath(); g.moveTo(mid, mid - 7); g.lineTo(mid - 5, mid + 5); g.lineTo(mid + 5, mid + 5); g.fill();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [found, near, works, landed]);

  useEffect(() => { if (!landed) return; const t = setTimeout(() => setHint(false), 9000); return () => clearTimeout(t); }, [landed]);

  const w = open >= 0 ? works[open] : null;
  const count = works.length;
  const sections = [...new Set(works.map((x) => x.group))]; // same order as the signposts on the planet
  const here = near >= 0 ? sections.indexOf(works[near].group) : at; // the section you're standing in

  return (
    <main className="land" style={{ ["--planet" as string]: world.colour }}>
      <div className="land-view">
        {webgl ? <LandScene world={world} works={works} hidden={open} near={near} onNear={setNear} onPick={pick} />
          : <p className="land-nogl">This browser can&apos;t show the planet. <Link href={gallery}>Open the gallery</Link></p>}
      </div>
      <div className="visor" aria-hidden />

      <header className="land-top" data-on={landed}>
        <div>
          <small>{landed ? "Landed on" : "Landing on"}</small>
          <h1>{world.name}</h1>
          <p>{world.blurb}</p>
        </div>
        <nav>
          <button type="button" className="time" data-phase={phase} onClick={() => { sky.skip = true; }}
            title="Skip ahead to the next part of the day" aria-label={`Time of day: ${phase}. Skip ahead`}>
            <TimeIcon phase={phase} /> {phase} <span className="more" aria-hidden>»</span>
          </button>
          <Link href={gallery} className="ghost">Gallery view</Link>
          <Link href="/" className="lift">Lift off</Link>
        </nav>
      </header>

      {!landed && <p className="land-status"><b /> Descending</p>}

      {landed && count === 0 && (
        <div className="land-empty"><h2>Nothing has landed here yet.</h2><p>The work for this world is still on its way.</p></div>
      )}

      {landed && near >= 0 && open < 0 && (
        <button className="land-pick" onClick={() => pick(near)}>
          <kbd>{touch ? "Tap" : "E"}</kbd> Pick up <span>{works[near].title}</span>
        </button>
      )}

      {landed && hint && count > 0 && near < 0 && (
        <p className="land-hint">{touch ? "Use the stick to walk · drag to look around · or tap the arrows to jump section by section" : "W A S D or arrows to walk · drag to look · E to pick up · N / P to jump section by section · T to change the time"}</p>
      )}

      {landed && sections.length > 0 && open < 0 && (
        <div className="land-jump" role="group" aria-label="Jump between sections">
          <button type="button" onClick={() => { input.jump = -1; setHint(false); }} aria-label="Previous section" title="Previous section (P)">‹</button>
          <p aria-live="polite">
            <small>Section {here >= 0 ? here + 1 : "–"} / {sections.length}</small>
            <span>{here >= 0 ? sections[here] : "Jump to a section"}</span>
          </p>
          <button type="button" onClick={() => { input.jump = 1; setHint(false); }} aria-label="Next section" title="Next section (N)">›</button>
        </div>
      )}

      {count > 0 && (
        <aside className="land-radar" data-on={landed}>
          <canvas ref={radar} width={132} height={132} aria-hidden />
          <p><b>{found.length}</b> / {count} tags found</p>
        </aside>
      )}

      {touch && landed && open < 0 && <Stick />}

      {w && (
        <div className="tagview" role="dialog" aria-label={w.title} onClick={putBack}>
          <div className="tagcard" onClick={(e) => e.stopPropagation()} key={w.key}>
            <i className="tag-hole" aria-hidden />
            <div className="tag-face">
              {w.video ? <video src={w.video} poster={w.view} controls autoPlay playsInline /> : <img src={w.view} alt={w.title} />}
            </div>
            <div className="tag-info">
              <small>{w.group} · {open + 1} / {count}</small>
              <h2>{w.title}</h2>
            </div>
          </div>
          <nav className="tag-nav" onClick={(e) => e.stopPropagation()}>
            {count > 1 && <button onClick={() => shift(-1)} aria-label="Previous tag">←</button>}
            <button onClick={putBack} className="back">Put it back</button>
            {count > 1 && <button onClick={() => shift(1)} aria-label="Next tag">→</button>}
          </nav>
        </div>
      )}
    </main>
  );
}

// a small sun, low sun, setting sun or moon for the time button
function TimeIcon({ phase }: { phase: Phase }) {
  const rays = (cx: number, cy: number, from: number, to: number) =>
    Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2).map((a, i) => (
      <line key={i} x1={cx + Math.cos(a) * from} y1={cy + Math.sin(a) * from} x2={cx + Math.cos(a) * to} y2={cy + Math.sin(a) * to} />
    ));
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      {phase === "Day" && <><circle cx="12" cy="12" r="4.2" fill="currentColor" />{rays(12, 12, 7, 10)}</>}
      {phase === "Afternoon" && <><circle cx="12" cy="13" r="4.2" />{rays(12, 13, 6.8, 8.8)}</>}
      {phase === "Evening" && <><path d="M6.5 16a5.5 5.5 0 0 1 11 0" fill="currentColor" /><line x1="3" y1="16" x2="21" y2="16" /><line x1="7" y1="19.5" x2="17" y2="19.5" /></>}
      {phase === "Night" && <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" fill="currentColor" />}
    </svg>
  );
}

// on-screen joystick for phones: push up to walk, sideways to turn
function Stick() {
  const base = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const update = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect(), max = r.width / 2;
    let x = e.clientX - (r.left + max), y = e.clientY - (r.top + max);
    const l = Math.hypot(x, y); if (l > max) { x = (x / l) * max; y = (y / l) * max; }
    setPos({ x, y }); input.joy.x = x / max; input.joy.y = y / max;
  };
  const end = () => { id.current = null; setPos({ x: 0, y: 0 }); input.joy.x = input.joy.y = 0; };
  return (
    <div ref={base} className="land-stick"
      onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); update(e); }}
      onPointerMove={(e) => { if (e.pointerId === id.current) update(e); }}
      onPointerUp={end} onPointerCancel={end}>
      <i style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }} />
    </div>
  );
}
