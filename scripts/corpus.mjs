/**
 * Measures precision against real artifacts rather than fixtures we wrote.
 *
 *   node scripts/corpus.mjs <directory> [--all]
 *
 * Fixtures prove a rule can fire. They say nothing about how often it fires on
 * work that was never malicious, and that second number is the one that decides
 * whether a team keeps the check switched on or deletes it after a sprint.
 *
 * Treat every file found as benign. That assumption is doing real work here:
 * these are ordinary repositories, so a critical or high finding is presumed to
 * be our error until someone inspects it and says otherwise. Medium and low are
 * counted separately because they are advisory — a floating version range is a
 * genuine observation, not a false alarm, and it does not fail a build at the
 * threshold we recommend.
 *
 * Nothing about the files is written out beyond a path and a rule id. The point
 * is a rate, not a report on anyone's code.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, basename, relative } from "node:path";
import { assay } from "../dist/index.js";

const TARGETS = new Set(["package.json", "claude.md", "agents.md", ".cursorrules", ".windsurfrules"]);
const SKIP = new Set(["node_modules", ".next", ".git", "dist", "out", "build", ".vercel", "target"]);

const root = process.argv[2];
const showAll = process.argv.includes("--all");
if (!root) {
  console.error("usage: node scripts/corpus.mjs <directory> [--all]");
  process.exit(2);
}

function* walk(dir, depth = 0) {
  if (depth > 6) return;
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return; // unreadable directory is not a measurement problem
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    let s;
    try {
      s = statSync(full);
    } catch {
      continue;
    }
    if (s.isDirectory()) {
      if (!SKIP.has(entry.toLowerCase())) yield* walk(full, depth + 1);
    } else if (TARGETS.has(entry.toLowerCase()) || entry.toLowerCase().endsWith(".mdc")) {
      yield full;
    }
  }
}

const bySeverity = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
const byRule = new Map();
const byKind = new Map();
const blocking = [];
let scanned = 0;
let clean = 0;
let bytes = 0;
const started = Date.now();

for (const file of walk(root)) {
  let source;
  try {
    source = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  if (source.length > 400_000) continue;

  const report = await assay({ source, filename: basename(file) });
  scanned++;
  bytes += source.length;
  byKind.set(report.kind, (byKind.get(report.kind) ?? 0) + 1);

  if (report.findings.length === 0) {
    clean++;
    continue;
  }

  let blocks = false;
  for (const f of report.findings) {
    bySeverity[f.severity]++;
    const key = `${f.id} ${f.rule}`;
    byRule.set(key, (byRule.get(key) ?? 0) + 1);
    if (f.severity === "critical" || f.severity === "high") blocks = true;
  }
  if (blocks) {
    blocking.push({
      file: relative(root, file),
      ids: report.findings
        .filter((f) => f.severity === "critical" || f.severity === "high")
        .map((f) => f.id),
    });
  }
}

const pct = (n) => ((n / scanned) * 100).toFixed(1);

console.log(`\ncorpus: ${root}`);
console.log(`scanned ${scanned} artifacts, ${(bytes / 1024).toFixed(0)} KiB, ${Date.now() - started}ms\n`);

console.log("routing");
for (const [kind, n] of [...byKind].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(n).padStart(4)}  ${kind}`);
}

console.log("\nfindings by severity");
for (const [sev, n] of Object.entries(bySeverity)) {
  console.log(`  ${String(n).padStart(4)}  ${sev}`);
}

console.log("\nrules that fired");
for (const [rule, n] of [...byRule].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(n).padStart(4)}  ${rule}`);
}

console.log("\nprecision, treating every file as benign");
console.log(`  ${String(clean).padStart(4)}  raised nothing at all           ${pct(clean)}%`);
console.log(`  ${String(blocking.length).padStart(4)}  would block at --fail-on high   ${pct(blocking.length)}%`);
console.log(
  `  ${String(bySeverity.critical).padStart(4)}  would block at --fail-on critical`
);

if (blocking.length) {
  console.log("\nevery blocking artifact, so each one can be judged by hand");
  const show = showAll ? blocking : blocking.slice(0, 25);
  for (const b of show) {
    console.log(`  ${b.ids.join(" ")}  ${b.file}`);
  }
  if (!showAll && blocking.length > show.length) {
    console.log(`  … ${blocking.length - show.length} more, pass --all to list them`);
  }
}

console.log("");
