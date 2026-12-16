export type Surface = "halftone" | "film" | "type" | "marks" | "grain" | "split";
export type World = {
  id: string; name: string; blurb: string; colour: string; surface: Surface;
  size: number; radius: number; speed: number; lift: number;
};

// Add a verse by adding an entry. The solar system, menu and page follow.
export const worlds: World[] = [
  { id: "design", name: "Design-verse", blurb: "Design, branding, posters and campaigns.", colour: "#BE1E14", surface: "halftone", size: 0.52, radius: 2.7, speed: 0.16, lift: 0 },
  { id: "motion", name: "Motion-verse", blurb: "Motion graphics and video editing.", colour: "#2F7374", surface: "film", size: 0.47, radius: 3.4, speed: 0.22, lift: 0 },
  { id: "videography", name: "Videography-verse", blurb: "Videography and cinematography.", colour: "#B8854E", surface: "film", size: 0.48, radius: 4.1, speed: 0.12, lift: 0 },
  { id: "script-writing", name: "Script Writing-verse", blurb: "Scripts, stories and concepts.", colour: "#E9DFC2", surface: "type", size: 0.44, radius: 4.8, speed: 0.1, lift: 0 },
  { id: "direction", name: "Direction-verse", blurb: "Creative direction and art direction.", colour: "#D9702C", surface: "marks", size: 0.48, radius: 5.5, speed: 0.09, lift: 0 },
  { id: "experiments", name: "Experiments-verse", blurb: "Photography and visual explorations.", colour: "#6B160F", surface: "grain", size: 0.4, radius: 6.2, speed: 0.13, lift: 0.18 },
  { id: "collaborations", name: "Collaborations-verse", blurb: "Partnerships and commissioned work.", colour: "#D9A520", surface: "split", size: 0.48, radius: 6.9, speed: 0.07, lift: 0 },
];
