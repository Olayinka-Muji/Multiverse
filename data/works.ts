import { brands, categories, full } from "./posters";
import { reels } from "./motion";

// Every piece of work, as a dog tag on its verse's planet.
export type Work = {
  key: string;
  title: string;
  group: string;   // tags of the same group stand together, around a signpost
  tag: string;     // small image printed on the tag
  view: string;    // big image shown when picked up
  video?: string;  // motion work plays instead
};

const tagImage = (src: string) => src.replace(/^\/(.*)\.(jpe?g|png)$/i, "/tags/$1.webp");

export function worksFor(id: string): Work[] {
  if (id === "design")
    return [...categories, ...brands].flatMap((c) =>
      c.items.map((p, i) => ({ key: `${c.id}-${i}`, title: p.alt, group: c.name, tag: tagImage(p.src), view: full(p.src) })));
  if (id === "motion")
    return reels.map((r) => ({ key: r.id, title: `${r.client}: ${r.title}`, group: "Motion pieces", tag: r.poster, view: r.poster, video: r.src }));
  return [];
}

// The ordinary page for each verse, kept as the "Gallery view".
export const galleryFor = (id: string) => (id === "design" ? "/worlds/design" : `/worlds/${id}`);
