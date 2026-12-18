"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { resetView, useViewMoved } from "./view";
import { worlds } from "@/data/worlds";
import { galleryFor, worksFor } from "@/data/works";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

// Lives in the root layout, so the 3D scene survives page changes.
export default function Universe() {
  const path = usePathname();
  const router = useRouter();
  const home = path === "/";
  const [webgl, setWebgl] = useState(false);
  const [wanted, setWanted] = useState(false); // load the 3D scene only once someone reaches the home page
  const moved = useViewMoved();
  const film = useSyncExternalStore(
    (l) => { const o = new MutationObserver(l); o.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); return () => o.disconnect(); },
    () => document.documentElement.classList.contains("intro-film"), () => false); // while the intro film plays, the solar system rests
  const [still, setStill] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const flight = useRef({ p: 0 });
  const [touch, setTouch] = useState(false);
  const [band, setBand] = useState<null | { top: number; bottom: number }>(null);
  const [cinema, setCinema] = useState<null | { name: string; out: boolean; label: string }>(null);
  const [choice, setChoice] = useState<string | null>(null); // the verse asking: walk its globe, or open its gallery?
  const [pct, setPct] = useState(0);
  const pathRef = useRef(path);
  pathRef.current = path;
  const html = () => document.documentElement.classList;

  // Cinematic loading: bars close, title and counter run, bars open on the new page.
  useEffect(() => {
    if (!cinema || cinema.out) return;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const t = (performance.now() - start) / 2200;
      const ready = pathRef.current.startsWith("/land") || pathRef.current.startsWith("/worlds");
      const value = Math.min(ready ? 100 : 92, Math.round(100 * (1 - Math.pow(1 - Math.min(t, 1), 3))));
      setPct(value);
      if (value >= 100) {
        html().remove("cinema");
        setCinema((c) => (c ? { ...c, out: true } : c));
        window.setTimeout(() => setCinema(null), 1100);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cinema]);

  useEffect(() => { if (home) setWanted(true); }, [home]);

  useEffect(() => {
    setWebgl(!!document.createElement("canvas").getContext("webgl2"));
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setTouch(window.matchMedia("(hover: none)").matches);
  }, []);

  // Phones: the 3D scene lives exactly between the title block and the verse menu.
  useEffect(() => {
    if (!home) return;
    const measure = () => {
      const head = document.querySelector(".hud header");
      const foot = document.querySelector(".hud .dock");
      // keep the floating Starburst switch just above the verse menu
      const strip = foot && foot.getBoundingClientRect().height > 0 ? foot : document.querySelector(".hud .verses");
      if (strip) document.documentElement.style.setProperty("--dock-lift", `${Math.max(0, Math.round(window.innerHeight - strip.getBoundingClientRect().top))}px`);
      if (window.innerWidth >= 700 || !head || !foot) return setBand(null);
      setBand({ top: Math.round(head.getBoundingClientRect().bottom), bottom: Math.round(window.innerHeight - foot.getBoundingClientRect().top) });
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    document.querySelectorAll(".hud header, .hud .dock").forEach((n) => watch?.observe(n));
    return () => { window.removeEventListener("resize", measure); watch?.disconnect(); document.documentElement.style.removeProperty("--dock-lift"); };
  }, [home]);

  useEffect(() => {
    if (!home) return;
    setActive(null);
    setChoice(null);
    setCinema(null);
    html().remove("cinema");
    const tween = gsap.to(flight.current, { p: 0, duration: still ? 0 : 1.4, ease: "power3.inOut", onComplete: () => setSelected(null) });
    return () => { tween.kill(); };
  }, [home, still]);

  // Before going anywhere, ask how: explore the globe, or open the gallery.
  function choose(id: string) {
    if (selected && home && flight.current.p > 0) return;
    setActive(id);
    setChoice(id);
  }

  function go(id: string, mode: "globe" | "gallery" = "globe") {
    if (selected && home && flight.current.p > 0) return;
    setChoice(null);
    const url = mode === "globe" ? `/land/${id}` : galleryFor(id);
    if (!webgl || still) return router.push(url);
    setSelected(id);
    gsap.to(flight.current, { p: 1, duration: 1.5, ease: "power3.inOut" });
    // Open the page on a timer, so a slow or stalled animation can never block it.
    // Bars close over the zoom, and the page opens once the screen is fully covered.
    html().add("cinema");
    window.setTimeout(() => { setPct(0); setCinema({ name: worlds.find((w) => w.id === id)!.name, out: false, label: mode === "globe" ? "Landing on" : "Opening the gallery of" }); }, 800);
    window.setTimeout(() => router.push(url), 1750);
    // Last resort: a normal browser load if the page still hasn't changed.
    window.setTimeout(() => { if (window.location.pathname === "/") window.location.assign(url); }, 7000);
  }

  // Touch screens: first tap previews, second tap asks how to enter.
  function pick(id: string) {
    if (touch && active !== id) setActive(id);
    else choose(id);
  }

  useEffect(() => {
    if (!choice) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setChoice(null); setActive(null); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [choice]);

  const shown = worlds.find((w) => w.id === active);
  return (
    <>
      {webgl && wanted && (
        <div className="sky" style={{ visibility: home ? "visible" : "hidden", ...(band ? { top: band.top, bottom: band.bottom } : {}) }} aria-hidden>
          <Scene active={active} selected={selected} still={still} paused={!home} film={film} flight={flight}
            onHover={(id) => { if (!(touch && id !== null && id !== "sun")) setActive(id); }} onPick={pick} onSun={() => router.push("/about")} />
        </div>
      )}
      {home && (
        <div className="hud">
          <header>
            <div>
              <h1>Multiverse <span>of <em>Madness</em></span></h1>
              <p>This is Olayinka’s universe. He’s a creative creator,<br /><Link href="/about">explore his multiverse.</Link></p>
            </div>
            <nav aria-label="Main">
              <Link href="/about">About me</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/contact" className="hire">Hire now</Link>
            </nav>
          </header>
          <div className="dock">
            <div className="peek" aria-live="polite">
              {shown ? (
                <>
                  <p><strong>{shown.name}</strong><span>{shown.blurb}</span></p>
                  <button onClick={() => choose(shown.id)}>Enter</button>
                </>
              ) : moved ? (
                <>
                  <p className="hint left">Pinch to zoom · two fingers to move and turn</p>
                  <button className="ghost" onClick={resetView}>Reset view</button>
                </>
              ) : (
                <p className="hint">Tap a moon · pinch to zoom · drag to spin and tilt</p>
              )}
            </div>
            <nav aria-label="Verses" className="verses">
              {worlds.map((w) => (
                <button key={w.id} onClick={() => choose(w.id)} onMouseEnter={() => !touch && setActive(w.id)} onMouseLeave={() => !touch && !choice && setActive(null)}
                  onFocus={() => setActive(w.id)} data-on={active === w.id}>{w.name}</button>
              ))}
            </nav>
          </div>
        </div>
      )}
      {home && choice && <Choice id={choice} onGo={(mode) => go(choice, mode)} onClose={() => { setChoice(null); setActive(null); }} />}
      {cinema && (
        <div className="cinema" data-out={cinema.out} aria-hidden>
          <i className="bar top" /><i className="bar bottom" />
          <div className="reel">
            <small>{cinema.label}</small>
            <h2><em>{cinema.name}</em></h2>
            <div className="line"><b style={{ width: `${pct}%` }} /></div>
            <span>{String(pct).padStart(3, "0")}</span>
          </div>
        </div>
      )}
    </>
  );
}

// How to enter a verse: walk its globe, or open its gallery. Shows a preview of what's there first.
function Choice({ id, onGo, onClose }: { id: string; onGo: (mode: "globe" | "gallery") => void; onClose: () => void }) {
  const world = worlds.find((w) => w.id === id)!;
  const works = worksFor(id);
  const sections = [...new Set(works.map((w) => w.group))].map((g) => ({ name: g, n: works.filter((w) => w.group === g).length }));
  // a few from each section, so the preview shows the range
  const peek = sections.flatMap((s) => works.filter((w) => w.group === s.name).slice(0, 2)).slice(0, 10);
  return (
    <div className="choice" role="dialog" aria-modal="true" aria-label={`Enter ${world.name}`} onClick={onClose}>
      <div className="choice-card" style={{ ["--planet" as string]: world.colour }} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="choice-x" onClick={onClose} aria-label="Close">×</button>
        <header>
          <i className="choice-orb" aria-hidden />
          <div>
            <small>{works.length ? `${works.length} ${works.length === 1 ? "piece" : "pieces"} · ${sections.length} ${sections.length === 1 ? "section" : "sections"}` : "Coming soon"}</small>
            <h2>{world.name}</h2>
            <p>{world.blurb}</p>
          </div>
        </header>
        {peek.length ? (
          <div className="choice-peek" aria-label="Preview">
            <div className="choice-track" style={{ ["--dur" as string]: `${peek.length * 3.2}s` }}>
              {[0, 1].map((copy) => (
                <div className="choice-set" key={copy} aria-hidden={copy === 1}>
                  {peek.map((w) => <img key={w.key} src={w.tag} alt={copy ? "" : w.title} loading="lazy" />)}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="choice-empty">Nothing has landed here yet. The work is still on its way.</p>
        )}
        {sections.length > 0 && (
          <ul className="choice-sections">
            {sections.map((s) => <li key={s.name}>{s.name} <b>{s.n}</b></li>)}
          </ul>
        )}
        <div className="choice-go">
          <button type="button" className="globe" onClick={() => onGo("globe")} autoFocus>
            <strong>Explore the globe</strong><span>Land and walk the planet. Pick up a section&apos;s pack of tags.</span>
          </button>
          <button type="button" className="gallery" onClick={() => onGo("gallery")}>
            <strong>Gallery view</strong><span>See everything laid out on one page.</span>
          </button>
        </div>
      </div>
    </div>
  );
}
