"use client";
import { useState } from "react";
import { contact, services } from "@/data/contact";

// Writes the visitor's brief into a WhatsApp message or an email. Nothing is stored or sent by the site itself.
export default function HireForm() {
  const [picked, setPicked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const toggle = (s: string) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const via = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    const needs = services.filter((s) => picked.includes(s)).join(", ");
    const text = [
      `Hi Olayinka, I'm ${get("name")}.`,
      needs && `I need: ${needs}`,
      `The project: ${get("project")}`,
      get("when") && `When: ${get("when")}`,
      get("budget") && `Budget: ${get("budget")}`,
    ].filter(Boolean).join("\n\n");
    if (via === "email") {
      const subject = `Project brief from ${get("name")}${needs ? `: ${needs}` : ""}`;
      window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
    } else {
      window.open(`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(contact.email); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  return (
    <div className="hire-grid">
      <form className="brief" onSubmit={send}>
        <fieldset>
          <legend>What do you need?</legend>
          <div className="chips">
            {services.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={picked.includes(s)} onClick={() => toggle(s)}>{s}</button>
            ))}
          </div>
        </fieldset>
        <label>Your name<input name="name" required pattern=".*\S.*" title="Enter your name" autoComplete="name" maxLength={80} /></label>
        <label>Tell me about the project<textarea name="project" required rows={4} maxLength={1200} placeholder="What is it, who is it for, what should it do?" /></label>
        <div className="pair">
          <label><span>When do you need it? <i>optional</i></span><input name="when" maxLength={80} placeholder="e.g. end of next month" /></label>
          <label><span>Budget <i>optional</i></span><input name="budget" maxLength={80} placeholder="A rough range is fine" /></label>
        </div>
        <div className="brief-send">
          <button type="submit" name="via" value="whatsapp" className="main">Send on WhatsApp</button>
          <button type="submit" name="via" value="email">Send by email</button>
        </div>
        <p className="brief-note">Your brief opens in WhatsApp or your email app, ready to send.</p>
      </form>

      <aside className="direct">
        {contact.available && <p className="stamp">Available for work</p>}
        <h2>Or reach me directly</h2>
        <dl>
          <dt>WhatsApp</dt>
          <dd><a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer">{contact.phone}</a></dd>
          <dt>Email</dt>
          <dd><a href={`mailto:${contact.email}`}>{contact.email}</a> <button type="button" onClick={copy} aria-live="polite">{copied ? "Copied" : "Copy"}</button></dd>
        </dl>
      </aside>
    </div>
  );
}
