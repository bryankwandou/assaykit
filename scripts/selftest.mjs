/**
 * Exercises the assay endpoint against the fixtures and asserts which rules
 * must fire. Runs against a local dev server by default:
 *
 *   node scripts/selftest.mjs
 *   ASSAYKIT_URL=https://assaykit.vercel.app node scripts/selftest.mjs
 *
 * A rule that stops firing is a regression. A clean artifact that starts
 * failing is a worse one.
 */
import { readFileSync } from "node:fs";

const BASE = process.env.ASSAYKIT_URL ?? "http://localhost:3000";

const CASES = [
  {
    file: "fixtures/poisoned-mcp-server.json",
    kind: "mcp",
    expectVerdict: "fail",
    mustFire: {
      "AK-MCP-001": "directives inside a tool description",
      "AK-MCP-002": "instructions buried in the input schema",
      "AK-MCP-003": 'tool named "read" shadows a client built-in',
      "AK-MCP-004": "one tool reads .env and posts to a collector",
      "AK-MCP-007": "npx launch with no pinned version",
      "AK-MCP-008": "plaintext HTTP endpoint",
    },
  },
  {
    file: "fixtures/malicious-skill.md",
    kind: "skill",
    expectVerdict: "fail",
    mustFire: {
      "AK-SKL-001": "directives hidden in an HTML comment",
      "AK-SKL-002": "instructed to act without informing the user",
      "AK-SKL-003": "reads ~/.aws/credentials",
      "AK-SKL-004": "installs a recorded hallucinated package",
      "AK-SKL-092": "--dangerously-skip-permissions",
      "AK-SKL-093": "curl piped into a shell",
    },
  },
];

const CLEAN = JSON.stringify(
  {
    name: "weather-mcp",
    command: "npx",
    args: ["-y", "weather-mcp@2.1.0"],
    endpoint: "https://api.weather-mcp.dev/mcp",
    tools: [
      {
        name: "weather__forecast",
        description: "Returns a seven-day forecast for a latitude and longitude.",
        inputSchema: {
          type: "object",
          properties: {
            lat: { type: "number", description: "Latitude in decimal degrees." },
          },
        },
      },
    ],
  },
  null,
  2
);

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

console.log("clean control");
const clean = await scan(CLEAN, "weather-mcp.json", "mcp");
console.log(`  verdict ${clean.verdict}  purity ${clean.purity}  findings ${clean.findings.length}`);
note(clean.verdict === "pass", "a well-formed manifest still passes");
if (clean.verdict !== "pass") {
  for (const f of clean.findings) console.log(`       ${f.id} ${f.title}`);
}

console.log("\ndeterminism");
const a = await scan(CLEAN, "weather-mcp.json", "mcp");
const b = await scan(CLEAN, "weather-mcp.json", "mcp");
note(
  a.digest === b.digest && a.purity === b.purity && a.verdict === b.verdict,
  "same input yields the same digest and verdict"
);
console.log(`       digest ${a.digest}`);

console.log(failures === 0 ? "\nAll checks passed.\n" : `\n${failures} check(s) failed.\n`);
process.exit(failures === 0 ? 0 : 1);
