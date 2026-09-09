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

  const floating: string[] = [];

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

    /**
     * Two different things used to share one rule, and measuring against 243
     * real manifests showed why that was wrong: caret ranges alone produced
     * 3,497 findings, roughly fourteen per file. A check that fires on every
     * dependency of every manifest is not reporting, it is shouting, and it
     * buries the six findings that actually needed reading.
     *
     * An unbounded range is still worth naming individually — it is rare and
     * it resolves to whatever the registry serves. Caret and tilde are npm's
     * default on essentially every manifest ever published, so they are worth
     * one line about the manifest as a whole, not one line each.
     */
    if (/^\*$|^latest$|^>/.test(range)) {
      findings.push({
        id: "AK-DEP-003",
        rule: "unbounded-range",
        severity: "medium",
        title: `"${name}" accepts any version, declared as "${range}"`,
        impact:
          "There is no upper bound at all here, so the next install can pull a major version published minutes ago by whoever now controls the package. Any attestation covering this manifest stops meaning anything at that point.",
        remediation: `Pin an exact version for "${name}" and commit a lockfile.`,
        evidence: `"${name}": "${range}"`,
      });
    } else if (/^[\^~]/.test(range)) {
      floating.push(name);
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

  /**
   * One line about the manifest, not one per dependency. Stated as information
   * rather than a defect: caret ranges are how npm is normally used, and the
   * only reason they appear in a security report at all is that they set a
   * limit on what an attestation over this file can promise.
   */
  if (floating.length > 0) {
    findings.push({
      id: "AK-DEP-007",
      rule: "unpinned-manifest",
      severity: "info",
      title: `${floating.length} ${floating.length === 1 ? "dependency resolves" : "dependencies resolve"} through a floating range`,
      impact:
        "The bytes installed tomorrow may differ from the bytes reviewed today. This is ordinary npm practice and not a finding against the manifest, but it does bound what an attestation over this file can claim: the assay covers the manifest, not the tree it resolves to.",
      remediation:
        "Commit a lockfile and install with `npm ci`, which is what makes the resolved tree reproducible. Exact pins in the manifest are only necessary where a dependency has no lockfile coverage.",
      evidence: floating.slice(0, 6).join(", ") + (floating.length > 6 ? ", …" : ""),
    });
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
