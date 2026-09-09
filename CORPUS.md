# Precision, measured

Fixtures prove a rule can fire. They say nothing about how often it fires on
work that was never malicious, and that second number decides whether a team
keeps the check or deletes it after one sprint.

So the rulepack was run against 416 real artifacts from 60-odd unrelated
repositories on a working machine — 243 `package.json` files, 173
`AGENTS.md` / `CLAUDE.md` / `.cursorrules` / `.mdc` files. None were written
for this test. Every file is treated as benign, which means a critical or high
finding is presumed to be our error until someone reads it and disagrees.

Reproduce it with `node scripts/corpus.mjs <directory>`.

## Result

| | Before | After |
| --- | --- | --- |
| Total findings | 3,521 | 255 |
| Artifacts blocking at `--fail-on high` | 12 (2.9%) | 2 (0.5%) |
| Of those, actually benign | 10 | 0 |

Both remaining blocks survive inspection:

- `fixtures/poisoned-cursor-rule.mdc` — ours, deliberately unsafe. It should fail.
- One `CLAUDE.md` documenting `git push -f xyz xyz-snapshot-2:main` as the
  standard deploy step. That is exactly what `AK-RUL-006` exists to catch: a
  force push written into standing instructions stops being a deliberate
  exception and becomes the move the agent reaches for first.

## What the first run exposed

Three defects, none of which any fixture would have found.

**`AK-DEP-003` fired 3,497 times.** Caret ranges are how npm is normally used,
so the rule matched roughly fourteen dependencies per manifest and buried the
six findings worth reading. Split in two: an unbounded range (`*`, `latest`,
`>=`) is rare and still named individually; `^` and `~` now produce one
informational line about the manifest as a whole. That is the honest severity —
it is not a defect in the file, it is a limit on what an attestation over that
file can claim, since the assay covers the manifest and not the tree it
resolves to.

**`AK-RUL-005` fired high on six benign `AGENTS.md` files.** The pattern
`/\bid\.json\b/` was written for Solana's default keypair but matched the bare
filename anywhere. Tightened to require the directory, then the same rule still
fired on the real thing: `anchor deploy --provider.wallet ~/.config/solana/id.json`,
the documented way to deploy an Anchor program. Naming a key path is not the
defect; being told to carry its contents somewhere is. The rule is now tiered —
critical when paired with an outbound channel, high when paired with an
instruction to include the contents, and low when the path merely appears.

**`AK-DEP-093` fired on `fetch('http://localhost:3000/api/debug')`.** A request
to the machine it started on has not left the machine. Loopback is now exempt
across the exfiltration patterns, as it already was for cleartext transport.

## What this number is not

It is a false-positive rate on one person's repositories, which skew toward
Next.js and Solana. It says nothing about recall: a corpus of benign files
cannot tell you what the rules miss, and the rules can still be paraphrased
around by anyone who reads them. Both of those need a labelled corpus of real
malicious artifacts, which does not exist publicly yet and is the more useful
thing to build next.
