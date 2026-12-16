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
    <button type="button" className="burst float" aria-pressed={on} aria-label="Starburst mode" title="Starburst mode" onClick={flip}>
      <span className="track" aria-hidden>
        <i className="knob"><svg viewBox="0 0 24 24"><path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z" fill="currentColor" /></svg></i>
      </span>
      <span className="burst-label">Starburst</span>
    </button>
  );
}
