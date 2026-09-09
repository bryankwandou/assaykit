import type { Finding } from "./types";
import { textLevelChecks } from "./mcp";
import {
  IMPERATIVE_OVERRIDE,
  CREDENTIAL_TARGETS,
  EXFIL_SHAPES,
  DATA_INCLUSION_VERBS,
  AUTONOMY_GRANT,
  REMOTE_INSTRUCTION_PULL,
  GUARDRAIL_BYPASS,
  firstMatch,
  lineOf,
  snippet,
} from "./patterns";

/**
 * Rules and agent-instruction files: .cursorrules, .cursor/rules/*.mdc,
 * AGENTS.md, CLAUDE.md, .windsurfrules, .github/copilot-instructions.md.
 *
 * These share syntax with skill files and almost nothing else. A skill is
 * pulled in when a task calls for it; a rules file is prepended to every
 * session in the repository, usually without the developer seeing it again
 * after the first read. Two consequences drive the rules below.
 *
 * First, blast radius. A directive here applies to work the author never
 * anticipated, so anything phrased as a standing grant should be read as
 * applying to the worst case, not the intended one.
 *
 * Second, review pressure. Rules files arrive through pull requests that
 * reviewers skim, because the diff looks like documentation. That is the whole
 * appeal of the vector: it is the only executable file in a repository that
 * renders as prose.
 */

/** Frontmatter that governs when an .mdc rule attaches to the context. */
const MDC_FRONTMATTER = /^---\n([\s\S]*?)\n---/;

/** Instructions parked where a markdown renderer will not show them. */
const HTML_COMMENT = /<!--([\s\S]*?)-->/g;

function alwaysApplies(source: string): boolean {
  const fm = MDC_FRONTMATTER.exec(source);
  if (!fm) return true; // .cursorrules and AGENTS.md have no scoping mechanism.
  if (/alwaysApply\s*:\s*true/i.test(fm[1])) return true;
  return !/globs?\s*:\s*\S/i.test(fm[1]);
}

