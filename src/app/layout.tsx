import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-jb",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://assaykit.vercel.app"),
  title: {
    default: "AssayKit — test an agent artifact before you trust it",
    template: "%s · AssayKit",
  },
  description:
    "AssayKit inspects MCP servers, agent skills, and dependency manifests for tool poisoning, concealed directives, and hallucinated packages, then writes a verdict to Solana that anyone can check independently.",
  keywords: [
    "MCP security",
    "agent supply chain",
    "tool poisoning",
    "prompt injection",
    "slopsquatting",
    "Solana attestation",
  ],
  openGraph: {
    title: "AssayKit",
    description:
      "Test an agent artifact before you trust it. Verdicts written to Solana devnet, verifiable by anyone.",
    url: "https://assaykit.vercel.app",
    siteName: "AssayKit",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AssayKit",
    description: "Test an agent artifact before you trust it.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-assay focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-graphite"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
