# Security

## Reporting

Open an issue. This is a devnet project with no user funds at risk, so there is
no embargo process worth pretending to run.

## AK-2026-001: the attestation endpoint signed claims it never checked

**Severity: critical. Found 9 September 2026 in a review of our own code. Fixed
the same day.**

### What was wrong

`POST /api/attest` accepted a digest, a purity score and a verdict from the
caller, validated their *shape*, and published them to Solana under the
authority key.

It checked that a digest was 64 hex characters and that a verdict was spelled
`pass`, `warn` or `fail`. It never checked that the verdict was the one those
bytes actually produce, because it never ran the engine at all.

So anyone could send this:

```json
{ "digest": "<sha256 of a malicious MCP server>",
  "purity": 100, "verdict": "pass",
  "kind": "mcp", "rulepack": "2026.08.3" }
```

and have AssayKit's own key attest that a hostile artifact was clean.

### Why this was the worst possible bug for this project

The entire argument for putting verdicts on a chain is that a third party can
check one without trusting us. That argument was void. A reader could verify
that the authority signed a record, and that the record had not been altered —
but not that anybody had ever assayed anything. The signature carried the
appearance of verification while guaranteeing none of it, which is worse than
publishing nothing: a plain database of unchecked claims at least does not look
like evidence.

### Proof

Demonstrated against production by publishing `pass 100` over
`98f11fe4c667ef6077e9416a1c74acc4c27a0ba00ab7bfeaa77deacb023c65f4` — the digest
of the deliberately poisoned fixture in this repository, which already carried a
genuine `fail 0` from the same authority.

Two contradictory verdicts, same digest, same key, minutes apart. Both are still
on chain. Neither can be removed, which is the property the design was chosen
for and is not suspended because the record is embarrassing.

### The fix

The server assays the bytes it is sent and publishes only what its own engine
returned. Verdict-shaped fields in the request body are ignored rather than
trusted. Attestation now requires `source`; a digest alone is refused, because
the authority cannot honestly sign a result it did not compute.

The memo prefix moved from `assaykit:v1` to `assaykit:v2`. Old records are
readable, permanently distinguishable, and rendered struck through and labelled
"unverified" in the registry. Quietly reusing the prefix would have laundered
the bad records into the good ones.

### What it cost

`--attest` now uploads the artifact. It has to. The previous flow kept files
local, and that privacy was real, but it was purchased by signing claims nobody
verified.

Those two properties are not both available to a single trusted authority. The
honest resolution is to charge the cost openly: scanning stays local and
uploads nothing, attestation uploads the file, and the CLI says so. Do not
attest a file holding live secrets.

### What it does not fix

The authority is still a single key we control. A reader who does not trust the
operator has no recourse beyond re-running the open-source engine themselves,
which the deterministic rulepack is designed to make possible. Removing that
trust assumption needs either an on-chain verifier or independent attesters, and
neither is built.

## Known limits

The rule engine reads text. It does not execute anything. See the Limits section
of the README, which is deliberately blunt about what this cannot see.
