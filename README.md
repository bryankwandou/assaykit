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
| `AK-DEP` | `package.json` | Known slopsquats, names within two edits of a popular package, floating ranges, out-of-registry sources, install-time lifecycle scripts |
| shared | any artifact | Invisible Unicode, tag-block smuggling, guardrail bypass flags, remote content piped to a shell |

Every rule traces to a documented mechanism. None of them are keyword lists.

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
assaykit:v1|<sha256>|<purity>|<verdict>|<kind>|<rulepack>
```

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

## Layout

```
src/lib/scanner/     rule engine — patterns, per-artifact analyzers, scoring
src/lib/solana/      memo encoding, publishing, reading attestations back
src/app/api/scan     stateless assay endpoint
src/app/api/attest   publish and list attestations
fixtures/            deliberately unsafe artifacts for testing
```

The rule engine has no framework dependencies and runs unchanged in the browser
and on the server. The landing page proves this: its demo panel runs the real
analyzer client-side, so a rule change moves the marketing copy too.

## Limits

Worth stating plainly, because a security tool that oversells itself is worse
than none.

- The assay **reads text**. It does not execute the server, trace its network
  calls, or inspect the binary behind a launch command. A manifest can describe
  something reasonable while the implementation does otherwise.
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
