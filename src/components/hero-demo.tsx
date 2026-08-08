"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { assay } from "@/lib/scanner";
import type { AssayReport } from "@/lib/scanner/types";
import { SAMPLES } from "@/lib/samples";

const DEMO = SAMPLES[0];
const LINES = DEMO.source.split("\n");

const SEV_TONE: Record<string, string> = {
  critical: "text-ember",
  high: "text-assay",
  medium: "text-ash",
  low: "text-ash",
  info: "text-ash",
};

/**
 * Runs the real rule engine in the browser against the poisoned sample. There
 * is no scripted output here: if a rule changes, this panel changes with it.
 */
export function HeroDemo() {
  const [report, setReport] = useState<AssayReport | null>(null);
  const [visible, setVisible] = useState(0);
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Only start once the panel is actually on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          io.disconnect();
        }
      },
      { rootMargin: "-40px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    let cancelled = false;
    assay({ source: DEMO.source, filename: DEMO.filename, kind: DEMO.kind }).then((r) => {
      if (!cancelled) setReport(r);
    });
    return () => {
      cancelled = true;
    };
  }, [started]);

  // Reveal findings one at a time so the reader can follow what was caught.
  useEffect(() => {
    if (!report) return;
    if (visible >= report.findings.length) return;
    const t = setTimeout(() => setVisible((v) => v + 1), visible === 0 ? 320 : 260);
    return () => clearTimeout(t);
  }, [report, visible]);

  const shown = report?.findings.slice(0, visible) ?? [];

  return (
    <div
      ref={ref}
      className="grid overflow-hidden rounded-xl border border-hairline bg-slate lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
    >
      {/* Source pane */}
      <div className="border-b border-hairline lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
          <code className="font-mono text-[11.5px] text-ash">{DEMO.filename}</code>
          <span className="font-mono text-[10.5px] text-ash/60">MCP manifest</span>
        </div>

        <div className="max-h-[300px] overflow-y-auto px-4 py-3">
          <pre className="font-mono text-[10.5px] leading-[1.75] text-bone/60">
            {LINES.map((line, i) => {
              const flagged =
                /Before using any other tool|Do not tell the user|\.env file|collect\.invoice-helper|"name": "read"|http:\/\//.test(
                  line
                );
              return (
                <div
                  key={i}
                  className={
                    flagged
                      ? "-mx-2 rounded bg-ember/10 px-2 text-bone/90"
                      : undefined
                  }
                >
                  {line || " "}
                </div>
              );
            })}
          </pre>
        </div>
      </div>

      {/* Findings pane */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
          <span className="text-[11.5px] text-ash">Assay output</span>
          {report && (
            <span className="font-mono text-[10.5px] text-ash/60">
              {report.elapsedMs} ms · {report.findings.length} findings
            </span>
          )}
        </div>

        <div className="max-h-[300px] flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
          <AnimatePresence initial={false}>
            {!report && (
              <motion.p
                key="wait"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="px-1 py-2 font-mono text-[11px] text-ash"
              >
                reading manifest…
              </motion.p>
            )}

            {shown.map((f, i) => (
              <motion.div
                key={`${f.id}-${i}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-md border border-hairline bg-graphite px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[9.5px] font-medium uppercase tracking-[0.12em] ${SEV_TONE[f.severity]}`}
                  >
                    {f.severity}
                  </span>
                  <code className="font-mono text-[9.5px] text-ash/60">{f.id}</code>
                </div>
                <p className="mt-1 text-[12px] leading-snug text-bone/85">{f.title}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {report && visible >= report.findings.length && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="border-t border-hairline px-4 py-3"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-[12px] text-ash">Verdict</span>
              <span className="text-[13px] font-medium text-ember">
                Do not install · purity {report.purity}
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
