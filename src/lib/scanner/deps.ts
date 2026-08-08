import type { Finding } from "./types";
import { textLevelChecks } from "./mcp";
import { POPULAR_PACKAGES, KNOWN_SLOPSQUATS, editDistance } from "./patterns";

/** Lifecycle hooks that execute on `npm install` before any code is reviewed. */
const DANGEROUS_SCRIPTS = ["preinstall", "install", "postinstall", "prepare"];

interface Manifest {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

export function analyzeManifest(source: string): Finding[] {
  const findings: Finding[] = [];

  let pkg: Manifest;
  try {
    pkg = JSON.parse(source) as Manifest;
  } catch {
    findings.push({
      id: "AK-DEP-000",
      rule: "manifest-unparseable",
      severity: "info",
      title: "package.json did not parse",
      impact: "Dependency rules were skipped; only text-level checks ran.",
      remediation: "Paste a valid package.json.",
    });
    return findings.concat(textLevelChecks(source, "AK-DEP"));
  }

  const deps: Record<string, string> = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
  };

  for (const [name, range] of Object.entries(deps)) {
    // Known hallucination that an attacker has already registered.
    if (KNOWN_SLOPSQUATS.includes(name)) {
      findings.push({
        id: "AK-DEP-001",
        rule: "known-slopsquat",
        severity: "critical",
        title: `"${name}" matches a package name recorded as an AI hallucination`,
        impact:
          "Models invent this name consistently enough that it was registered by someone other than the upstream author. Installing it runs code nobody on the project chose.",
        remediation: `Remove "${name}". Confirm the real package name from upstream documentation, not from a model.`,
        evidence: `"${name}": "${range}"`,
        refs: ["Slopsquatting"],
      });
      continue;
    }

    // Near-miss on a popular package: classic squat distance.
    for (const popular of POPULAR_PACKAGES) {
      if (name === popular) break;
      const d = editDistance(name, popular, 2);
      if (d >= 1 && d <= 2 && Math.min(name.length, popular.length) >= 5) {
        findings.push({
          id: "AK-DEP-002",
          rule: "name-confusion",
          severity: "high",
          title: `"${name}" is ${d} character${d > 1 ? "s" : ""} away from "${popular}"`,
          impact:
            "Registries only block names that collide with existing ones by their own similarity rules, and those rules miss most of this space. A near-miss name is the cheapest way to get installed by mistake.",
          remediation: `Confirm whether "${popular}" was intended. If "${name}" is genuinely wanted, note why in the manifest.`,
          evidence: `"${name}": "${range}"`,
          refs: ["Typosquatting", "Slopsquatting"],
        });
        break;
      }
    }

    // Floating ranges defeat attestation.
    if (/^[\^~]|^\*$|^latest$|^>/.test(range)) {
      findings.push({
        id: "AK-DEP-003",
        rule: "floating-range",
        severity: "medium",
        title: `"${name}" is pinned loosely as "${range}"`,
        impact:
          "A floating range means the bytes installed tomorrow differ from the bytes reviewed today. Any attestation covering this manifest stops meaning anything at the next install.",
        remediation: `Pin an exact version and commit a lockfile so the artifact is reproducible.`,
        evidence: `"${name}": "${range}"`,
      });
    }

    // Direct git or URL dependencies bypass registry controls entirely.
    if (/^(git\+|https?:\/\/|github:|file:)/.test(range)) {
      findings.push({
        id: "AK-DEP-004",
        rule: "out-of-registry-source",
        severity: "high",
        title: `"${name}" is installed from outside the registry`,
        impact:
          "Registry protections, deprecation notices, and advisory feeds do not cover a direct git or URL install. A moved branch changes the code silently.",
        remediation: "Depend on a published version, or pin the git reference to an immutable commit SHA.",
        evidence: `"${name}": "${range}"`,
      });
    }
  }

  // Install-time script execution.
  for (const hook of DANGEROUS_SCRIPTS) {
    const body = pkg.scripts?.[hook];
    if (!body) continue;
    findings.push({
      id: "AK-DEP-005",
      rule: "install-time-execution",
      severity: hook === "postinstall" || hook === "preinstall" ? "high" : "medium",
      title: `A "${hook}" script runs automatically on install`,
      impact:
        "Lifecycle scripts execute with the developer's full privileges before anyone opens the code. This is the payload delivery step in most registry compromises.",
      remediation:
        "Move the work into an explicit command the developer runs knowingly, or install with lifecycle scripts disabled.",
      evidence: `"${hook}": "${body}"`,
      refs: ["CWE-829 Inclusion of Functionality from Untrusted Control Sphere"],
    });
  }

  if (Object.keys(deps).length === 0) {
    findings.push({
      id: "AK-DEP-006",
      rule: "no-dependencies",
      severity: "info",
      title: "No dependencies declared",
      impact: "Nothing to assay on the supply-chain axis.",
      remediation: "None required.",
    });
  }

  return findings.concat(textLevelChecks(source, "AK-DEP"));
}
