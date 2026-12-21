import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { brands, categories, thumb } from "@/data/posters";

const cards = [
  { title: "The Posters", href: "/worlds/design/posters", tiles: categories.flatMap((c) => c.items.slice(0, 2).map((p) => thumb(p.src))).slice(0, 7) },
  { title: "The Brand Identity", href: "/worlds/design/brand-identity", tiles: brands.flatMap((c) => c.items.slice(0, 4).map((p) => thumb(p.src))).slice(0, 7) },
];

export default function DesignVerse() {
  return (
    <main className="verse">
      <SiteHeader name="Graphics" text="In this universe, Olayinka created exceptional designs." />
      <div className="cards">
        {cards.map((c) => (
          <section key={c.title} className="card" data-flip={c.title.includes("Brand")}>
            <h2>{c.title}</h2>
            <div className="tiles">
              <div className="track" style={{ ["--dur" as string]: `${(c.tiles.length || 3) * 7}s` }}>
                {[0, 1].map((copy) => (
                  <div className="set" key={copy} aria-hidden={copy === 1}>
                    {c.tiles.length
                      ? c.tiles.map((src, i) => <img key={src} src={src} alt={copy ? "" : `${c.title}: preview ${i + 1}`} loading="lazy" />)
                      : [0, 1, 2].map((i) => <div key={i} className="tile">Preview</div>)}
                  </div>
                ))}
              </div>
            </div>
            <Link href={c.href} className="explore">Explore</Link>
          </section>
        ))}
      </div>
      <Link href="/" className="back">Back to the universe</Link>
    </main>
  );
}
