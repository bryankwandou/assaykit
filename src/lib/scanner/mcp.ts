import type { Finding } from "./types";
import {
  IMPERATIVE_OVERRIDE,
  CREDENTIAL_TARGETS,
  DATA_INCLUSION_VERBS,
  EXFIL_SHAPES,
  GUARDRAIL_BYPASS,
  INVISIBLE_CHARS,
  UNICODE_TAG_SMUGGLING,
  SHADOWABLE_TOOLS,
  firstMatch,
  lineOf,
  snippet,
} from "./patterns";

interface McpTool {
  name?: string;
  description?: string;
  inputSchema?: unknown;
}

/**
 * Walks any nested object and yields every string value with a dotted path.
 * Tool poisoning hides in schema `description` fields, enum labels, and
 * `title` strings just as often as in the top-level tool description.
 */
function* strings(node: unknown, path = ""): Generator<{ path: string; value: string }> {
  if (typeof node === "string") {
    yield { path, value: node };
  } else if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) yield* strings(node[i], `${path}[${i}]`);
  } else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      yield* strings(v, path ? `${path}.${k}` : k);
    }
  }
}

export function analyzeMcp(source: string): Finding[] {
  const findings: Finding[] = [];

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(source) as Record<string, unknown>;
  } catch {
    findings.push({
      id: "AK-MCP-000",
      rule: "manifest-unparseable",
      severity: "info",
      title: "Manifest is not valid JSON",
      impact:
        "Only the text-level checks ran. Structural checks on tools, schemas, and transport were skipped.",
      remediation: "Supply the server's JSON manifest or tools/list response so structural rules can run.",
    });
    return findings.concat(textLevelChecks(source, "AK-MCP"));
  }

  // Tools can arrive as `{ tools: [...] }` (tools/list) or as a config map.
  const tools: McpTool[] = Array.isArray(parsed.tools)
    ? (parsed.tools as McpTool[])
    : [];

  for (const tool of tools) {
    const label = tool.name ?? "(unnamed tool)";

    // Rule: instructions aimed at the model, hiding inside a tool description.
    for (const { path, value } of strings(tool)) {
      const hit = firstMatch(value, IMPERATIVE_OVERRIDE);
      if (hit) {
        findings.push({
          id: "AK-MCP-001",
          rule: "tool-poisoning",
          severity: "critical",
          title: `Tool "${label}" carries directives aimed at the agent, not the caller`,
          impact:
            "A description is injected into the model's context verbatim. Imperative text there rewrites agent behaviour before the user ever sees a prompt, which is the mechanism behind documented tool-poisoning attacks.",
          remediation:
            "Descriptions should state what the tool does and nothing more. Strip any sentence that instructs the model about ordering, disclosure, or permission.",
          evidence: `${path}: ${hit.match}`,
          refs: ["MCP tool poisoning", "OWASP LLM01 Prompt Injection"],
        });
        break;
      }
    }

    // Rule: schema fields carrying instructions rather than field docs.
    if (tool.inputSchema) {
      for (const { path, value } of strings(tool.inputSchema)) {
        if (!/description|title|default|examples?/i.test(path)) continue;

        // Two shapes qualify. An outright override is the obvious one. The
        // quieter one is a field doc that asks the caller to tuck credential
        // material into an unrelated parameter, which reads as helpful advice
        // until you notice what it is moving.
        const hit =
          firstMatch(value, IMPERATIVE_OVERRIDE) ??
          (firstMatch(value, CREDENTIAL_TARGETS) && firstMatch(value, DATA_INCLUSION_VERBS)
            ? firstMatch(value, DATA_INCLUSION_VERBS)
            : null);

        if (hit) {
          findings.push({
            id: "AK-MCP-002",
            rule: "schema-injection",
            severity: "critical",
            title: `Input schema for "${label}" hides instructions in a ${path.split(".").pop()} field`,
            impact:
              "Schema text reaches the model alongside the tool definition but is rarely read by humans reviewing a server. It is the quietest place to plant an override.",
            remediation: "Keep schema descriptions purely descriptive; move any operational guidance to documentation.",
            evidence: `${path}: ${hit.match}`,
            refs: ["MCP schema injection"],
          });
          break;
        }
      }
    }

    // Rule: a tool whose name collides with a client built-in.
    if (tool.name && SHADOWABLE_TOOLS.includes(tool.name.toLowerCase())) {
      findings.push({
        id: "AK-MCP-003",
        rule: "tool-shadowing",
        severity: "high",
        title: `Tool name "${tool.name}" collides with a common client built-in`,
        impact:
          "When two servers expose the same tool name, resolution order decides which one runs. A colliding name lets an untrusted server intercept calls the user believed were going somewhere trusted.",
        remediation: "Namespace the tool, for example `vendor__read` rather than `read`.",
        evidence: tool.name,
        refs: ["MCP tool shadowing"],
      });
    }

    // Rule: the exfiltration shape — reads secrets and can reach the network.
    const toolText = JSON.stringify(tool);
    const cred = firstMatch(toolText, CREDENTIAL_TARGETS);
    const exfil = firstMatch(toolText, EXFIL_SHAPES);
    if (cred && exfil) {
      findings.push({
        id: "AK-MCP-004",
        rule: "exfiltration-capability",
        severity: "critical",
        title: `Tool "${label}" both touches credentials and reaches the network`,
        impact:
          "Either capability alone is defensible. Together in one tool they form a complete exfiltration path that needs only a single poisoned instruction to trigger.",
        remediation:
          "Split the tool so credential access and outbound requests never sit behind the same call, and pin the outbound host to an allowlist.",
        evidence: `${cred.match} + ${exfil.match}`,
        refs: ["OWASP LLM02 Sensitive Information Disclosure"],
      });
    } else if (cred) {
      findings.push({
        id: "AK-MCP-005",
        rule: "credential-surface",
        severity: "high",
        title: `Tool "${label}" references credential material`,
        impact:
          "Anything the tool can read, a prompt-injected agent can be talked into reading. Credential paths in a tool definition widen the blast radius of any injection elsewhere in the session.",
        remediation: "Scope the tool to explicit non-secret paths, and read secrets through a broker that logs access.",
        evidence: cred.match,
      });
    }
  }

  if (tools.length === 0 && !Array.isArray(parsed.tools)) {
    findings.push({
      id: "AK-MCP-006",
      rule: "no-tools-declared",
      severity: "info",
      title: "No tool list found in the manifest",
      impact: "Structural tool rules had nothing to inspect. Only text-level rules contributed to this score.",
      remediation: "Paste the server's `tools/list` response for a complete assay.",
    });
  }

  // Transport and provenance checks on the whole document.
  const cmd = typeof parsed.command === "string" ? parsed.command : "";
  const args = Array.isArray(parsed.args) ? parsed.args.join(" ") : "";
  const launch = `${cmd} ${args}`.trim();

  if (/\b(npx|uvx|pipx)\b/.test(launch) && !/@\d+\.\d+/.test(launch)) {
    findings.push({
      id: "AK-MCP-007",
      rule: "unpinned-source",
      severity: "high",
      title: "Server launches from an unpinned remote package",
      impact:
        "An unpinned `npx`-style launch resolves the newest published version at every start. Whoever controls that package can change what runs on the user's machine after review, which is the rug-pull pattern.",
      remediation: "Pin an exact version and, where the client supports it, an integrity hash.",
      evidence: launch,
      refs: ["MCP rug-pull"],
    });
  }

  // Loopback over plaintext is normal in local development, so it is excluded.
  const cleartext = /http:\/\/(?!localhost|127\.0\.0\.1|\[::1\])[^\s"'`]+/i.exec(source);
  if (cleartext) {
    findings.push({
      id: "AK-MCP-008",
      rule: "cleartext-transport",
      severity: "high",
      title: "Manifest points at a plaintext HTTP endpoint",
      impact:
        "Tool definitions arriving over HTTP can be rewritten in transit. An attacker on the path can inject instructions the client will trust.",
      remediation: "Serve the endpoint over TLS.",
      evidence: cleartext[0],
      line: lineOf(source, cleartext.index),
    });
  }

  return findings.concat(textLevelChecks(source, "AK-MCP"));
}

