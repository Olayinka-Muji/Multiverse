"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { worlds } from "@/data/worlds";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

// Lives in the root layout, so the 3D scene survives page changes.
export default function Universe() {
  const path = usePathname();
  const router = useRouter();
  const home = path === "/";
  const [webgl, setWebgl] = useState(false);
  const [still, setStill] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const flight = useRef({ p: 0 });
  const [cinema, setCinema] = useState<null | { name: string; out: boolean }>(null);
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
      const ready = pathRef.current.startsWith("/worlds");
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

  useEffect(() => {
    setWebgl(!!document.createElement("canvas").getContext("webgl2"));
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!home) return;
    setActive(null);
    setCinema(null);
    html().remove("cinema");
    const tween = gsap.to(flight.current, { p: 0, duration: still ? 0 : 1.4, ease: "power3.inOut", onComplete: () => setSelected(null) });
    return () => { tween.kill(); };
  }, [home, still]);

  function go(id: string) {
    if (selected && home && flight.current.p > 0) return;
    const url = `/worlds/${id}`;
    if (!webgl || still) return router.push(url);
    setSelected(id);
    gsap.to(flight.current, { p: 1, duration: 1.5, ease: "power3.inOut" });
    // Open the page on a timer, so a slow or stalled animation can never block it.
    // Bars close over the zoom, and the page opens once the screen is fully covered.
    html().add("cinema");
    window.setTimeout(() => { setPct(0); setCinema({ name: worlds.find((w) => w.id === id)!.name, out: false }); }, 800);
    window.setTimeout(() => router.push(url), 1750);
    // Last resort: a normal browser load if the page still hasn't changed.
    window.setTimeout(() => { if (window.location.pathname === "/") window.location.assign(url); }, 7000);
  }

  // Touch screens: first tap previews, second tap enters.
  function pick(id: string) {
    if (window.matchMedia("(hover: none)").matches && active !== id) setActive(id);
    else go(id);
  }

  return (
    <>
      {webgl && (
        <div className="sky" style={{ visibility: home ? "visible" : "hidden" }} aria-hidden>
          <Scene active={active} selected={selected} still={still} paused={!home} flight={flight} onHover={setActive} onPick={pick} onSun={() => router.push("/about")} />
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
          <nav aria-label="Verses" className="verses">
            {worlds.map((w) => (
              <button key={w.id} onClick={() => go(w.id)} onMouseEnter={() => setActive(w.id)} onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(w.id)} data-on={active === w.id}>{w.name}</button>
            ))}
          </nav>
        </div>
      )}
      {cinema && (
        <div className="cinema" data-out={cinema.out} aria-hidden>
          <i className="bar top" /><i className="bar bottom" />
          <div className="reel">
            <small>Entering</small>
            <h2>{cinema.name.split("-")[0]}-<em>{cinema.name.split("-")[1]}</em></h2>
            <div className="line"><b style={{ width: `${pct}%` }} /></div>
            <span>{String(pct).padStart(3, "0")}</span>
          </div>
        </div>
      )}
    </>
  );
}
