import type { Metadata } from "next";
import Link from "next/link";
import HireForm from "@/components/HireForm";
import SiteHeader from "@/components/SiteHeader";
import { proof } from "@/data/contact";
import { thumb } from "@/data/posters";

export const metadata: Metadata = { title: "Hire Olayinka · Multiverse of Madness", description: "Send Olayinka a brief for branding, posters, motion, video, scripts or creative direction." };

export default function Contact() {
  return (
    <main className="verse hire-page">
      <SiteHeader name="Hire Olayinka" text="Design, motion, words and direction. Tell me what you’re making." />
      <HireForm />
      <section className="proof">
        <h2>Some of the work</h2>
        <div>
          {proof.map((p) => (
            <Link key={p.src} href={p.href}><img src={thumb(p.src)} alt="" loading="lazy" /><span>{p.title}</span></Link>
          ))}
        </div>
      </section>
      <Link href="/" className="back">Back to the universe</Link>
    </main>
  );
}
