# AssayKit — submission notes

Target: Colosseum Fall Hackathon, 28 September – 2 November 2026.
Secondary: Eternal Challenge (rolling, $250K pre-seed).

---

## One line

AssayKit tests the artifacts your coding agent installs — MCP servers, skill
files, dependency manifests — and publishes each verdict to Solana so the result
can be checked without trusting the scanner.

## The problem, stated without inflation

Package ecosystems took two decades to build registries, advisory feeds, and
lockfiles. Agent artifacts arrived last year with none of it, and they install
faster than anyone reviews them.

Three numbers carry the argument:

- A survey of over 1,800 deployed MCP servers found **more than 30% had at least
  one exploitable vulnerability**.
- Rerunning identical prompts ten times, **43% of hallucinated package names
  recurred on every run** — consistent enough for an attacker to register them
  ahead of the developer.
- The invented package `react-codeshift` reached **237 repositories**, carried
  there by AI-generated skill files.

There is no `npm audit` for an MCP server. No notary for a skill file. The
review step did not get harder; it stopped existing.

## Why the chain is not decoration

This is the question a judge will ask first, so it gets answered first.

A scanner that only reports to its own dashboard relocates the trust problem
rather than solving it. You stop trusting the MCP publisher and start trusting
the scanner vendor.

Attestations remove that. Each verdict is one SPL Memo instruction carrying the
sha256 of the exact bytes tested, the score, the verdict, and the rule pack
version. Verification is a hash and a public RPC call. No custom program to
audit, no indexer in the path, and no way for us to revise a record after the
fact.

The property that matters: **if a publisher swaps the artifact after it was
assayed, the hashes stop matching.** That is a guarantee a centralised database
cannot make about its own operator.

## Demonstrated on devnet

- Attesting authority: `457uRuQtHmJumxwtitPJWBQkHmX3waD2xt3Uz8p4c526`
- Every published verdict is a confirmed devnet transaction with an explorer link
- The registry page reads records back through a public RPC, not from our own
  database — the same query works from any machine

## What is actually built

| Piece | State |
| --- | --- |
| Rule engine, four artifact families, 29 rules | Working |
| Scoring with per-rule discounting, critical-fails-outright | Working |
| Assay API, stateless, nothing stored | Working |
| Attestation publish and read-back on devnet | Working |
| Landing, console, registry, method pages | Working |
| Browser-side demo running the real engine | Working |
| CLI with CI exit codes (`npx assaykit`) | Working |
| Self-test asserting which rules must fire | Working |

The rule engine has no framework dependencies. The landing page demo imports the
same module the API uses, so the marketing claims cannot drift from the product.

## Business model

Free tier: interactive console, public rule pack, devnet attestations.

Paid: CI integration that fails a build on a critical finding, private rule
packs for internal artifact registries, and mainnet attestations for vendors who
want to publish a verifiable safety record alongside their MCP server.

The wedge is the CI gate. Once a team blocks merges on an assay, the attestation
history becomes their audit trail, and that is what renews.

## Honest weaknesses

Stated here because the review panel will find them anyway.

1. **Text analysis only.** The assay does not execute the server or trace its
   network calls. A manifest can describe something reasonable while the
   implementation does otherwise.
2. **Paraphrasable rules.** Language patterns raise attack cost; they do not
   close the class.
3. **Hallucination list is finite.** Names invented last week pass. Unusual
   legitimate names may be flagged.
4. **Not an empty field.** Snyk `agent-scan`, ToolTrust, and Xygeni are moving
   here. The differentiator is portable verification, not detection alone —
   nobody else lets a third party check a verdict without an account.
5. **Devnet records are impermanent.** The cluster resets. Mainnet is the answer
   for anything durable, and that is a deliberate post-hackathon step.

## The distribution argument

Websites do not get adopted by platform teams; build failures do. The CLI runs
the rule engine locally and never uploads the artifact, which matters because
these files are the ones holding credentials. Exit codes carry the contract —
0 clear, 1 a finding met the threshold, 2 bad usage — so a pipeline can tell a
real finding from a broken invocation.

```yaml
- run: npx assaykit --fail-on high .mcp/servers.json .cursor/rules/*.mdc
```

Once a team blocks merges on that line, the attestation history becomes their
audit trail. That is the thing that renews.

## What ships before submission

- Mainnet attestation path behind a flag
- Publisher-side attestation, so a vendor can ship a verdict with their server
- Diff attestation between two versions of the same artifact
