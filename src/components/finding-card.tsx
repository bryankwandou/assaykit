"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import type { Finding, Severity } from "@/lib/scanner/types";

const TONE: Record<Severity, { dot: string; label: string; text: string }> = {
  critical: { dot: "bg-ember", label: "Critical", text: "text-ember" },
  high: { dot: "bg-assay", label: "High", text: "text-assay" },
  medium: { dot: "bg-ash", label: "Medium", text: "text-ash" },
  low: { dot: "bg-ash/60", label: "Low", text: "text-ash" },
  info: { dot: "bg-ash/40", label: "Note", text: "text-ash" },
};

export function FindingCard({ finding, index }: { finding: Finding; index: number }) {
  const [open, setOpen] = useState(finding.severity === "critical");
  const tone = TONE[finding.severity];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.045, 0.4), duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden rounded-lg border border-hairline bg-slate"
    >
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-2"
      >
        <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${tone.dot}`} />

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className={`text-[10px] font-medium uppercase tracking-[0.12em] ${tone.text}`}>
              {tone.label}
            </span>
            <code className="font-mono text-[10px] text-ash/70">{finding.id}</code>
          </span>
          <span className="mt-1 block text-[14px] leading-snug text-bone">
            {finding.title}
          </span>
        </span>

        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          className="mt-1 shrink-0 text-ash"
          aria-hidden
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </motion.span>
      </button>

      <motion.div
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden"
      >
        <div className="space-y-3.5 border-t border-hairline px-4 py-4 pl-[36px]">
          <Section label="What it means">{finding.impact}</Section>
          <Section label="What to do">{finding.remediation}</Section>

          {finding.evidence && (
            <div>
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.12em] text-ash">
                Matched {finding.line ? `at line ${finding.line}` : "text"}
              </p>
              <pre className="overflow-x-auto rounded-md border border-hairline bg-graphite px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-bone/85">
                {finding.evidence}
              </pre>
            </div>
          )}

          {finding.refs && finding.refs.length > 0 && (
            <p className="flex flex-wrap gap-1.5 pt-0.5">
              {finding.refs.map((r) => (
                <span
                  key={r}
                  className="rounded border border-hairline px-1.5 py-0.5 font-mono text-[10px] text-ash"
                >
                  {r}
                </span>
              ))}
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[10px] uppercase tracking-[0.12em] text-ash">{label}</p>
      <p className="text-[13.5px] leading-relaxed text-bone/80">{children}</p>
    </div>
  );
}
