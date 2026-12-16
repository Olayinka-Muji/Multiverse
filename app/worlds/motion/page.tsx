import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { reels } from "@/data/motion";

export default function MotionVerse() {
  return (
    <main className="verse">
      <SiteHeader name="Motion" text="In this universe, Olayinka makes things move." />
      <div className="clips">
        {reels.map((r, i) => (
          <article key={r.id} className="clip" style={{ ["--i" as string]: i }}>
            <div className="screen">
              <video src={r.src} poster={r.poster} controls playsInline preload="metadata" />
            </div>
            <div className="credits">
              <span className="no">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h2>{r.title}</h2>
                <p><strong>{r.client}</strong> · {r.length}</p>
                <p>{r.note}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Link href="/" className="back">Back to the universe</Link>
    </main>
  );
}
