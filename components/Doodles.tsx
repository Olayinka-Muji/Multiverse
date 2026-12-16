// Original hand-drawn style rockets and stars that drift behind every page.
function Rocket() {
  return (
    <svg viewBox="0 0 100 210" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 6C26 30 22 75 30 122H70C78 75 74 30 50 6ZM49 8C28 34 24 76 32 121" />
      <path d="M36 26q14 4 29-1M27 60q23 6 46 0M29 100q20 5 42 1" />
      <circle cx="50" cy="78" r="12" /><circle cx="51" cy="79" r="8" />
      <path d="M45 80l9-8M47 85l10-9M29 92C12 104 10 124 14 146q6-18 19-22M71 92c17 12 19 32 15 54q-6-18-19-22M50 98q-5 24 0 46q5-22 0-46M38 123l-2 9h28l-2-9" />
      <path className="flame" d="M40 140q0 30 8 62M50 148v50M60 140q0 28-7 52M34 144l3 26M66 143l-3 34" />
    </svg>
  );
}
const Star = () => (
  <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
    <path d="M50 6l11 31 33-3-25 22 14 34-31-19-30 23 9-35L5 40l33-2ZM52 9l10 29" />
  </svg>
);

// left %, top %, width px, seconds per loop, start delay
const rockets = [[6, 55, 70, 34, -4], [82, 30, 95, 46, -20], [44, 70, 48, 29, -15]];
const stars = [[12, 18, 34], [28, 72, 20], [38, 12, 18], [58, 24, 28], [66, 80, 36], [90, 65, 22], [76, 10, 30], [4, 88, 24], [94, 14, 16], [50, 48, 14], [20, 42, 16], [72, 52, 18]];

export default function Doodles() {
  return (
    <div className="doodles" aria-hidden>
      {rockets.map(([x, y, w, s, d]) => (
        <span key={x} className="rocket" style={{ left: `${x}%`, top: `${y}%`, width: w, animationDuration: `${s}s`, animationDelay: `${d}s` }}><Rocket /></span>
      ))}
      {stars.map(([x, y, w], i) => (
        <span key={i} className="star" style={{ left: `${x}%`, top: `${y}%`, width: w, animationDuration: `${5 + (i % 5)}s`, animationDelay: `${-i}s` }}><Star /></span>
      ))}
    </div>
  );
}
