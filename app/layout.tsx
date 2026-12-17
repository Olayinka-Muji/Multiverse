import type { Metadata } from "next";
import { Sedgwick_Ave_Display } from "next/font/google";
import localFont from "next/font/local";
import Starfield from "@/components/Starfield";
import StarburstToggle from "@/components/StarburstToggle";
import Intro from "@/components/Intro";
import Universe from "@/components/Universe";
import "./globals.css";

const display = localFont({ src: "./fonts/Bad_Coma.woff2", variable: "--display" });
const tag = Sedgwick_Ave_Display({ subsets: ["latin"], weight: "400", variable: "--tag" });
const body = localFont({
  src: [{ path: "./fonts/Axiforma-Regular.woff2", weight: "400" }, { path: "./fonts/Axiforma-Medium.woff2", weight: "500" }],
  variable: "--body",
});

export const metadata: Metadata = { title: "Multiverse of Madness", description: "Olayinka’s creative universe." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${tag.variable}`}>
      <head>
        {/* remember Starburst mode before the first paint, so the page never flashes light */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('starburst')==='1')document.documentElement.classList.add('starburst')}catch(e){}try{if(location.pathname==='/'&&!sessionStorage.getItem('intro-seen'))document.documentElement.classList.add('intro-on')}catch(e){}" }} />
      </head>
      <body><Starfield /><Universe />{children}<StarburstToggle /><Intro /></body>
    </html>
  );
}
