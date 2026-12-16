import { CanvasTexture, SRGBColorSpace } from "three";
import type { Surface } from "@/data/worlds";

// Placeholder surfaces drawn in code. Replace with artwork later.
export function makeTexture(colour: string, surface: Surface | "sun") {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  g.fillStyle = colour; g.fillRect(0, 0, 512, 256);
  g.fillStyle = g.strokeStyle = "#171310";
  const r = (n: number) => Math.random() * n;
  if (surface === "halftone")
    for (let x = 0; x < 512; x += 16) for (let y = 0; y < 256; y += 16) {
      g.beginPath(); g.arc(x, y, 1 + (x / 512) * 6, 0, 7); g.fill();
    }
  if (surface === "film") {
    g.fillRect(0, 70, 512, 116); g.fillStyle = colour;
    for (let x = 8; x < 512; x += 32) { g.fillRect(x, 76, 14, 12); g.fillRect(x, 168, 14, 12); }
    for (let x = 8; x < 512; x += 85) g.fillRect(x, 96, 74, 64);
  }
  if (surface === "type")
    for (let y = 14; y < 256; y += 16) for (let x = 6; x < 500; ) {
      const w = 8 + r(36); g.fillRect(x, y, w, 5); x += w + 8;
    }
  if (surface === "marks") {
    g.strokeStyle = "#9B1C12"; g.lineWidth = 6;
    for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(r(512), r(256), 20 + r(30), 14 + r(20), r(3), 0, 6); g.stroke(); }
  }
  if (surface === "grain") for (let i = 0; i < 2500; i++) g.fillRect(r(512), r(256), 1 + r(4), 1 + r(4));
  if (surface === "split") {
    g.fillStyle = "#E9E6DA"; g.fillRect(256, 0, 256, 256);
    g.fillStyle = "#D9C27A"; g.fillRect(232, 0, 48, 256);
  }
  if (surface === "sun") for (let i = 0; i < 40; i++) {
    g.fillStyle = ["#F08A3C", "#E9E6DA", "#FFDD78", "#E4432F"][i % 4];
    g.save(); g.translate(r(512), r(256)); g.rotate(r(3)); g.fillRect(0, 0, 20 + r(70), 12 + r(44)); g.restore();
  }
  // grunge: ink speckle and scratches
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = i % 2 ? "rgba(12,18,48,.35)" : "rgba(233,230,218,.3)";
    g.fillRect(r(512), r(256), r(2), r(2));
  }
  g.strokeStyle = "rgba(233,230,218,.35)"; g.lineWidth = 0.6;
  for (let i = 0; i < 45; i++) {
    const x = r(512), y = r(256);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + r(60) - 30, y + r(14) - 7); g.stroke();
  }
  const t = new CanvasTexture(c);
  t.anisotropy = 8;
  t.colorSpace = SRGBColorSpace;
  return t;
}
