import type { AssayInput, AssayReport, ArtifactKind, Finding, Severity } from "./types";
import { RULEPACK_VERSION, SEVERITY_WEIGHT } from "./types";
import { analyzeMcp } from "./mcp";
import { analyzeSkill } from "./skill";
import { analyzeRules } from "./rules";
import { analyzeManifest } from "./deps";

export * from "./types";

/** sha256 over the exact bytes assayed. The attestation binds to this value. */
export async function digestOf(source: string): Promise<string> {
  const bytes = new TextEncoder().encode(source);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Filenames that clients load as standing instructions. Matching by name is
 * the only reliable signal: the contents are indistinguishable from ordinary
 * markdown, and it is the client's loading behaviour, not the syntax, that
 * makes the file dangerous.
 */
const RULES_FILENAMES = [
  ".cursorrules",
  ".windsurfrules",
  ".clinerules",
  ".aiderrules",
  "agents.md",
  "claude.md",
  "gemini.md",
  "copilot-instructions.md",
];

export function detectKind(source: string, filename?: string): ArtifactKind {
  const f = (filename ?? "").toLowerCase();
  if (f.endsWith("package.json")) return "manifest";
  if (f.endsWith(".mdc") || RULES_FILENAMES.some((n) => f.endsWith(n))) return "rules";
  if (f.endsWith(".md") || f.includes("skill")) return "skill";
  if (f.includes("mcp") || f.endsWith(".json")) return "mcp";

  const trimmed = source.trimStart();
  if (trimmed.startsWith("---") || /^#\s/m.test(trimmed)) return "skill";
  if (trimmed.startsWith("{")) {
    if (/"(dependencies|devDependencies)"\s*:/.test(source)) return "manifest";
    if (/"(tools|mcpServers|inputSchema)"\s*:/.test(source)) return "mcp";
    return "mcp";
  }
  return "unknown";
}

/**
 * Purity starts at 100 and each finding subtracts its severity weight, with
 * diminishing return per rule so that twenty instances of one problem cannot
 * outweigh five distinct problems. The floor is 0.
 */
function purityOf(findings: Finding[]): number {
  const byRule = new Map<string, number>();
  let penalty = 0;
  for (const f of findings) {
    const seen = byRule.get(f.rule) ?? 0;
    byRule.set(f.rule, seen + 1);
    penalty += SEVERITY_WEIGHT[f.severity] / (seen + 1);
  }
  return Math.max(0, Math.round(100 - penalty));
}

function verdictOf(findings: Finding[], purity: number): "pass" | "warn" | "fail" {
  if (findings.some((f) => f.severity === "critical")) return "fail";
  if (purity < 70 || findings.some((f) => f.severity === "high")) return "warn";
  return "pass";
}

function countBySeverity(findings: Finding[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const f of findings) counts[f.severity]++;
  return counts;
}

const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];

export async function assay(input: AssayInput): Promise<AssayReport> {
  const started = Date.now();
  const source = input.source;
  const kind = input.kind ?? detectKind(source, input.filename);

  let findings: Finding[];
  switch (kind) {
    case "mcp":
      findings = analyzeMcp(source);
      break;
    case "skill":
      findings = analyzeSkill(source);
      break;
    case "rules":
      findings = analyzeRules(source);
      break;
    case "manifest":
      findings = analyzeManifest(source);
      break;
    default:
      findings = analyzeSkill(source);
  }

  // Deduplicate identical rule hits on the same line, then sort by severity.
  const seen = new Set<string>();
  findings = findings.filter((f) => {
    const key = `${f.id}:${f.line ?? ""}:${f.evidence ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  findings.sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
  );

  const purity = purityOf(findings);

  return {
    kind,
    filename: input.filename ?? "pasted-artifact",
    digest: await digestOf(source),
    purity,
    verdict: verdictOf(findings, purity),
    findings,
    counts: countBySeverity(findings),
    elapsedMs: Date.now() - started,
    scannedAt: new Date().toISOString(),
    rulepack: RULEPACK_VERSION,
  };
}
