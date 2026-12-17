// How the visitor is looking at the solar system on a phone: pinch to zoom, drag to tilt, two fingers to move and turn.
import { useSyncExternalStore } from "react";

export const view = {
  zoom: 1,       // 1 = whole system fits; smaller = closer
  tilt: 0,       // radians added to the default viewing angle
  yaw: 0,        // radians the camera has turned around the sun
  panX: 0, panZ: 0,
  touched: false, // a pinch or turn just happened: ignore the tap that ends it
};
export const ZOOM_MIN = 0.28, ZOOM_MAX = 1.15;

const listeners = new Set<() => void>();
let moved = false;
export function changed() {
  const now = Math.abs(view.zoom - 1) > 0.02 || Math.abs(view.tilt) > 0.03 || Math.abs(view.yaw) > 0.03 || Math.hypot(view.panX, view.panZ) > 0.1;
  if (now !== moved) { moved = now; listeners.forEach((l) => l()); }
}
export function resetView() {
  Object.assign(view, { zoom: 1, tilt: 0, yaw: 0, panX: 0, panZ: 0 });
  changed();
}
export function useViewMoved() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => moved, () => false);
}
