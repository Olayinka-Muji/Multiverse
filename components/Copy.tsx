"use client";
import { useState } from "react";

export default function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch {}
  };
  return <button type="button" className="copy" onClick={copy} aria-live="polite">{done ? "Copied" : label}</button>;
}
