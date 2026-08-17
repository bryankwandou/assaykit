/**
 * Runs the compiled rule engine directly. No server, no network, so this is
 * what CI gates on.
 *
 *   npm run build:cli && node scripts/ruletest.mjs
 *
 * The determinism block is the important one. An attestation claims that these
 * bytes, under this rulepack, produced this verdict. If the engine is not
 * deterministic then every record ever written is unfalsifiable, which is worse
 * than having no records at all.
 */
import { readFileSync } from "node:fs";
import { assay, RULEPACK_VERSION } from "../dist/index.js";
import { CASES, CONTROLS } from "./expectations.mjs";

let failures = 0;
const note = (ok, text) => {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${text}`);
  if (!ok) failures++;
};

console.log(`rulepack ${RULEPACK_VERSION}\n`);

for (const c of CASES) {
  const source = readFileSync(c.file, "utf8");
  const r = await assay({ source, filename: c.file, kind: c.kind });

  console.log(c.file);
  console.log(`  verdict ${r.verdict}  purity ${r.purity}  findings ${r.findings.length}`);

  const fired = new Set(r.findings.map((f) => f.id));
  note(r.verdict === c.expectVerdict, `verdict is ${c.expectVerdict}`);
  for (const [id, what] of Object.entries(c.mustFire)) {
    note(fired.has(id), `${id} — ${what}`);
  }
  console.log("");
}

for (const c of CONTROLS) {
  const source = readFileSync(c.file, "utf8");
  const r = await assay({ source, filename: c.filename, kind: c.kind });

  console.log(`${c.file} (control)`);
  console.log(`  kind ${r.kind}  verdict ${r.verdict}  purity ${r.purity}  findings ${r.findings.length}`);
  note(r.kind === c.expectKind, `routed to the ${c.expectKind} analyzer`);
  note(r.findings.length === 0, c.what);
  for (const f of r.findings) console.log(`       ${f.id} ${f.title}`);
  console.log("");
}

// Determinism, across every fixture rather than one convenient case.
console.log("determinism");
for (const c of [...CASES, ...CONTROLS]) {
  const source = readFileSync(c.file, "utf8");
  const a = await assay({ source, filename: c.file, kind: c.kind });
  const b = await assay({ source, filename: c.file, kind: c.kind });
  note(
    a.digest === b.digest &&
      a.purity === b.purity &&
      a.verdict === b.verdict &&
      a.findings.length === b.findings.length,
    `${c.file} — same bytes, same digest and verdict`
  );
}

// Whitespace must move the digest. If it did not, an attestation would cover a
// family of files rather than the one that was actually reviewed.
const base = readFileSync(CASES[0].file, "utf8");
const nudged = await assay({ source: base + "\n", filename: CASES[0].file, kind: CASES[0].kind });
const exact = await assay({ source: base, filename: CASES[0].file, kind: CASES[0].kind });
note(nudged.digest !== exact.digest, "a trailing newline produces a different digest");

console.log(failures === 0 ? "\nAll checks passed.\n" : `\n${failures} check(s) failed.\n`);
process.exit(failures === 0 ? 0 : 1);
