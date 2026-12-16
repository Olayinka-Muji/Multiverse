import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

export default function About() {
  return (
    <main className="verse about">
      <SiteHeader name="Olayinka" />
      <p className="still">He&apos;s still working on <em>himself.</em></p>
      <Link href="/" className="back">Back to the universe</Link>
    </main>
  );
}
