import { Vector3 } from "three";

// Shared, mutable state between the page (buttons, joystick, radar) and the 3D scene. No React re-renders.
export const input = {
  keys: new Set<string>(),
  joy: { x: 0, y: 0 },      // on-screen stick, -1..1
  look: { x: 0, y: 0 },     // pixels dragged since the last frame
  frozen: false,            // true while a tag is being viewed
  pickNow: false,           // set by the E key or the Pick up button
  jump: 0,                  // +1 / -1: hop to the next / previous project
};

// Time of day where the astronaut stands. The scene writes phase; the page sets skip to fast-forward to the next part of the day.
export type Phase = "Day" | "Afternoon" | "Evening" | "Night";
export const sky = { phase: "Day" as Phase, skip: false };

export const telemetry = {
  up: new Vector3(0, 1, 0),
  forward: new Vector3(0, 0, -1),
  right: new Vector3(1, 0, 0),
  landed: false,
  at: -1,                   // the project last jumped to (-1 = none yet)
  tags: [] as Vector3[],    // where each tag stands (unit vectors from the planet's centre)
  radius: 10,
};
