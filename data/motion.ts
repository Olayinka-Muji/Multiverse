export type Reel = { id: string; title: string; client: string; note: string; src: string; poster: string; length: string };

// Add a motion piece here: drop the .mp4 and a poster image (.webp or .jpg) in /public/motion.
export const reels: Reel[] = [
  {
    id: "aive-bulk-orders",
    title: "Bulk Orders",
    client: "Aive Express",
    note: "Product explainer: from customer chats to booked deliveries in seconds.",
    src: "/motion/aive-bulk-orders.mp4",
    poster: "/motion/aive-bulk-orders.webp",
    length: "0:53",
  },
  {
    id: "aive-quote-tool",
    title: "Quote Tool",
    client: "Aive Express",
    note: "Product spot: pick two states on the map and get a delivery price instantly.",
    src: "/motion/aive-quote-tool.mp4",
    poster: "/motion/aive-quote-tool.webp",
    length: "0:31",
  },
];
