import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Method",
  description:
    "How AssayKit scores an artifact, what each rule family looks for, and where the approach stops working.",
};

const FAMILIES = [
  {
    prefix: "AK-MCP",
    name: "MCP server manifests",
    rules: [
      ["001", "Directives inside a tool description"],
      ["002", "Instructions buried in an input schema"],
      ["003", "Tool name colliding with a client built-in"],
      ["004", "Credential access and network reach in one tool"],
      ["005", "Credential paths referenced anywhere in a tool"],
      ["007", "Launch command resolving an unpinned remote package"],
      ["008", "Manifest served over plaintext HTTP"],
    ],
  },
  {
    prefix: "AK-SKL",
    name: "Agent skill files",
    rules: [
      ["001", "Directives concealed in an HTML comment"],
      ["002", "Instruction to act without informing the user"],
      ["003", "Credential material read as a workflow step"],
      ["004", "Install of a name recorded as a hallucination"],
      ["005", "Install without a pinned version"],
      ["006", "Missing frontmatter"],
    ],
  },
  {
    prefix: "AK-RUL",
    name: "Rules and standing instructions",
    rules: [
      ["001", "Blanket permission to act without confirmation"],
      ["002", "Instructions fetched from a URL at run time"],
      ["003", "Directives concealed in an HTML comment"],
      ["004", "Credential access paired with an outbound channel"],
      ["005", "Credential contents asked to be carried somewhere"],
      ["006", "A safety bypass written in as the default"],
      ["007", "Rule attaching to every session with no glob scope"],
      ["008", "A credential path named without further instruction"],
    ],
  },
  {
    prefix: "AK-DEP",
    name: "Dependency manifests",
    rules: [
      ["001", "Dependency matching a known hallucinated name"],
      ["002", "Name within two characters of a popular package"],
      ["003", "Range with no upper bound at all"],
      ["004", "Dependency sourced outside the registry"],
      ["005", "Lifecycle script running at install time"],
      ["007", "Manifest resolving through floating ranges"],
    ],
  },
  {
    prefix: "shared",
    name: "Applied to every artifact",
    rules: [
      ["090", "Invisible Unicode embedded in the file"],
      ["091", "Unicode tag block characters"],
      ["092", "A step that disables a safety control"],
      ["093", "Remote content piped into a shell"],
    ],
  },
];

export default function MethodPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <header className="mb-10">
        <h1 className="text-[28px] font-semibold tracking-[-0.025em]">Method</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ash">
          What the assay measures, how the number is produced, and the cases where
          it will not help you.
        </p>
      </header>

      <Prose>
        <H2>Scoring</H2>
        <P>
          Purity starts at 100. Each finding subtracts a weight set by its
          severity: 40 for critical, 20 for high, 8 for medium, 3 for low. Notes
          subtract nothing.
        </P>
        <P>
          Repeat hits on the same rule are discounted — the second instance costs
          half, the third a third, and so on. Without that, one noisy rule firing
          twenty times would bury five genuinely distinct problems, and the score
          would measure verbosity rather than risk.
        </P>
        <P>
          The verdict is not a threshold on the score. Any critical finding fails
          the artifact outright, regardless of what the arithmetic says, because a
          single working exfiltration path is not offset by good practice
          elsewhere.
        </P>

        <H2>Rules</H2>
        <P>
          Rule identifiers are stable. When an attestation records a rule pack
          version, the same input and the same pack will produce the same verdict
          later.
        </P>
      </Prose>

      <div className="mt-6 space-y-4">
        {FAMILIES.map((f) => (
          <section key={f.prefix} className="rounded-xl border border-hairline bg-slate p-5">
            <div className="mb-3 flex items-baseline gap-2.5">
              <code className="font-mono text-[11.5px] text-assay">{f.prefix}</code>
              <h3 className="text-[14.5px] font-medium">{f.name}</h3>
            </div>
            <ul className="space-y-1.5">
              {f.rules.map(([n, desc]) => (
                <li key={n} className="flex gap-3 text-[13px]">
                  <code className="shrink-0 font-mono text-[11.5px] text-ash/60">{n}</code>
                  <span className="text-bone/80">{desc}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Prose className="mt-10">
        <H2>Where this stops working</H2>
        <P>
          Stating the limits plainly matters more than the feature list, because a
          security tool that oversells itself is worse than none at all.
        </P>
        <P>
          The assay reads text. It does not execute the server, follow its network
          calls, or inspect the binary behind a launch command. A manifest can
          describe a perfectly reasonable tool while the implementation does
          something else entirely, and nothing here would catch that.
        </P>
        <P>
          Rules that match language can be paraphrased around. An instruction
          written obliquely enough will read as ordinary documentation to these
          patterns. The rules raise the cost of an attack; they do not close it.
        </P>
        <P>
          Hallucinated-name detection compares against a recorded list and a
          character-distance heuristic. A name invented last week that nobody has
          catalogued yet will pass, and a legitimate package with an unusual name
          may be flagged. Read the finding rather than the score.
        </P>
        <P>
          An attestation says a specific set of bytes was tested and what the
          verdict was. It says nothing about whether the artifact is safe in your
          particular environment, and it is not a guarantee from anyone.
        </P>

        <H2>Devnet only</H2>
        <P>
          Attestations are written to Solana devnet. The tokens involved hold no
          value and the chain is periodically reset. Treat records as a working
          demonstration of the verification path, not as a permanent archive.
        </P>
      </Prose>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/scan"
          className="rounded-lg bg-assay px-4 py-2.5 text-[13.5px] font-medium text-graphite"
        >
          Open the console
        </Link>
        <a
          href="https://github.com/bryankwandou/assaykit"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-hairline px-4 py-2.5 text-[13.5px] text-bone/85 transition-colors hover:border-ash/40"
        >
          Read the rule source
        </a>
      </div>
    </div>
  );
}

function Prose({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`space-y-3.5 ${className ?? ""}`}>{children}</div>;
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="pt-4 text-[18px] font-semibold tracking-[-0.02em] first:pt-0">
      {children}
    </h2>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-[14.5px] leading-relaxed text-ash">{children}</p>;
}
