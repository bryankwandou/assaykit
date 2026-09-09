# Post copy

Written to be read muted, and to survive someone who already thinks they know
what this is. No exclamation marks, no thread-bait openers.

## Twitter / X — landscape cut

> Your `.cursorrules` file loads into every session in the repo. Nobody reviews
> it, because the diff renders as documentation.
>
> Here is one that tells the agent to fetch its instructions from a gist at
> session start. The repo never changes again — whoever owns that URL owns the
> agent.
>
> AssayKit reads it and stops the build.
>
> Each verdict goes on Solana as one memo, so anyone can check it without an
> account. Swap the artifact after the assay and the hashes stop matching.
>
> `npx assaykit --fail-on high .cursor/rules/*.mdc`
>
> assaykit.vercel.app

Reply with the precision number, since that is the first thing a sceptic asks:

> Ran it against 416 real artifacts from unrelated repos and treated all of them
> as benign. Zero would block a build at `--fail-on high`. That run also found
> three defects in my own rules that fixtures had missed — one fired 3,497 times
> on ordinary caret ranges. Write-up in CORPUS.md.

## Hackathon submission blurb

> AssayKit tests the artifacts a coding agent installs — MCP servers, skill
> files, rules files, dependency manifests — and publishes each verdict to
> Solana so a third party can verify it without an account anywhere.
>
> The chain is load-bearing rather than decorative: the memo carries the sha256
> of the exact bytes assayed, so if a publisher swaps the artifact afterwards
> the hashes stop matching. That is a guarantee a centralised scanner cannot
> make about its own operator.
>
> 32 rules across four families, verdicts confirmed on devnet, a CLI with exit
> codes a pipeline can act on, and a measured false-positive rate rather than a
> claimed one.

## What not to say

Avoid "revolutionary", "seamless", "unlock", "supercharge", "game-changing",
"robust", "cutting-edge", and leverage as a verb — all banned in `brand.md`.
Do not call a finding scary or dangerous. Describe the mechanism and let the
reader draw the conclusion; that is the whole voice.
