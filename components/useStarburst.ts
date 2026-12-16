"use client";
import { useSyncExternalStore } from "react";

const subscribe = (notify: () => void) => {
  const watch = new MutationObserver(notify);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => watch.disconnect();
};

// True while Starburst mode (dark sky with stars) is on.
export const useStarburst = () =>
  useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("starburst"), () => false);

export function setStarburst(on: boolean) {
  document.documentElement.classList.toggle("starburst", on);
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
  meta.content = on ? "#02050f" : "#F1EFEF"; // colours the phone browser bar to match
  try { localStorage.setItem("starburst", on ? "1" : "0"); } catch { /* private mode: just don't remember it */ }
}
