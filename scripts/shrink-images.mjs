// Makes light .webp copies of every poster: /public/thumbs (grid), /public/full (viewer) and /public/tags (the dog tags on each planet).
// Run once after adding posters:  node scripts/shrink-images.mjs
import sharp from "sharp";
import { readdir, mkdir, stat } from "node:fs/promises";
import path from "node:path";

const roots = ["public/design", "public/case"];
const jobs = [
  { dir: "public/thumbs", width: 720, height: 1100, quality: 76 },
  { dir: "public/full", width: 1600, height: 2000, quality: 84 },
  { dir: "public/tags", width: 320, height: 440, quality: 72 },
];

for (const root of roots) {
  for (const name of await readdir(root)) {
    if (!/\.(jpe?g|png)$/i.test(name)) continue;
    const src = path.join(root, name);
    const rel = path.relative("public", src).replace(/\.(jpe?g|png)$/i, ".webp");
    for (const j of jobs) {
      const out = path.join(j.dir, rel);
      const done = await stat(out).catch(() => null);
      if (done && done.mtimeMs > (await stat(src)).mtimeMs) continue;
      await mkdir(path.dirname(out), { recursive: true });
      await sharp(src).resize(j.width, j.height, { fit: "inside", withoutEnlargement: true }).webp({ quality: j.quality }).toFile(out);
      console.log("made", out);
    }
  }
}
