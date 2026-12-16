import Link from "next/link";

export default function About() {
  return (
    <main className="world">
      <Link href="/">Back to the multiverse</Link>
      <h2>Olayinka</h2>
      <p>The sun of this multiverse: one creative mind shining on graphic design, videography, video editing, creative direction and scriptwriting.</p>
      <h3>What we know about him</h3>
      <img src="/case/2.jpg" alt="Case file page: what we know about him" />
      <h3>Case solved</h3>
      <img src="/case/9.jpg" alt="Case file page: Olayinka, steals like an artist" />
    </main>
  );
}
