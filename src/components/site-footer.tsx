import Link from "next/link";
import { Mark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-hairline">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 text-ash">
          <Mark size={22} embossed={false} />
          <p className="text-[13px]">
            Assay records live on Solana devnet. Nothing here holds value.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ash">
          <Link href="/method" className="transition-colors hover:text-bone">
            Method
          </Link>
          <Link href="/registry" className="transition-colors hover:text-bone">
            Registry
          </Link>
          <a
            href="https://github.com/bryankwandou/assaykit"
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-bone"
          >
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
