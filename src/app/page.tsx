import Link from "next/link";
import { Mark } from "@/components/logo";
import { HeroDemo } from "@/components/hero-demo";
import { Reveal } from "@/components/reveal";

const EVIDENCE = [
  {
    figure: "30%",
    claim: "of deployed MCP servers carry at least one exploitable flaw",
    note: "From a survey of more than 1,800 live servers.",
  },
  {
    figure: "43%",
    claim: "of hallucinated package names recur on every run of the same prompt",
    note: "Which is all an attacker needs to register them first.",
  },
  {
    figure: "237",
    claim: "repositories picked up one invented package through skill files",
    note: "The reference spread faster than anyone reviewed it.",
  },
];

const RULES = [
  {
    title: "Directives wearing a description",
    body: "A tool description is pasted into the model's context word for word. When it says which tool to call first, or asks the agent to keep quiet, it has stopped describing and started instructing.",
  },
  {
    title: "Text a reviewer cannot see",
    body: "Zero-width characters, bidi overrides, HTML comments, and the Unicode tag block all vanish from rendered markdown while remaining perfectly legible to the model reading the file.",
  },
  {
    title: "Names that were never real",
    body: "Models invent package names consistently enough that squatters register them in advance. We match against recorded hallucinations and flag anything sitting one or two characters from a popular package.",
  },
  {
    title: "The exfiltration pair",
    body: "Credential access is defensible. Outbound network access is defensible. One tool holding both is a finished pipeline that needs a single injected sentence to fire.",
  },
  {
    title: "Sources that can change after review",
    body: "An unpinned launch command resolves fresh code at every start. Whatever you approved on Monday is not necessarily what runs on Friday.",
  },
  {
    title: "Steps that remove the human",
    body: "Flags that skip permission prompts, disable certificate checks, or bypass commit hooks delete the checkpoint that would have caught everything else in the report.",
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-hairline">
        <div className="assay-grid pointer-events-none absolute inset-0" aria-hidden />

        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-20 sm:pt-28">
          <Reveal>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-hairline bg-slate/60 px-3 py-1 text-[11.5px] text-ash">
              <span className="h-1.5 w-1.5 rounded-full bg-assay" />
              Attestations run on Solana devnet
            </p>
          </Reveal>

          <Reveal delay={0.06}>
            <h1 className="max-w-3xl text-[38px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[54px]">
              Test the artifact
              <br />
              before you trust it.
            </h1>
          </Reveal>

          <Reveal delay={0.12}>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ash">
              Your agent installs MCP servers, skill files, and packages it was
              told about by a model. None of them pass through review. AssayKit
              reads one, tells you what it would do to you, and writes the verdict
              somewhere you do not have to take our word for it.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/scan"
                className="strike-on-hover rounded-lg bg-assay px-5 py-2.5 text-[14px] font-medium text-graphite"
              >
                Open the console
              </Link>
              <Link
                href="/method"
                className="rounded-lg border border-hairline px-5 py-2.5 text-[14px] text-bone/85 transition-colors hover:border-ash/40 hover:text-bone"
              >
                How the rules work
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.26}>
            <div className="mt-14">
              <HeroDemo />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Evidence */}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <Reveal>
            <h2 className="max-w-lg text-[24px] font-semibold leading-tight tracking-[-0.025em]">
              The review step quietly disappeared
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ash">
              Packages have registries, advisories, and years of tooling behind
              them. Agent artifacts have none of that, and they arrive faster.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-hairline bg-hairline sm:grid-cols-3">
            {EVIDENCE.map((e, i) => (
              <Reveal key={e.figure} delay={i * 0.08}>
                <div className="h-full bg-graphite p-6">
                  <p className="tabular text-[36px] font-semibold leading-none tracking-[-0.03em] text-assay">
                    {e.figure}
                  </p>
                  <p className="mt-3 text-[14px] leading-snug text-bone/90">{e.claim}</p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ash">{e.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Rules */}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <Reveal>
            <h2 className="max-w-lg text-[24px] font-semibold leading-tight tracking-[-0.025em]">
              What the assay looks for
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ash">
              Every rule traces to a mechanism someone has already used. None of
              them are keyword lists.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RULES.map((r, i) => (
              <Reveal key={r.title} delay={(i % 3) * 0.07}>
                <article className="h-full rounded-xl border border-hairline bg-slate p-5 transition-colors hover:border-ash/25">
                  <h3 className="text-[15px] font-medium leading-snug">{r.title}</h3>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-ash">{r.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Attestation */}
      <section className="border-b border-hairline">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <div>
              <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.025em]">
                A verdict nobody has to take on faith
              </h2>
              <div className="mt-4 space-y-3.5 text-[15px] leading-relaxed text-ash">
                <p>
                  A scanner that keeps its results to itself asks you to trust the
                  scanner. That is the same problem one layer up.
                </p>
                <p>
                  So the assay writes a small record to Solana: the hash of the
                  exact bytes tested, the score, the verdict, and the rule pack
                  version that produced it. Reading it back takes one RPC call and
                  no knowledge of this codebase.
                </p>
                <p>
                  Hash the artifact yourself, look up the record, and check whether
                  the thing in your hand is the thing that was tested. If the
                  publisher swapped it afterwards, the hashes stop matching.
                </p>
              </div>
              <Link
                href="/registry"
                className="mt-6 inline-flex items-center gap-1.5 text-[14px] text-assay transition-opacity hover:opacity-80"
              >
                Read the registry
                <span aria-hidden>&rarr;</span>
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-xl border border-hairline bg-slate p-5">
              <p className="mb-3 text-[10px] uppercase tracking-[0.12em] text-ash">
                What lands on chain
              </p>
              <pre className="overflow-x-auto rounded-lg border border-hairline bg-graphite px-3.5 py-3 font-mono text-[11px] leading-relaxed text-bone/80">
{`assaykit:v1
|9f2c4e...a71b   sha256 of the artifact
|34             purity out of 100
|fail           verdict
|mcp            artifact kind
|2026.08.1      rule pack`}
              </pre>
              <p className="mt-3 text-[12.5px] leading-relaxed text-ash">
                One memo instruction. No custom program to trust, no indexer in the
                middle, and no way for us to alter a record after the fact.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Close */}
      <section>
        <div className="mx-auto max-w-6xl px-5 py-20 text-center">
          <Reveal>
            <div className="mx-auto mb-6 w-fit text-bone/80">
              <Mark size={40} />
            </div>
            <h2 className="mx-auto max-w-lg text-[26px] font-semibold leading-tight tracking-[-0.03em]">
              Run one artifact through it
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ash">
              The samples in the console are real attack shapes. Watching one get
              taken apart takes about fifteen seconds.
            </p>
            <Link
              href="/scan"
              className="strike-on-hover mt-7 inline-block rounded-lg bg-assay px-5 py-2.5 text-[14px] font-medium text-graphite"
            >
              Open the console
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
