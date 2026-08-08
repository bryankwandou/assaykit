import Link from "next/link";
import { Wordmark } from "./logo";

const NAV = [
  { href: "/scan", label: "Console" },
  { href: "/registry", label: "Registry" },
  { href: "/method", label: "Method" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-graphite/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="text-bone transition-opacity hover:opacity-80">
          <Wordmark />
        </Link>

        <nav className="flex items-center gap-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-[13px] text-ash transition-colors hover:bg-slate hover:text-bone"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="https://github.com/bryankwandou/assaykit"
            target="_blank"
            rel="noreferrer"
            className="ml-2 rounded-md border border-hairline px-3 py-1.5 text-[13px] text-ash transition-colors hover:border-ash/40 hover:text-bone"
          >
            Source
          </a>
        </nav>
      </div>
    </header>
  );
}
