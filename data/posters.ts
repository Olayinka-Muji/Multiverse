export type Poster = { src: string; alt: string };

// Light versions made from each original: a small one for grids, a sharp one for the viewer.
// After adding a new poster, run `node scripts/shrink-images.mjs` to make them.
export const thumb = (src: string) => src.replace(/^\/(.*)\.(jpe?g|png)$/i, "/thumbs/$1.webp");
export const full = (src: string) => src.replace(/^\/(.*)\.(jpe?g|png)$/i, "/full/$1.webp");
export type Category = { id: string; name: string; note: string; items: Poster[] };

// Add a category or a poster here and the Posters page, filters and previews update.
// Put image files in /public/design and point `src` at them.
export const categories: Category[] = [
  {
    id: "bod-political-campaign",
    name: "BOD Political Campaign",
    note: "Nnamdi Azikiwe Hall, University of Ibadan: The Era of Greatness",
    items: [1, 2, 3, 4].map((n) => ({ src: `/design/bod-${n}.jpg`, alt: `BOD political campaign poster ${n}` })),
  },
  {
    id: "dynamic-era",
    name: "The Dynamic Era",
    note: "Awofeso Ayomide's campaign for UI Students' Union President",
    items: [
      "Welcome to the Dynamic Era",
      "It's about time for the Dynamic Era",
      "The Dynamic Core: ten values of the campaign",
      "Every hall, every voice: the halls of residence board",
      "Campaign quote: we choose dynamism",
      "Vote Awofeso Ayomide for UI SU President",
      "Success in your exams, a vote message to Greatest Uites",
      "Dynamism at a glance: the four pillars",
      "Pillar 1: Adaptability",
      "Pillar 2: Proactiveness",
      "Pillar 3: Inclusivity",
      "Pillar 4: Sustainability",
      "Welcome back to school",
    ].map((alt, i) => ({ src: `/design/era-${i + 1}.jpg`, alt })),
  },
  {
    id: "creative-block",
    name: "The Creative Block",
    note: "Carousel: is creative block real? Swipe through the slides",
    items: Array.from({ length: 9 }, (_, i) => ({ src: `/design/block-${i + 1}.jpg`, alt: `The Creative Block carousel, slide ${i + 1} of 9` })),
  },
  {
    id: "case-file",
    name: "Case File Campaign",
    note: "A creative is on the run",
    items: Array.from({ length: 9 }, (_, i) => ({ src: `/case/${i + 1}.jpg`, alt: `Case file campaign, page ${i + 1} of 9` })),
  },
  {
    id: "event-graphics",
    name: "Event Graphics",
    note: "Posters for parties, summits and gatherings",
    items: [
      { src: "/design/poster-1.jpg", alt: "Shakara, a Kalakuta themed rave" },
      { src: "/design/poster-2.jpg", alt: "Take Note, the Financial Summit" },
      { src: "/design/poster-3.jpg", alt: "Party with the Elders" },
    ],
  },
  {
    id: "more-posters",
    name: "More Posters",
    note: "Campaign and personal work",
    items: [
      { src: "/design/poster-5.jpg", alt: "2026: Making it small" },
    ],
  },
];

// The Brand Identity collection: one entry per brand, shown on its own page (not with the posters).
export const brands: Category[] = [
  {
    id: "rumor",
    name: "Rumor",
    note: "Logo, submark, colour, type and application for a streetwear label",
    items: [
      "Rumor brand identity: Spread the rumor",
      "Rumor brand file: logotype, submark, colour and type on one page",
      "Rumor logo variations: primary, reversed, solid and mono",
      "Rumor submark: the R cut from the logotype",
      "Rumor type: Rammetto One over Martian Mono",
      "Rumor colour: ink, paper, concrete, asphalt and signal yellow",
      "Rumor in the wild: tee, storefront and outerwear",
    ].map((alt, i) => ({ src: `/design/rumor-${i + 1}.jpg`, alt })),
  },
  {
    id: "twinkle-tale",
    name: "Twinkle Tale",
    note: "Logo, marks, pattern, colour and application for a craft cocktail bar",
    items: [
      "Twinkle Tale brand board: logo, marks, type, colour and application",
      "Twinkle Tale logo with glass and citrus marks",
      "Twinkle Tale citrus mark, neon sign and wordmark type",
      "Twinkle Tale neon sign and hanging sign on the bar's brick front",
      "Twinkle Tale coaster beside a cocktail",
      "Twinkle Tale opening poster: We are now in business",
      "Twinkle Tale pattern: cocktail glass and citrus slice",
      "Twinkle Tale primary logo on night purple",
      "Twinkle Tale wordmark on night purple",
    ].map((alt, i) => ({ src: `/design/twinkle-${i + 1}.jpg`, alt })),
  },
];
