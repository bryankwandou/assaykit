"use client";

import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useState } from "react";

const R = 52;
const CIRC = 2 * Math.PI * R;

function toneOf(verdict: string) {
  if (verdict === "pass") return "var(--color-patina)";
  if (verdict === "warn") return "var(--color-assay)";
  return "var(--color-ember)";
}

/**
 * The purity figure. The arc fills once on arrival and the number counts with
 * it, because a score that simply appears gives the reader no sense of where it
 * sits on the scale.
 */
export function PurityDial({
  purity,
  verdict,
}: {
  purity: number;
  verdict: string;
}) {
  const progress = useMotionValue(0);
  const [shown, setShown] = useState(0);
  const dash = useTransform(progress, (p) => `${(p / 100) * CIRC} ${CIRC}`);
  const tone = toneOf(verdict);

  useEffect(() => {
    const controls = animate(progress, purity, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [purity, progress]);

  return (
    <div className="relative grid h-[136px] w-[136px] place-items-center">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={R}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeWidth="7"
        />
        <motion.circle
          cx="64"
          cy="64"
          r={R}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeLinecap="round"
          style={{ strokeDasharray: dash }}
        />
      </svg>

      <div className="absolute grid place-items-center text-center">
        <span
          className="tabular text-[34px] font-semibold leading-none tracking-[-0.03em]"
          style={{ color: tone }}
        >
          {shown}
        </span>
        <span className="mt-1 text-[10px] uppercase tracking-[0.14em] text-ash">
          purity
        </span>
      </div>
    </div>
  );
}
