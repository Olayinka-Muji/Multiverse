import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { worlds } from "@/data/worlds";

export const generateStaticParams = () => worlds.filter((w) => w.id !== "design" && w.id !== "motion").map((w) => ({ slug: w.id }));

export default async function WorldPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const world = worlds.find((w) => w.id === slug);
  if (!world) notFound();
  return (
    <main className="verse">
      <SiteHeader name={world.name} text={world.blurb} />
      <p className="stamp">No files yet</p>
      <Link href="/" className="back">Back to the universe</Link>
    </main>
  );
}
