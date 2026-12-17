import { notFound } from "next/navigation";
import Landing from "@/components/land/Landing";
import { worlds } from "@/data/worlds";
import { galleryFor, worksFor } from "@/data/works";

export const generateStaticParams = () => worlds.map((w) => ({ slug: w.id }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const world = worlds.find((w) => w.id === slug);
  return { title: world ? `${world.name} · Multiverse of Madness` : "Multiverse of Madness" };
}

export default async function LandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const world = worlds.find((w) => w.id === slug);
  if (!world) notFound();
  return <Landing world={world} works={worksFor(slug)} gallery={galleryFor(slug)} />;
}
