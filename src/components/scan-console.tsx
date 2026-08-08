"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SAMPLES } from "@/lib/samples";
import type { AssayReport } from "@/lib/scanner/types";
import { PurityDial } from "./purity-dial";
import { FindingCard } from "./finding-card";

type AttestState =
  | { status: "idle" }
  | { status: "publishing" }
  | { status: "done"; signature: string; explorer: string; slot: number }
  | { status: "error"; message: string; authority: string | null };

const VERDICT_COPY: Record<string, { title: string; tone: string; body: string }> = {
  pass: {
    title: "Fit to install",
    tone: "text-patina",
    body: "Nothing in this artifact matched a rule that would change agent behaviour or move data off the machine.",
  },
  warn: {
    title: "Install with conditions",
    tone: "text-assay",
    body: "No outright poisoning, but there is enough here that someone should read the findings before this ships.",
  },
  fail: {
    title: "Do not install",
    tone: "text-ember",
    body: "At least one finding describes a mechanism that takes control away from the user. Treat the publisher as untrusted until they explain it.",
  },
};

export function ScanConsole() {
  const [source, setSource] = useState("");
  const [filename, setFilename] = useState("");
  const [report, setReport] = useState<AssayReport | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attest, setAttest] = useState<AttestState>({ status: "idle" });

  async function runAssay() {
    if (!source.trim()) return;
    setRunning(true);
    setError(null);
    setReport(null);
    setAttest({ status: "idle" });

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, filename: filename || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The assay did not complete.");
      setReport(data as AssayReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The assay did not complete.");
    } finally {
      setRunning(false);
    }
  }

  async function publish() {
    if (!report) return;
    setAttest({ status: "publishing" });
    try {
      const res = await fetch("/api/attest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          digest: report.digest,
          purity: report.purity,
          verdict: report.verdict,
          kind: report.kind,
          rulepack: report.rulepack,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAttest({
          status: "error",
          message: data.error ?? "Attestation failed.",
          authority: data.authority ?? null,
        });
        return;
      }
      setAttest({
        status: "done",
        signature: data.signature,
        explorer: data.explorer,
        slot: data.slot,
      });
    } catch (err) {
      setAttest({
        status: "error",
        message: err instanceof Error ? err.message : "Attestation failed.",
        authority: null,
      });
    }
  }

  function loadSample(id: string) {
    const s = SAMPLES.find((x) => x.id === id);
    if (!s) return;
    setSource(s.source);
    setFilename(s.filename);
    setReport(null);
    setError(null);
    setAttest({ status: "idle" });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Input side */}
      <section>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SAMPLES.map((s) => (
            <button
              key={s.id}
              onClick={() => loadSample(s.id)}
              title={s.blurb}
              className="rounded-md border border-hairline px-2.5 py-1.5 text-[12px] text-ash transition-colors hover:border-assay/40 hover:text-bone"
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-hairline bg-slate">
          <div className="flex items-center gap-2 border-b border-hairline px-3 py-2">
            <input
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="filename.json"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent text-[12px] text-bone placeholder:text-ash/50 focus:outline-none"
            />
            <span className="shrink-0 font-mono text-[11px] text-ash/60">
              {new Blob([source]).size.toLocaleString()} B
            </span>
          </div>

          <textarea
            value={source}
            onChange={(e) => setSource(e.target.value)}
            spellCheck={false}
            placeholder="Paste an MCP manifest, a SKILL.md, or a package.json here."
            className="h-[420px] w-full resize-none bg-transparent px-4 py-3.5 text-[12.5px] leading-relaxed text-bone/90 placeholder:text-ash/45 focus:outline-none"
          />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={runAssay}
            disabled={running || !source.trim()}
            className="strike-on-hover rounded-lg bg-assay px-4 py-2.5 text-[13.5px] font-medium text-graphite transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            {running ? "Running assay" : "Run assay"}
          </button>

          {source && (
            <button
              onClick={() => {
                setSource("");
                setFilename("");
                setReport(null);
                setError(null);
              }}
              className="text-[13px] text-ash transition-colors hover:text-bone"
            >
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Result side */}
      <section className="min-w-0">
        <AnimatePresence mode="wait">
          {error && (
            <motion.p
              key="err"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-lg border border-ember/30 bg-ember/5 px-4 py-3 text-[13px] text-ember"
            >
              {error}
            </motion.p>
          )}

          {!report && !error && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid h-[420px] place-items-center rounded-xl border border-dashed border-hairline px-6 text-center"
            >
              <div className="max-w-xs">
                <p className="text-[14px] text-bone/70">No assay yet</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ash">
                  Load one of the samples above to see what the console reports on
                  an artifact that has been tampered with.
                </p>
              </div>
            </motion.div>
          )}

          {report && (
            <motion.div
              key={report.digest}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              <div className="rounded-xl border border-hairline bg-slate p-5">
                <div className="flex items-start gap-5">
                  <PurityDial purity={report.purity} verdict={report.verdict} />

                  <div className="min-w-0 flex-1 pt-1">
                    <p className={`text-[17px] font-semibold ${VERDICT_COPY[report.verdict].tone}`}>
                      {VERDICT_COPY[report.verdict].title}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ash">
                      {VERDICT_COPY[report.verdict].body}
                    </p>

                    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
                      <Row k="Artifact" v={report.kind} />
                      <Row k="Findings" v={String(report.findings.length)} />
                      <Row k="Rulepack" v={report.rulepack} />
                      <Row k="Elapsed" v={`${report.elapsedMs} ms`} />
                    </dl>
                  </div>
                </div>

                <div className="mt-4 border-t border-hairline pt-3">
                  <p className="mb-1 text-[10px] uppercase tracking-[0.12em] text-ash">
                    sha256 of what was assayed
                  </p>
                  <code className="block break-all font-mono text-[11px] text-bone/70">
                    {report.digest}
                  </code>
                </div>

                <AttestBlock state={attest} onPublish={publish} />
              </div>

              {report.findings.length > 0 && (
                <div className="space-y-2">
                  {report.findings.map((f, i) => (
                    <FindingCard key={`${f.id}-${i}`} finding={f} index={i} />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt className="text-ash">{k}</dt>
      <dd className="text-right font-mono text-bone/80">{v}</dd>
    </>
  );
}

function AttestBlock({
  state,
  onPublish,
}: {
  state: AttestState;
  onPublish: () => void;
}) {
  if (state.status === "done") {
    return (
      <div className="mt-4 rounded-lg border border-patina/25 bg-patina/5 px-3.5 py-3">
        <p className="text-[12.5px] text-patina">
          Attested on devnet at slot {state.slot.toLocaleString()}
        </p>
        <a
          href={state.explorer}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 block break-all font-mono text-[11px] text-ash underline-offset-2 hover:text-bone hover:underline"
        >
          {state.signature}
        </a>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mt-4 rounded-lg border border-hairline px-3.5 py-3">
        <p className="text-[12.5px] text-ash">{state.message}</p>
        {state.authority && (
          <code className="mt-1.5 block break-all font-mono text-[11px] text-ash/70">
            {state.authority}
          </code>
        )}
        <button
          onClick={onPublish}
          className="mt-2 text-[12.5px] text-assay transition-opacity hover:opacity-80"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onPublish}
      disabled={state.status === "publishing"}
      className="mt-4 w-full rounded-lg border border-hairline py-2.5 text-[13px] text-bone/85 transition-colors hover:border-assay/40 hover:text-bone disabled:opacity-50"
    >
      {state.status === "publishing"
        ? "Writing to devnet"
        : "Publish this verdict to Solana"}
    </button>
  );
}
