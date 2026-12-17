"use client";
import { setStarburst, useStarburst } from "./useStarburst";

export default function StarburstToggle() {
  const on = useStarburst();

  function flip(e: React.MouseEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const next = !on;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const done = () => { if (next) window.dispatchEvent(new CustomEvent("starburst", { detail: { x, y } })); };
    // The new look spreads out from the switch like a ripple (where the browser supports it).
    const start = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }).startViewTransition;
    if (!start || reduced) { setStarburst(next); done(); return; }
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const move = start.call(document, () => setStarburst(next));
    move.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 1000, easing: "cubic-bezier(.65,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      );
      window.setTimeout(done, 250);
    }).catch(done);
  }

  return (
    <button type="button" className="burst float orb" aria-pressed={on} aria-label={on ? "Turn off Starburst mode" : "Turn on Starburst mode"} onClick={flip}>
      <svg className="star" viewBox="0 0 24 24" aria-hidden><path d="M12 1.5l2.1 8.4 8.4 2.1-8.4 2.1L12 22.5l-2.1-8.4L1.5 12l8.4-2.1z" /></svg>
      <svg className="spark s1" viewBox="0 0 24 24" aria-hidden><path d="M12 1.5l2.1 8.4 8.4 2.1-8.4 2.1L12 22.5l-2.1-8.4L1.5 12l8.4-2.1z" /></svg>
      <svg className="spark s2" viewBox="0 0 24 24" aria-hidden><path d="M12 1.5l2.1 8.4 8.4 2.1-8.4 2.1L12 22.5l-2.1-8.4L1.5 12l8.4-2.1z" /></svg>
      <span className="burst-tip" aria-hidden>{on ? "Starburst on" : "Starburst"}</span>
    </button>
  );
}
