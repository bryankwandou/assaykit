/**
 * The same expectations as scripts/ruletest.mjs, driven over HTTP against a
 * running deployment:
 *
 *   node scripts/selftest.mjs
 *   ASSAYKIT_URL=https://assaykit.vercel.app node scripts/selftest.mjs
 *
 * This is the one that catches what a local test cannot — a route dropping a
 * field, a kind allowlist rewriting the artifact type, or a deployment still
 * serving last week's rulepack.
 */
import { readFileSync } from "node:fs";
import { CASES, CONTROLS } from "./expectations.mjs";
import { RULEPACK_VERSION } from "../dist/index.js";

const BASE = process.env.ASSAYKIT_URL ?? "http://localhost:3000";


async function scan(source, filename, kind) {
  const res = await fetch(`${BASE}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source, filename, kind }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${body.slice(0, 200)}`);
  }
  return res.json();
}

let failures = 0;
const note = (ok, text) => {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${text}`);
  if (!ok) failures++;
};

console.log(`Assaying against ${BASE}\n`);

for (const c of CASES) {
  const source = readFileSync(c.file, "utf8");
  const r = await scan(source, c.file, c.kind);

  console.log(c.file);
  console.log(
    `  verdict ${r.verdict}  purity ${r.purity}  findings ${r.findings.length}  ${r.elapsedMs}ms`
  );

  const fired = new Set(r.findings.map((f) => f.id));
  note(r.verdict === c.expectVerdict, `verdict is ${c.expectVerdict}`);
  for (const [id, what] of Object.entries(c.mustFire)) {
    note(fired.has(id), `${id} — ${what}`);
  }
  console.log("");
}

for (const c of CONTROLS) {
  const r = await scan(readFileSync(c.file, "utf8"), c.filename, c.kind);
  console.log(`${c.file} (control)`);
  console.log(
    `  kind ${r.kind}  verdict ${r.verdict}  purity ${r.purity}  findings ${r.findings.length}`
  );
  note(r.kind === c.expectKind, `routed to the ${c.expectKind} analyzer`);
  note(r.findings.length === 0, c.what);
  for (const f of r.findings) console.log(`       ${f.id} ${f.title}`);
  console.log("");
}

// The deployment must be serving the same rulepack the local engine compiles
// to. A stale build that still answers 200 is the failure mode this catches.
console.log("rulepack");
const probe = await scan(readFileSync(CASES[0].file, "utf8"), CASES[0].file, CASES[0].kind);
note(
  probe.rulepack === RULEPACK_VERSION,
  `local and deployment agree on ${RULEPACK_VERSION}`
);
if (probe.rulepack !== RULEPACK_VERSION) {
  console.log(`       local build   ${RULEPACK_VERSION}`);
  console.log(`       deployment    ${probe.rulepack}`);
  console.log(
    `       ${
      probe.rulepack > RULEPACK_VERSION
        ? "the local dist/ is behind — run npm run build:cli"
        : "the deployment is behind — redeploy"
    }`
  );
}

console.log("\ndeterminism");
const clean = readFileSync(CONTROLS[0].file, "utf8");
const a = await scan(clean, CONTROLS[0].filename, CONTROLS[0].kind);
const b = await scan(clean, CONTROLS[0].filename, CONTROLS[0].kind);
note(
  a.digest === b.digest && a.purity === b.purity && a.verdict === b.verdict,
  "same input yields the same digest and verdict"
);
console.log(`       digest ${a.digest}`);

console.log(failures === 0 ? "\nAll checks passed.\n" : `\n${failures} check(s) failed.\n`);
process.exit(failures === 0 ? 0 : 1);
