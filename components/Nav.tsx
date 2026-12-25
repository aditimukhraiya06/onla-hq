"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";

const LINKS: [string, string][] = [
  ["/sales", "📈 Sales"],
  ["/money", "💰 Money"],
  ["/recipes", "🧾 Recipes"],
  ["/tasks", "✅ Tasks"],
  ["/sops", "📚 SOPs"],
  ["/qr", "📱 QR"],
];

export default function Nav() {
  const path = usePathname();
  if (path === "/login") return null;
  return (
    <header>
      <Link href="/" className="brand">☕ ONLA HQ</Link>
      <nav>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className={path.startsWith(href) ? "active" : ""}>{label}</Link>
        ))}
      </nav>
      <div className="right">
        <ThemeToggle />
        <form action="/auth/signout" method="post">
          <button className="link">Log out</button>
        </form>
      </div>
    </header>
  );
}
