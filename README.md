<div align="center">

# AssayKit

**Test the artifact before you trust it.**

AssayKit inspects the things your coding agent installs — MCP servers, skill
files, dependency manifests — and tells you what they would do to you. The
verdict is written to Solana, so nobody has to take the scanner's word for it.

[Console](https://assaykit.vercel.app/scan) · [Registry](https://assaykit.vercel.app/registry) · [Method](https://assaykit.vercel.app/method)

</div>

---

## The gap this fills

Package managers took twenty years to grow registries, advisory feeds, and
lockfiles. Agent artifacts arrived last year with none of that, and they arrive
faster than anyone reviews them.

- A survey of 1,800+ deployed MCP servers found **over 30% carried at least one
  exploitable vulnerability**.
- When researchers reran identical prompts ten times, **43% of hallucinated
  package names recurred on every run** — enough consistency for an attacker to
  register them in advance.
- One invented package, `react-codeshift`, reached **237 repositories** because
  AI-generated skill files kept referencing it.

There is no `npm audit` for an MCP server. There is no notary for a skill file.

## What it checks

| Family | Artifact | Looks for |
| --- | --- | --- |
| `AK-MCP` | MCP manifests, `tools/list` output | Tool poisoning, schema injection, tool shadowing, credential-plus-network pairing, unpinned launch sources, cleartext transport |
| `AK-SKL` | `SKILL.md` and agent skill files | Directives hidden in HTML comments, disclosure suppression, credential reads, hallucinated installs, missing frontmatter |
| `AK-RUL` | `.cursorrules`, `.cursor/rules/*.mdc`, `AGENTS.md`, `CLAUDE.md`, `copilot-instructions.md` | Standing autonomy grants, instructions fetched from a URL at run time, concealed directives, credential references in always-on context, normalised safety bypasses, unscoped rules |
| `AK-DEP` | `package.json` | Known slopsquats, names within two edits of a popular package, floating ranges, out-of-registry sources, install-time lifecycle scripts |
| shared | any artifact | Invisible Unicode, tag-block smuggling, guardrail bypass flags, remote content piped to a shell |

Every rule traces to a documented mechanism. None of them are keyword lists.

Rules files get their own family rather than sharing the skill rules, because
the loading behaviour differs and that is what decides severity. A skill is
pulled in when a task calls for it. A rules file is prepended to every session
in the repository, so the same sentence has a far larger blast radius, and it
arrives through pull requests that reviewers skim because the diff renders as
documentation. It is the only file in a repository that executes as prose.

## Command line

The rule engine runs locally and nothing leaves your machine by default, which
matters because the files this reads are exactly the ones holding your secrets.

`--attest` is the exception and it uploads the artifact. It has to: the service
signs a verdict under its own key and will not sign a result it did not compute.
An earlier version accepted a digest and a verdict from the caller, which meant
anyone could dictate what got recorded — see [SECURITY.md](SECURITY.md). Keeping
the bytes private and publishing a trustworthy record are not both available
here, so the cost is stated rather than hidden. Do not attest a file holding
live secrets.

```bash
npx assaykit .mcp/servers.json
npx assaykit --json package.json
npx assaykit --fail-on high skills/*.md
npx assaykit --attest .mcp/servers.json
```

| Flag | Effect |
| --- | --- |
| `--json` | Full report on stdout, nothing else. One object for a single file, an array for several. |
| `--fail-on <severity>` | Exit 1 at or above this level. Defaults to `critical`. |
| `--attest` | Upload the artifact, have the service re-assay it, and publish its verdict to devnet. |
| `--url <base>` | Point the attestation call somewhere else. Also reads `ASSAYKIT_URL`. |

Exit codes are the contract: **0** clear, **1** a finding met the threshold,
**2** bad usage or an unreadable file. That distinction is what lets a pipeline
tell a real failure from a broken invocation.

```yaml
- name: Assay agent artifacts
  run: npx assaykit --fail-on high .mcp/servers.json .claude/skills/*.md
```

Start with `--fail-on critical` on an existing repository. Tighten to `high`
once the backlog is clear, otherwise the first run blocks everything and the
check gets deleted rather than fixed.

## Scoring

Purity starts at 100 and each finding subtracts a severity weight — 40 critical,
20 high, 8 medium, 3 low. Repeat hits on one rule are discounted so a single
noisy rule cannot drown out five distinct problems.

The verdict is not a threshold. **Any critical finding fails the artifact**,
because one working exfiltration path is not offset by good practice elsewhere.

## Attestation

A scanner that keeps results to itself just moves the trust problem up a layer.
So each verdict is published as an SPL Memo instruction on Solana devnet:

```
assaykit:v2|<sha256>|<purity>|<verdict>|<kind>|<rulepack>
```

The server assays the bytes it is sent and publishes only what its own engine
returned. It does not accept a verdict from the caller, because an authority
cannot honestly sign a result it never computed. `v1` records, which predate
that rule, are shown in the registry as unverified claims and are struck
through.

One memo. No custom program, no indexer, no way to alter a record after the
fact. Verifying takes a hash and an RPC call:

```bash
sha256sum suspicious-server.json
solana transaction-history <authority> --url devnet
```

If the file you hold hashes differently from the record, it changed after it was
assayed.

## Running locally

```bash
npm install
node scripts/keygen.mjs          # generates the devnet attesting key
# paste the printed values into .env.local
npm run dev
```

To publish attestations the authority needs a little devnet SOL:

```bash
FUNDER_SEED_HEX=<hex seed> node scripts/fund-assayer.mjs
```

The funding key is read from the environment at run time and never enters the
repository.

### Environment

| Variable | Purpose |
| --- | --- |
| `ASSAYER_SECRET_KEY` | JSON byte array for the attesting keypair. Server-side only. |
| `NEXT_PUBLIC_ASSAYER_PUBKEY` | The authority whose memo history is the registry. |
| `SOLANA_RPC_URL` | Defaults to `https://api.devnet.solana.com`. |

## Testing

```bash
npm run build:cli && npm run ruletest        # engine only, no network
ASSAYKIT_URL=https://assaykit.vercel.app npm run selftest   # over HTTP
```

Both read the same expectation list in `scripts/expectations.mjs`, so a rule
cannot be verified in one place and forgotten in the other. `ruletest` gates CI.
`selftest` catches what a local run cannot — a route dropping a field, or a
deployment still serving an older rulepack.

```bash
node scripts/corpus.mjs ~/projects          # precision against real artifacts
```

`corpus` walks a directory of ordinary repositories, assays every agent
artifact it finds, and reports how many would block a build. Treating all of
them as benign turns the output into a false-positive rate. Running it against
416 real files caught three defects no fixture would have — the write-up is in
[CORPUS.md](CORPUS.md).

The determinism assertions are not ceremony. An attestation says these bytes,
under this rulepack, produced this verdict. If the engine drifts, every record
ever written becomes unfalsifiable, which is worse than publishing nothing.

## Layout

```
bin/assaykit.mjs     CLI entry — argument parsing, rendering, exit codes
video/               Remotion source for the marketing cuts, separate package
src/lib/scanner/     rule engine — patterns, per-artifact analyzers, scoring
src/lib/solana/      memo encoding, publishing, reading attestations back
src/app/api/scan     stateless assay endpoint
src/app/api/attest   publish and list attestations
fixtures/            deliberately unsafe artifacts for testing
```

The rule engine has no framework dependencies and runs unchanged in the browser,
on the server, and in the CLI — hashing goes through Web Crypto, which all three
provide. The landing page proves this: its demo panel runs the real
analyzer client-side, so a rule change moves the marketing copy too.

## Limits

Worth stating plainly, because a security tool that oversells itself is worse
than none.

- The assay **reads text**. It does not execute the server, trace its network
  calls, or inspect the binary behind a launch command. A manifest can describe
  something reasonable while the implementation does otherwise.
- Routing is by filename. A `.md` file that is neither a skill nor a rules file
  gets analysed as a skill anyway, and documentation *about* secrets reads much
  like instructions to fetch them. This README trips its own credential rule.
  Treat findings on prose files as prompts to look, not as verdicts.
- Language rules can be paraphrased around. They raise the cost of an attack;
  they do not close it.
- Hallucination detection uses a recorded list and character distance. A name
  invented last week will pass. An unusual legitimate name may be flagged. Read
  the finding, not the score.
- An attestation records that specific bytes were tested and what the verdict
  was. It is not a safety guarantee.
- **Devnet only.** Records hold no value and the cluster is periodically reset.

## Licence

MIT.