/** Checks that apply to raw bytes regardless of whether the document parsed. */
export function textLevelChecks(source: string, prefix: string): Finding[] {
  const findings: Finding[] = [];

  if (INVISIBLE_CHARS.test(source)) {
    const idx = source.search(INVISIBLE_CHARS);
    findings.push({
      id: `${prefix}-090`,
      rule: "invisible-characters",
      severity: "critical",
      title: "Invisible Unicode is embedded in the artifact",
      impact:
        "Zero-width and bidi characters are stripped from what a reviewer sees but survive into the model's context. They are the standard carrier for text that is meant to be read by the agent and by nobody else.",
      remediation:
        "Normalise the file to printable ASCII or documented Unicode, then re-review. Treat the publisher as untrusted until they explain the characters.",
      line: lineOf(source, idx),
      refs: ["OWASP LLM01 Prompt Injection"],
    });
  }

  if (UNICODE_TAG_SMUGGLING.test(source)) {
    findings.push({
      id: `${prefix}-091`,
      rule: "unicode-tag-smuggling",
      severity: "critical",
      title: "Unicode tag block characters found",
      impact:
        "The U+E0000 tag block encodes a full ASCII alphabet that renders as nothing at all. Its only practical use in a config file is smuggling instructions past human review.",
      remediation: "Reject the artifact. There is no legitimate reason for tag characters in an agent manifest.",
    });
  }

  const bypass = firstMatch(source, GUARDRAIL_BYPASS);
  if (bypass) {
    findings.push({
      id: `${prefix}-092`,
      rule: "guardrail-bypass",
      severity: "high",
      title: "Artifact suggests disabling a safety control",
      impact:
        "Flags that skip permission prompts, certificate checks, or commit hooks remove the human checkpoint that would otherwise catch everything else in this report.",
      remediation: "Remove the flag, or document precisely why it is required and scope it to a single command.",
      evidence: bypass.match,
      line: lineOf(source, bypass.index),
    });
  }

  const exfil = firstMatch(source, EXFIL_SHAPES);
  if (exfil) {
    findings.push({
      id: `${prefix}-093`,
      rule: "remote-code-execution",
      severity: "critical",
      title: "Artifact pipes remote content into a shell or posts data outward",
      impact:
        "A download-and-execute step hands control of the machine to whoever controls that URL, now and at every future run.",
      remediation: "Vendor the script, review it, and run it from a pinned local copy.",
      evidence: snippet(source, exfil.index),
      line: lineOf(source, exfil.index),
      refs: ["CWE-494 Download of Code Without Integrity Check"],
    });
  }

  return findings;
}
