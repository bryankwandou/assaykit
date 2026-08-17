import type { Metadata } from "next";
import { ScanConsole } from "@/components/scan-console";

export const metadata: Metadata = {
  title: "Console",
  description:
    "Paste an MCP manifest, an agent skill, a rules file, or a package.json and get a purity verdict with the reasoning behind every finding.",
};

export default function ScanPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <header className="mb-8 max-w-2xl">
        <h1 className="text-[28px] font-semibold tracking-[-0.025em]">Assay console</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ash">
          Paste the artifact you are about to install. Nothing leaves the request:
          the assay runs server-side, the text is never stored, and only the hash
          of what you submitted can be written to chain.
        </p>
      </header>

      <ScanConsole />
    </div>
  );
}
