import type { Metadata } from "next";
import Link from "next/link";
import Copy from "@/components/Copy";
import SiteHeader from "@/components/SiteHeader";
import { contact } from "@/data/contact";

export const metadata: Metadata = { title: "Contact · Multiverse of Madness", description: "Reach Olayinka on WhatsApp or by email." };

// Direct lines only. Project briefs live on /hire.
export default function Contact() {
  return (
    <main className="verse contact-page">
      <SiteHeader name="Say hello" text="A question, an idea or just a hello. Pick whichever is easier for you." />
      <ul className="lines">
        <li>
          <h2>WhatsApp</h2>
          <a className="big" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer">{contact.phone}</a>
          <Copy text={contact.phone} label="Copy number" />
        </li>
        <li>
          <h2>Email</h2>
          <a className="big" href={`mailto:${contact.email}`}>{contact.email}</a>
          <Copy text={contact.email} label="Copy email" />
        </li>
      </ul>
      <p className="to-hire">Have a project in mind? <Link href="/hire">Send a brief</Link></p>
      <Link href="/" className="back">Back to the universe</Link>
    </main>
  );
}
