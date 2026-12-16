import { CanvasTexture, SRGBColorSpace } from "three";
import type { Surface } from "@/data/worlds";

const mix = (hex: string, to: string, t: number) => {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

// The sun: a flat, smooth disc that always faces the viewer, warm red to yellow.
export function makeSunDisc() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.scale(0.5, 0.5);
  g.save(); g.beginPath(); g.arc(512, 512, 480, 0, Math.PI * 2); g.clip();
  const fill = g.createLinearGradient(230, 170, 800, 880);
  fill.addColorStop(0, "#D9261B"); fill.addColorStop(0.45, "#F2862F"); fill.addColorStop(1, "#FFD43B");
  g.fillStyle = fill; g.fillRect(0, 0, 1024, 1024);
  // a few darker sunspots and fine grain, like the printed poster
  const spot = (x: number, y: number, r: number) => { g.fillStyle = "rgba(120,20,10,.28)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  spot(400, 330, 7); spot(640, 300, 5); spot(300, 560, 6); spot(690, 650, 4); spot(560, 470, 5); spot(430, 720, 4);
  for (let i = 0; i < 2500; i++) { g.fillStyle = i % 2 ? "rgba(255,240,200,.18)" : "rgba(90,20,10,.14)"; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2.4, 2.4); }
  g.restore();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function makeGlow(core: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const fade = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  fade.addColorStop(0, core); fade.addColorStop(1, "rgba(255,200,60,0)");
  g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// Planet surfaces: a smooth two-tone gradient with one faint illustrated motif each.
export function makeTexture(colour: string, surface: Surface | "sun", k = 2) {
  // k = detail: 2 gives 1024x512 (plenty for a globe this size), 1 gives 512x256 for phones
  const c = document.createElement("canvas");
  c.width = 512 * k; c.height = 256 * k;
  const g = c.getContext("2d")!;
  g.scale(k, k);
  const shade = g.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, mix(colour, "#FFFFFF", 0.2)); shade.addColorStop(0.55, colour); shade.addColorStop(1, mix(colour, "#000000", 0.28));
  g.fillStyle = shade; g.fillRect(0, 0, 512, 256);
  const dark = "rgba(23,19,16,.34)", light = "rgba(255,248,230,.38)";
  let seed = 7 + surface.length * 13;
  const r = (n: number) => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * n; };
  g.lineCap = "round";
  if (surface === "halftone") {
    g.fillStyle = dark;
    for (let x = 6; x < 512; x += 14) for (let y = 6; y < 256; y += 14) { g.beginPath(); g.arc(x, y, 0.8 + 3.8 * (0.5 + 0.5 * Math.sin(x / 38 + y / 90)), 0, 7); g.fill(); }
  }
  if (surface === "film") {
    g.fillStyle = dark; g.fillRect(0, 76, 512, 104);
    g.fillStyle = light;
    for (let x = 6; x < 512; x += 20) { g.fillRect(x, 82, 9, 7); g.fillRect(x, 167, 9, 7); }
    for (let x = 10; x < 512; x += 64) g.fillRect(x, 98, 54, 60);
  }
  if (surface === "type") {
    g.fillStyle = dark;
    for (let y = 16; y < 240; y += 12) for (let x = 6; x < 500; ) { const w = 10 + r(34); g.fillRect(x, y, w, 3.6); x += w + 7; }
  }
  if (surface === "marks") {
    g.strokeStyle = "rgba(110,15,8,.5)"; g.lineWidth = 3.6;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(30 + i * 56, 50 + r(150), 22 + r(10), 14 + r(8), r(3), 0, 5.9); g.stroke(); }
  }
  if (surface === "grain") {
    for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? light : dark; g.fillRect(r(512), r(256), 0.8 + r(1.8), 0.8 + r(1.8)); }
  }
  if (surface === "split") {
    g.fillStyle = "rgba(255,248,230,.5)"; g.fillRect(256, 0, 256, 256);
    g.strokeStyle = dark; g.lineWidth = 1.6; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 256); g.stroke(); g.setLineDash([]);
  }
  // fine paper grain over everything
  for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? "rgba(23,19,16,.10)" : "rgba(255,248,230,.14)"; g.fillRect(r(512), r(256), 1.2, 1.2); }
  const t = new CanvasTexture(c);
  t.anisotropy = 4;
  t.colorSpace = SRGBColorSpace;
  return t;
}
