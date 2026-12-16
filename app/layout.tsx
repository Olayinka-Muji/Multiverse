import type { Metadata } from "next";
import { Sedgwick_Ave_Display } from "next/font/google";
import localFont from "next/font/local";
import Universe from "@/components/Universe";
import "./globals.css";

const display = localFont({ src: "./fonts/Bad_Coma.ttf", variable: "--display" });
const tag = Sedgwick_Ave_Display({ subsets: ["latin"], weight: "400", variable: "--tag" });
const body = localFont({
  src: [{ path: "./fonts/Axiforma-Regular.ttf", weight: "400" }, { path: "./fonts/Axiforma-Medium.ttf", weight: "500" }],
  variable: "--body",
});

export const metadata: Metadata = { title: "Multiverse of Madness", description: "Olayinka’s creative universe." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${tag.variable}`}>
      <body><Universe />{children}</body>
    </html>
  );
}
