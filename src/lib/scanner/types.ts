export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type ArtifactKind = "mcp" | "skill" | "rules" | "manifest" | "unknown";

/** A single thing the assay found wrong with an artifact. */
export interface Finding {
  /** Stable rule id, e.g. AK-MCP-001. Used for suppression and for on-chain digests. */
  id: string;
  rule: string;
  severity: Severity;
  /** What was found, in plain language. */
  title: string;
  /** Why it matters to whoever installs this artifact. */
  impact: string;
  /** What to do about it. */
  remediation: string;
  /** The exact snippet that tripped the rule, trimmed. */
  evidence?: string;
  /** 1-indexed line in the submitted source, when derivable. */
  line?: number;
  /** External standard this maps to. */
  refs?: string[];
}

export interface AssayInput {
  /** Raw file contents the user pasted or uploaded. */
  source: string;
  /** Filename hint, used for artifact detection. */
  filename?: string;
  /** Force a kind instead of auto-detecting. */
  kind?: ArtifactKind;
}

export interface AssayReport {
  kind: ArtifactKind;
  filename: string;
  /** sha256 of the exact bytes assayed. The attestation binds to this. */
  digest: string;
  /** 0-100. Higher is safer. */
  purity: number;
  verdict: "pass" | "warn" | "fail";
  findings: Finding[];
  counts: Record<Severity, number>;
  /** Milliseconds the assay took. */
  elapsedMs: number;
  scannedAt: string;
  /** Rule pack version, so an attestation is reproducible. */
  rulepack: string;
}

export const RULEPACK_VERSION = "2026.08.3";

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 40,
  high: 20,
  medium: 8,
  low: 3,
  info: 0,
};
