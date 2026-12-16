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
  try { localStorage.setItem("starburst", on ? "1" : "0"); } catch { /* private mode: just don't remember it */ }
}
