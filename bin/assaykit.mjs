#!/usr/bin/env node
/**
 * AssayKit CLI.
 *
 *   npx assaykit <file...>            assay one or more artifacts
 *   npx assaykit --json <file>        machine-readable output
 *   npx assaykit --fail-on high <f>   exit non-zero at or above a severity
 *   npx assaykit --attest <file>      publish the verdict to devnet
 *
 * The rule engine runs locally. Artifacts are never uploaded, which matters
 * because the files this reads are exactly the ones holding your secrets.
 * Only --attest touches the network, and then only the digest leaves.
 */
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { assay } from "../dist/index.js";

const SEVERITIES = ["critical", "high", "medium", "low", "info"];

const COLOUR = process.stdout.isTTY && !process.env.NO_COLOR;
const ESC = "\u001b";
const c = (code, s) => (COLOUR ? `${ESC}[${code}m${s}${ESC}[0m` : s);
const dim = (s) => c("2", s);
const bold = (s) => c("1", s);
const red = (s) => c("31", s);
const amber = (s) => c("33", s);
const green = (s) => c("32", s);

const TONE = {
  critical: red,
  high: amber,
  medium: dim,
  low: dim,
  info: dim,
};

function usage(exitCode) {
  console.log(`
${bold("assaykit")} — test an agent artifact before you trust it

  assaykit <file...>              assay MCP manifests, skill files, package.json
  assaykit --json <file>          emit the full report as JSON
  assaykit --fail-on <severity>   exit 1 at or above this level (default: critical)
  assaykit --attest <file>        publish the verdict to Solana devnet
  assaykit --url <base>           attestation service (default: https://assaykit.vercel.app)

Severities: ${SEVERITIES.join(", ")}

The engine runs on this machine. Nothing is uploaded unless you pass --attest,
and then only the digest and the score leave.
`);
  process.exit(exitCode);
}

const argv = process.argv.slice(2);
if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) usage(0);

let asJson = false;
let attesting = false;
let failOn = "critical";
let base = process.env.ASSAYKIT_URL ?? "https://assaykit.vercel.app";
const files = [];

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--json") asJson = true;
  else if (a === "--attest") attesting = true;
  else if (a === "--fail-on") {
    failOn = argv[++i];
    if (!SEVERITIES.includes(failOn)) {
      console.error(`Unknown severity "${failOn}". Expected one of: ${SEVERITIES.join(", ")}`);
      process.exit(2);
    }
  } else if (a === "--url") base = argv[++i];
  else if (a.startsWith("-")) {
    console.error(`Unknown option "${a}".`);
    usage(2);
  } else files.push(a);
}

if (files.length === 0) {
  console.error("Give me at least one file to assay.");
  usage(2);
}

const threshold = SEVERITIES.indexOf(failOn);
let worst = SEVERITIES.length;
const reports = [];

for (const file of files) {
  let source;
  try {
    source = readFileSync(file, "utf8");
  } catch (err) {
    console.error(`${red("cannot read")} ${file}: ${err.message}`);
    process.exitCode = 2;
    continue;
  }

  const report = await assay({ source, filename: basename(file) });
  reports.push({ file, report });

  for (const f of report.findings) {
    worst = Math.min(worst, SEVERITIES.indexOf(f.severity));
  }

  if (asJson) continue;

  const verdictTone =
    report.verdict === "pass" ? green : report.verdict === "warn" ? amber : red;

  console.log(`\n${bold(file)}  ${dim(`${report.kind} · ${report.elapsedMs}ms`)}`);
  console.log(
    `  ${verdictTone(report.verdict.toUpperCase())}  purity ${bold(String(report.purity))}/100  ` +
      dim(`${report.findings.length} finding${report.findings.length === 1 ? "" : "s"}`)
  );

  for (const f of report.findings) {
    const tone = TONE[f.severity];
    console.log(
      `\n  ${tone("•")} ${tone(f.severity.padEnd(8))} ${dim(f.id)}  ${f.title}`
    );
    if (f.line) console.log(`    ${dim(`line ${f.line}`)}`);
    console.log(`    ${dim(f.impact)}`);
    console.log(`    ${dim("fix:")} ${f.remediation}`);
    if (f.evidence) console.log(`    ${dim("→")} ${dim(f.evidence.slice(0, 140))}`);
  }

  console.log(`\n  ${dim("sha256")} ${dim(report.digest)}`);

  if (attesting) {
    try {
      const res = await fetch(`${base}/api/attest`, {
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
      if (res.ok) {
        console.log(`  ${green("attested")} ${dim(data.signature)}`);
        console.log(`  ${dim(data.explorer)}`);
      } else {
        console.log(`  ${amber("attestation refused")} ${dim(data.error ?? res.status)}`);
      }
    } catch (err) {
      console.log(`  ${amber("attestation unreachable")} ${dim(err.message)}`);
    }
  }
}

if (asJson) {
  console.log(JSON.stringify(reports.length === 1 ? reports[0].report : reports, null, 2));
}

/**
 * Set the code and let the event loop drain rather than calling process.exit.
 * After --attest there is a live keepalive socket, and tearing the process down
 * underneath it trips a libuv assertion — which would put a crash on stderr of
 * every pipeline that used the flag.
 */
if (worst <= threshold) {
  if (!asJson) {
    console.log(
      `\n${red("failing")} — a ${SEVERITIES[worst]} finding is at or above the --fail-on threshold (${failOn}).\n`
    );
  }
  // Do not mask an unreadable file (2) with a finding (1). A pipeline that
  // reports "found something" when it actually failed to open the artifact is
  // reporting a pass it never performed.
  if (process.exitCode !== 2) process.exitCode = 1;
} else if (!asJson) {
  console.log(`\n${green("clear")} — nothing at or above ${failOn}.\n`);
}
