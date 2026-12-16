"use client";
import { setStarburst, useStarburst } from "./useStarburst";

export default function StarburstToggle() {
  const on = useStarburst();
  return (
    <button
      type="button" className="burst" aria-pressed={on} aria-label="Starburst mode"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        setStarburst(!on);
        if (!on) window.dispatchEvent(new CustomEvent("starburst", { detail: { x: box.left + box.width / 2, y: box.top + box.height / 2 } }));
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden><path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z" fill="currentColor" /></svg>
      <span>Starburst</span>
    </button>
  );
}
