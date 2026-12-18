import Link from "next/link";
import { notFound } from "next/navigation";
import PosterGallery from "@/components/PosterGallery";
import SiteHeader from "@/components/SiteHeader";
import { brands, categories } from "@/data/posters";

const names: Record<string, string> = { posters: "The Posters", "brand-identity": "The Brand Identity" };
export const generateStaticParams = () => Object.keys(names).map((collection) => ({ collection }));

export default async function Collection({ params }: { params: Promise<{ collection: string }> }) {
  const { collection } = await params;
  if (!names[collection]) notFound();
  return (
    <main className="verse">
      <SiteHeader name="Design-verse" text={names[collection]} />
      {collection === "posters" ? (
        <PosterGallery categories={categories} />
      ) : brands.length ? (
        <PosterGallery categories={brands} unit="page" label="Brands" />
      ) : (
        <p className="stamp">No files yet</p>
      )}
      <Link href="/worlds/design" className="back">Back to Design-verse</Link>
    </main>
  );
}
