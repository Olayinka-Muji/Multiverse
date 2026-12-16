"use client";
import { useEffect, useRef } from "react";
import { useStarburst } from "./useStarburst";

// Seeded, so the sky is the same every visit.
function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let pendingBurst: { x: number; y: number; at: number } | null = null;

export default function Starfield() {
  const dark = useStarburst();
  const bgRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const hear = (e: Event) => { const d = (e as CustomEvent).detail; pendingBurst = { x: d.x, y: d.y, at: performance.now() }; };
    window.addEventListener("starburst", hear);
    return () => window.removeEventListener("starburst", hear);
  }, []);

  useEffect(() => {
    if (!dark) return;
    const bg = bgRef.current!, fx = fxRef.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, raf = 0, resizeTimer = 0, last = 0;
    type Dot = { x: number; y: number; r: number; ph: number; sp: number; c: string };
    type Spark = { x: number; y: number; s: number; ph: number; sp: number };
    type Streak = { x: number; y: number; vx: number; vy: number; life: number; max: number };
    type Bit = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number };
    let dots: Dot[] = [], sparks: Spark[] = [], streaks: Streak[] = [], bits: Bit[] = [];
    let nextStreak = 2.5;

    // the Milky Way band: a curve from the top, bending down to the lower right
    const P = () => ({ a: { x: 0.34 * W, y: -0.06 * H }, b: { x: 0.46 * W, y: 0.5 * H }, c: { x: 0.9 * W, y: 1.06 * H } });
    const at = (t: number) => { const { a, b, c } = P(), u = 1 - t; return { x: u * u * a.x + 2 * u * t * b.x + t * t * c.x, y: u * u * a.y + 2 * u * t * b.y + t * t * c.y }; };
    const normal = (t: number) => { const { a, b, c } = P(); const dx = 2 * (1 - t) * (b.x - a.x) + 2 * t * (c.x - b.x), dy = 2 * (1 - t) * (b.y - a.y) + 2 * t * (c.y - b.y); const l = Math.hypot(dx, dy) || 1; return { x: -dy / l, y: dx / l }; };
    const width = (t: number) => 0.5 + 0.5 * Math.pow(Math.sin(Math.PI * Math.min(Math.max(t, 0), 1)), 0.8) + 0.5 * Math.exp(-((t - 0.68) ** 2) / 0.03);

    function paintBackground() {
      const g = bg.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const R = rng(42), gauss = () => (R() + R() + R() + R() - 2) / 2;
      const S = Math.max(W, H), m = Math.min(W, H);
      const base = g.createLinearGradient(0, 0, W, H);
      base.addColorStop(0, "#01030a"); base.addColorStop(0.5, "#040c25"); base.addColorStop(1, "#02050f");
      g.fillStyle = base; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 380; i++) {
        const t = R(), p = at(t), n = normal(t), w = width(t);
        const off = gauss() * 0.06 * m * (0.6 + w), x = p.x + n.x * off, y = p.y + n.y * off;
        const r = (0.05 + R() * 0.16) * S * (0.5 + w * 0.5);
        const core = Math.exp(-((t - 0.7) ** 2) / 0.02);
        const col = core > 0.45 ? [196, 160, 128] : t > 0.45 ? [96, 132, 235] : [44, 78, 176];
        const a = (0.009 + 0.02 * w) * (0.6 + R() * 0.8) * (1 + 0.55 * core);
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a})`); grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
      g.globalCompositeOperation = "source-over";
      for (let i = 0; i < 170; i++) { // dark dust lanes
        const t = 0.08 + R() * 0.9, p = at(t), n = normal(t), off = gauss() * 0.04 * m;
        const x = p.x + n.x * off, y = p.y + n.y * off, r = (0.02 + R() * 0.06) * S;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, `rgba(1,3,10,${0.22 + R() * 0.3})`); grad.addColorStop(1, "rgba(1,3,10,0)");
        g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
      const tints = ["255,255,255", "255,255,255", "176,204,255", "255,228,196"];
      const count = Math.min(6500, Math.floor((W * H) / 420));
      for (let i = 0; i < count; i++) {
        let x = R() * W, y = R() * H;
        if (R() < 0.55) { const t = R(), p = at(t), n = normal(t), off = gauss() * 0.1 * m * (0.5 + width(t)); x = p.x + n.x * off; y = p.y + n.y * off; }
        if (x < 0 || y < 0 || x > W || y > H) continue;
        const s = Math.pow(R(), 6) * 1.5 + 0.4;
        g.fillStyle = `rgba(${tints[Math.floor(R() * tints.length)]},${0.4 + R() * 0.6})`;
        if (s > 0.9) { g.beginPath(); g.arc(x, y, s / 2, 0, 7); g.fill(); } else g.fillRect(x, y, s, s);
      }
      for (let i = 0; i < 16; i++) { // a few bright stars with a soft halo
        const x = R() * W, y = R() * H, r = 7 + R() * 9;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, "rgba(255,255,255,.95)"); grad.addColorStop(0.15, "rgba(190,214,255,.35)"); grad.addColorStop(1, "rgba(150,190,255,0)");
        g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
      const vig = g.createRadialGradient(W / 2, H / 2, m * 0.35, W / 2, H / 2, S * 0.75);
      vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,.5)");
      g.fillStyle = vig; g.fillRect(0, 0, W, H);
    }

    function seed() {
      const R = rng(7), tints = ["#FFFFFF", "#CFE0FF", "#FFE9CC"];
      dots = Array.from({ length: Math.min(190, Math.floor((W * H) / 8000)) }, () => {
        let x = R() * W, y = R() * H;
        if (R() < 0.5) { const t = R(), p = at(t), n = normal(t), off = (R() - 0.5) * 0.3 * Math.min(W, H); x = p.x + n.x * off; y = p.y + n.y * off; }
        return { x, y, r: 0.5 + R() * 1.1, ph: R() * 6.3, sp: 0.8 + R() * 2.4, c: tints[Math.floor(R() * 3)] };
      });
      sparks = Array.from({ length: W < 700 ? 6 : 10 }, () => ({ x: R() * W, y: R() * H, s: 7 + R() * 12, ph: R() * 6.3, sp: 0.6 + R() * 1.1 }));
    }

    function resize() {
      W = window.innerWidth; H = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const c of [bg, fx]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      paintBackground(); seed(); if (calm) draw(0, 0);
    }
    const resizeLater = () => { window.clearTimeout(resizeTimer); resizeTimer = window.setTimeout(resize, 160); };

    function flare(g: CanvasRenderingContext2D, x: number, y: number, s: number, a: number) {
      g.save(); g.translate(x, y); g.fillStyle = `rgba(225,238,255,${a})`;
      g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.1, -s * 0.1, s, 0); g.quadraticCurveTo(s * 0.1, s * 0.1, 0, s);
      g.quadraticCurveTo(-s * 0.1, s * 0.1, -s, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.1, 0, -s); g.fill();
      g.beginPath(); g.arc(0, 0, Math.max(1, s * 0.14), 0, 7); g.fillStyle = `rgba(255,255,255,${a})`; g.fill(); g.restore();
    }

    function draw(time: number, dt: number) {
      const g = fx.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const d of dots) { g.globalAlpha = calm ? 0.7 : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * d.sp + d.ph)); g.fillStyle = d.c; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      for (const s of sparks) flare(g, s.x, s.y, s.s * (calm ? 0.8 : 0.5 + 0.5 * Math.sin(time * s.sp + s.ph) ** 2 * 1.2), calm ? 0.8 : 0.35 + 0.6 * Math.sin(time * s.sp + s.ph) ** 2);
      if (calm) return;
      nextStreak -= dt;
      if (nextStreak <= 0) {
        nextStreak = 3 + Math.random() * 4;
        const a = (Math.random() * 0.4 + 0.15) * Math.PI, v = 520 + Math.random() * 360;
        streaks.push({ x: Math.random() * W * 0.8, y: Math.random() * H * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.9 });
      }
      streaks = streaks.filter((s) => (s.life += dt) < s.max);
      for (const s of streaks) {
        s.x += s.vx * dt; s.y += s.vy * dt;
        const k = 1 - s.life / s.max, len = 0.13, tx = s.x - s.vx * len, ty = s.y - s.vy * len;
        const grad = g.createLinearGradient(s.x, s.y, tx, ty);
        grad.addColorStop(0, `rgba(255,255,255,${k})`); grad.addColorStop(1, "rgba(255,255,255,0)");
        g.strokeStyle = grad; g.lineWidth = 1.6; g.lineCap = "round"; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(tx, ty); g.stroke();
      }
      if (pendingBurst && performance.now() - pendingBurst.at < 1500) {
        for (let i = 0; i < 90; i++) {
          const a = Math.random() * Math.PI * 2, v = 60 + Math.pow(Math.random(), 0.6) * 460;
          bits.push({ x: pendingBurst.x, y: pendingBurst.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.9 + Math.random() * 1.1, r: 0.8 + Math.random() * 2.2 });
        }
      }
      pendingBurst = null;
      bits = bits.filter((b) => (b.life += dt) < b.max);
      for (const b of bits) {
        const drag = Math.pow(0.12, dt); b.vx *= drag; b.vy *= drag; b.x += b.vx * dt; b.y += b.vy * dt;
        const k = 1 - b.life / b.max;
        if (b.r > 2.2) flare(g, b.x, b.y, b.r * 3 * k, k); else { g.fillStyle = `rgba(255,236,190,${k})`; g.beginPath(); g.arc(b.x, b.y, b.r * k + 0.3, 0, 7); g.fill(); }
      }
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min((now - (last || now)) / 1000, 0.05); last = now;
      draw(now / 1000, dt);
    }
    resize();
    window.addEventListener("resize", resizeLater);
    if (!calm) raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(resizeTimer); window.removeEventListener("resize", resizeLater); };
  }, [dark]);

  return (
    <>
      <canvas ref={bgRef} className="stars-bg" aria-hidden />
      <canvas ref={fxRef} className="stars-fx" aria-hidden />
    </>
  );
}
