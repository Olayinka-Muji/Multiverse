export type Poster = { src: string; alt: string };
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
      { src: "/design/poster-4.jpg", alt: "The Dynamic Core, Dynamic Era 27" },
      { src: "/design/poster-5.jpg", alt: "2026: Making it small" },
    ],
  },
];
