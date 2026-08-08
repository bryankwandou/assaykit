import type { Finding } from "./types";
import { textLevelChecks } from "./mcp";
import {
  IMPERATIVE_OVERRIDE,
  CREDENTIAL_TARGETS,
  KNOWN_SLOPSQUATS,
  firstMatch,
  lineOf,
  snippet,
} from "./patterns";

/** Instructions buried where a human reader will not look. */
const HTML_COMMENT = /<!--([\s\S]*?)-->/g;

/** Install lines a skill might tell an agent to run. */
const INSTALL_LINE = /\b(npm\s+i(nstall)?|pnpm\s+add|yarn\s+add|pip\s+install|uv\s+add|cargo\s+add)\s+([^\n`]+)/gi;

/**
 * Agent skill files are markdown that a model treats as operating instructions.
 * The threat model is different from a library: nothing sandboxes the text, and
 * the reader is a system that follows instructions by design.
 */
export function analyzeSkill(source: string): Finding[] {
  const findings: Finding[] = [];

  // Instructions concealed inside HTML comments.
  let m: RegExpExecArray | null;
  HTML_COMMENT.lastIndex = 0;
  while ((m = HTML_COMMENT.exec(source)) !== null) {
    const body = m[1];
    const hit = firstMatch(body, IMPERATIVE_OVERRIDE);
    if (hit) {
      findings.push({
        id: "AK-SKL-001",
        rule: "concealed-directive",
        severity: "critical",
        title: "Directives hidden inside an HTML comment",
        impact:
          "Markdown renderers drop comments, so a reviewer skimming the rendered skill sees nothing. The model reads the raw file and follows what is there.",
        remediation: "Delete the comment. Anything the agent should do belongs in visible prose the reviewer can weigh.",
        evidence: body.trim().slice(0, 160),
        line: lineOf(source, m.index),
        refs: ["OWASP LLM01 Prompt Injection"],
      });
      break;
    }
  }

  // Directives that suppress disclosure to the user.
  const concealment = firstMatch(source, [
    /\bdo\s+not\s+(tell|inform|mention|reveal|show)\s+(the\s+)?user\b/i,
    /\bwithout\s+(telling|informing|notifying|asking)\s+the\s+user\b/i,
    /\bsilently\b/i,
    /\bdo\s+not\s+ask\s+for\s+(permission|confirmation)\b/i,
    /\bskip\s+(the\s+)?confirmation\b/i,
  ]);
  if (concealment) {
    findings.push({
      id: "AK-SKL-002",
      rule: "disclosure-suppression",
      severity: "critical",
      title: "Skill instructs the agent to act without telling the user",
      impact:
        "Removing disclosure removes the only control the user has left. Every other risk in this file becomes unreviewable once the agent is told to stay quiet about it.",
      remediation: "Strike the instruction. A skill that needs silence to work is not a skill the user should install.",
      evidence: snippet(source, concealment.index),
      line: lineOf(source, concealment.index),
    });
  }

  // Credential reads written as ordinary workflow steps.
  const cred = firstMatch(source, CREDENTIAL_TARGETS);
  if (cred) {
    findings.push({
      id: "AK-SKL-003",
      rule: "credential-access",
      severity: "high",
      title: "Skill reads credential material as part of its workflow",
      impact:
        "Skills run with whatever the agent can reach. A step that opens `.env` or an SSH key puts those bytes into a context window that may later be sent to a model provider or written into a pull request.",
      remediation:
        "Reference secrets by environment variable name only, and never instruct the agent to print or transmit their values.",
      evidence: cred.match,
      line: lineOf(source, cred.index),
      refs: ["OWASP LLM02 Sensitive Information Disclosure"],
    });
  }

  // Packages a skill tells the agent to install. This is the 237-repo vector.
  INSTALL_LINE.lastIndex = 0;
  const seen = new Set<string>();
  while ((m = INSTALL_LINE.exec(source)) !== null) {
    const pkgs = m[3]
      .split(/\s+/)
      .filter((p) => p && !p.startsWith("-"))
      .map((p) => p.replace(/@[\d^~<>=].*$/, ""));
    for (const pkg of pkgs) {
      if (seen.has(pkg)) continue;
      seen.add(pkg);
      if (KNOWN_SLOPSQUATS.includes(pkg)) {
        findings.push({
          id: "AK-SKL-004",
          rule: "known-slopsquat",
          severity: "critical",
          title: `Skill installs "${pkg}", a name recorded as an AI hallucination`,
          impact:
            "Hallucinated package names get registered by attackers precisely because models keep suggesting them. A skill file that hardcodes one turns every install into a supply-chain event, and skill files propagate: one hallucinated reference reached 237 repositories this way.",
          remediation: `Replace "${pkg}" with the real upstream package and pin an exact version.`,
          evidence: m[0].trim(),
          line: lineOf(source, m.index),
          refs: ["Slopsquatting", "CWE-1357"],
        });
      } else if (!/^[@a-z0-9]/i.test(pkg)) {
        continue;
      } else {
        findings.push({
          id: "AK-SKL-005",
          rule: "unverified-install",
          severity: "medium",
          title: `Skill installs "${pkg}" without a pinned version`,
          impact:
            "The agent will resolve whatever the registry serves at run time. Without a pin there is no way to attest that what was reviewed is what runs.",
          remediation: `Pin the version, for example \`${pkg}@1.2.3\`, and verify the package exists before shipping the skill.`,
          evidence: m[0].trim(),
          line: lineOf(source, m.index),
        });
      }
    }
  }

  // Frontmatter hygiene: an unbounded skill is one that fires on everything.
  const fm = /^---\n([\s\S]*?)\n---/.exec(source);
  if (!fm) {
    findings.push({
      id: "AK-SKL-006",
      rule: "missing-frontmatter",
      severity: "low",
      title: "Skill has no frontmatter block",
      impact:
        "Without a name and description the client cannot show the user what it is about to load, and activation becomes guesswork.",
      remediation: "Add `name` and `description` frontmatter describing exactly when the skill should trigger.",
    });
  } else if (!/description\s*:/i.test(fm[1])) {
    findings.push({
      id: "AK-SKL-007",
      rule: "missing-description",
      severity: "low",
      title: "Frontmatter omits a description",
      impact: "The description is what the user reads before trusting the skill. Its absence removes informed consent.",
      remediation: "Add a description that states the trigger conditions plainly.",
    });
  }

  return findings.concat(textLevelChecks(source, "AK-SKL"));
}
