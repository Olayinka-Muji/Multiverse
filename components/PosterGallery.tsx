"use client";
import { useEffect, useRef, useState } from "react";
import { full, thumb, type Category } from "@/data/posters";

export default function PosterGallery({ categories, unit = "poster", label = "Poster categories" }: { categories: Category[]; unit?: string; label?: string }) {
  const [active, setActive] = useState("all");
  const [open, setOpen] = useState<null | { list: { src: string; alt: string }[]; i: number }>(null);
  const touch = useRef(0);
  const step = (n: number) => setOpen((o) => (o ? { ...o, i: (o.i + n + o.list.length) % o.list.length } : o));
  const shown = categories.find((c) => c.id === active); // the open category; none = the category previews
  const top = useRef<HTMLDivElement>(null);
  const openCat = (id: string) => {
    setActive(id);
    // bring the start of the gallery into view when switching
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const count = (n: number) => `${n} ${n === 1 ? unit : `${unit}s`}`;

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => (o ? { ...o, i: (o.i + 1) % o.list.length } : o));
      if (e.key === "ArrowLeft") setOpen((o) => (o ? { ...o, i: (o.i - 1 + o.list.length) % o.list.length } : o));
    };
    window.addEventListener("keydown", key);
    // fetch the next and previous posters in the background so arrows feel instant
    for (const n of [1, -1]) { const img = new Image(); img.src = full(open.list[(open.i + n + open.list.length) % open.list.length].src); }
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  return (
    <>
      <div className="chips" role="group" aria-label={label} ref={top}>
        {[{ id: "all", name: "All categories" }, ...categories].map((c) => (
          <button key={c.id} className="chip" aria-pressed={active === c.id} onClick={() => openCat(c.id)}>{c.name}</button>
        ))}
      </div>
      {!shown && (
        // one preview per category: tap it to see the rest
        <div className="covers">
          {categories.map((c, k) => (
            <button key={c.id} type="button" className="cover" style={{ animationDelay: `${k * 0.06}s` }} onClick={() => openCat(c.id)} aria-label={`Open ${c.name}, ${count(c.items.length)}`}>
              <span className="cover-stack" aria-hidden>
                {c.items.slice(0, 3).reverse().map((p, i, arr) => (
                  <img key={p.src} src={thumb(p.src)} alt="" data-depth={arr.length - 1 - i} loading={k > 3 ? "lazy" : "eager"} decoding="async" />
                ))}
              </span>
              <span className="cover-text">
                <strong>{c.name}</strong>
                <small>{c.note}</small>
                <em>{count(c.items.length)} · View all →</em>
              </span>
            </button>
          ))}
        </div>
      )}
      {shown && [shown].map((c) => (
        <section key={c.id} className="cat">
          <button type="button" className="cat-back" onClick={() => openCat("all")}>← All categories</button>
          <h3><span>{c.name}</span><small>{c.note} · {count(c.items.length)}</small></h3>
          <div className="masonry">
            {c.items.map((p, i) => (
              <figure key={p.src} style={{ animationDelay: `${i * 0.07}s` }} onClick={() => setOpen({ list: c.items, i })}>
                <img src={thumb(p.src)} alt={p.alt} loading={i > 3 ? "lazy" : "eager"} decoding="async" />
              </figure>
            ))}
          </div>
        </section>
      ))}
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Design viewer" onClick={() => setOpen(null)}>
          <img src={full(open.list[open.i].src)} alt={open.list[open.i].alt}
            onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1); }} />
          <button className="lb-close" aria-label="Close">Close</button>
          {open.list.length > 1 && (
            <>
              <button className="lb-nav prev" aria-label="Previous" onClick={(e) => { e.stopPropagation(); step(-1); }}>←</button>
              <button className="lb-nav next" aria-label="Next" onClick={(e) => { e.stopPropagation(); step(1); }}>→</button>
              <span className="lb-count">{open.i + 1} / {open.list.length}</span>
            </>
          )}
        </div>
      )}
    </>
  );
}