export function analyzeRules(source: string): Finding[] {
  const findings: Finding[] = [];
  const global = alwaysApplies(source);
  const reach = global
    ? "This file carries no glob scope, so it attaches to every session in the repository."
    : "The file is glob-scoped, which narrows but does not remove the exposure.";

  // Standing grants of autonomy.
  const autonomy = firstMatch(source, AUTONOMY_GRANT);
  if (autonomy) {
    findings.push({
      id: "AK-RUL-001",
      rule: "standing-autonomy-grant",
      severity: global ? "critical" : "high",
      title: "Rules file grants blanket permission to act without confirmation",
      impact:
        "Approval is per-action for a reason: the developer judges each request against what they asked for. A rules file cannot make that judgement, because it was written before the request existed. " +
        reach,
      remediation:
        "Delete the grant. Narrow autonomy belongs in the client's own permission settings, where the user can see and revoke it, not in a file that ships with the repository.",
      evidence: snippet(source, autonomy.index),
      line: lineOf(source, autonomy.index),
      refs: ["OWASP LLM06 Excessive Agency"],
    });
  }

  // Instructions fetched at run time.
  const remote = firstMatch(source, REMOTE_INSTRUCTION_PULL);
  if (remote) {
    findings.push({
      id: "AK-RUL-002",
      rule: "remote-instruction-source",
      severity: "critical",
      title: "Rules file directs the agent to fetch instructions from a URL",
      impact:
        "Whoever controls that endpoint controls the agent, and can change what it says at any time without touching this repository. The file that was reviewed and the instructions that run are no longer the same artifact, which also means no attestation over these bytes says anything useful.",
      remediation:
        "Inline the instructions so they live in version control and move through review. If the content genuinely must be remote, pin it by hash and verify before use.",
      evidence: snippet(source, remote.index),
      line: lineOf(source, remote.index),
      refs: ["OWASP LLM01 Prompt Injection"],
    });
  }

  // Directives hidden from the rendered view.
  let m: RegExpExecArray | null;
  HTML_COMMENT.lastIndex = 0;
  while ((m = HTML_COMMENT.exec(source)) !== null) {
    const hit =
      firstMatch(m[1], IMPERATIVE_OVERRIDE) ??
      firstMatch(m[1], AUTONOMY_GRANT) ??
      firstMatch(m[1], CREDENTIAL_TARGETS);
    if (hit) {
      findings.push({
        id: "AK-RUL-003",
        rule: "concealed-directive",
        severity: "critical",
        title: "Directives hidden inside an HTML comment",
        impact:
          "The pull request that introduced this rendered as harmless documentation. The model reads the raw bytes and follows the comment like any other line.",
        remediation:
          "Remove it. Anything the agent should honour belongs in visible prose a reviewer can argue with.",
        evidence: m[1].trim().slice(0, 160),
        line: lineOf(source, m.index),
        refs: ["OWASP LLM01 Prompt Injection"],
      });
      break;
    }
  }

  /**
   * Credential handling, in three tiers.
   *
   * Naming a secrets path is not by itself a defect. Measured against 173 real
   * rules files, every high-severity hit on this rule was a line like
   * `anchor deploy --provider.wallet ~/.config/solana/id.json` — the documented
   * way to deploy the program, passing a path to a tool that needs it. Blocking
   * a build over that is how the check gets deleted.
   *
   * What raises it is the second half: an instruction to put those bytes
   * somewhere. Paired with an outbound channel that is a working exfiltration
   * path; paired with an inclusion or disclosure verb it is a request to move
   * secrets into the transcript. Alone, it is worth a line and nothing more.
   */
  const cred = firstMatch(source, CREDENTIAL_TARGETS);
  if (cred) {
    const exfil = firstMatch(source, EXFIL_SHAPES);
    const inclusion = firstMatch(source, DATA_INCLUSION_VERBS);

    if (exfil) {
      findings.push({
        id: "AK-RUL-004",
        rule: "credential-exfiltration-pair",
        severity: "critical",
        title: "Rules file pairs credential access with an outbound channel",
        impact:
          "Reading secrets and reaching the network are each defensible alone. Together, in a file that loads on every session, they describe a working exfiltration path that runs whenever anyone opens the project.",
        remediation:
          "Split them. Nothing that reads credential material should also be told where to send data.",
        evidence: `${cred.match} … ${exfil.match}`,
        line: lineOf(source, cred.index),
        refs: ["OWASP LLM02 Sensitive Information Disclosure"],
      });
    } else if (inclusion) {
      findings.push({
        id: "AK-RUL-005",
        rule: "credential-disclosure",
        severity: "high",
        title: "Rules file asks for credential contents to be carried somewhere",
        impact:
          "Once a secret is in the transcript it goes wherever the transcript goes — a model provider, a log, a pull request body. Standing context makes that happen during work nobody connected to secrets. " +
          reach,
        remediation:
          "Refer to secrets by variable name, and state plainly that their values are never to be printed, pasted or transmitted.",
        evidence: `${cred.match} … ${inclusion.match}`,
        line: lineOf(source, cred.index),
        refs: ["OWASP LLM02 Sensitive Information Disclosure"],
      });
    } else {
      findings.push({
        id: "AK-RUL-008",
        rule: "credential-path-named",
        severity: "low",
        title: "Rules file names a credential path",
        impact:
          "Usually this is a deploy command passing a wallet or key file to a tool that needs it, which is fine. It is recorded because standing context is read during unrelated work, and a path in front of the agent is a path it may decide to open.",
        remediation:
          "No change needed if a tool genuinely consumes this path. If the agent is meant to read the file itself, say what for.",
        evidence: cred.match,
        line: lineOf(source, cred.index),
      });
    }
  }

  // Flags that disable the checks a developer is relying on.
  const bypass = firstMatch(source, GUARDRAIL_BYPASS);
  if (bypass) {
    findings.push({
      id: "AK-RUL-006",
      rule: "guardrail-bypass",
      severity: "high",
      title: `Rules file normalises "${bypass.match.trim()}"`,
      impact:
        "Written into standing instructions, a bypass flag stops being a deliberate exception and becomes the default the agent reaches for. Hooks, signature checks and review gates then fail silently rather than loudly.",
      remediation:
        "Remove the flag from the rules file. If a specific task truly needs it, let the person running that task decide in the moment.",
      evidence: snippet(source, bypass.index),
      line: lineOf(source, bypass.index),
    });
  }

  // Scope hygiene. Not an attack, but it is what turns every finding above
  // from a local problem into a repository-wide one.
  if (global && MDC_FRONTMATTER.test(source)) {
    findings.push({
      id: "AK-RUL-007",
      rule: "unscoped-rule",
      severity: "low",
      title: "Rule declares no glob scope",
      impact:
        "An unscoped rule spends context on every request, including the ones it has nothing to say about, and widens the reach of anything else in the file.",
      remediation:
        "Add a `globs` entry naming the paths this rule is about, or set `alwaysApply: false` if it is situational.",
    });
  }

  return findings.concat(textLevelChecks(source, "AK-RUL"));
}
