import Link from "next/link";
import StarburstToggle from "./StarburstToggle";

// Title and top menu shared by the verse pages.
export default function SiteHeader({ name, text }: { name: string; text?: string }) {
  const [first, last] = name.split("-");
  return (
    <header className="vhead">
      <div>
        <h1>{last ? <>{first}-<em>{last}</em></> : first}</h1>
        {text && <p>{text}</p>}
      </div>
      <nav aria-label="Main">
        <StarburstToggle />
        <Link href="/">Home</Link>
        <a href="/about">About me</a>
        <a href="/contact">Contact</a>
        <a href="/contact" className="hire">Hire now</a>
      </nav>
    </header>
  );
}
