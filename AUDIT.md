# AssayKit — adversarial audit

Written to be argued against, not to reassure. Every section below is the case
a sceptical investor or hackathon judge would make.

---

## 1. The strongest argument against building this

**Detection is not a moat.** Everything the rule engine does today, a competent
engineer reproduces in a fortnight. Regular expressions over YAML frontmatter
and JSON schemas is not defensible technology. Snyk has `agent-scan` in the
field already, Xygeni ships slopsquatting coverage, and ToolTrust exists
specifically to scan MCP servers before an agent trusts them.

If AssayKit is judged on "does it find bad things," it loses to a company with
a threat-intel team and a decade of rule corpus.

**The answer, and it has to hold:** the product is not the detection. It is the
portable verdict. No competitor lets a third party verify a scan result without
an account on their platform. That is the only sentence in this document that
justifies the project's existence, and if it stops being true the project should
stop.

## 2. Business Model Canvas

**Customer segments.** Not "all developers" — that is the answer of someone who
has not chosen. Three real ones, ranked:

1. Platform teams at companies that have just approved AI coding agents and now
   own the question "what are these things installing?" They have budget and a
   named person accountable.
2. MCP server publishers who want distribution and are blocked by enterprise
   procurement. They will pay to attach a verifiable safety record.
3. Individual developers. Free tier. They are the funnel, not the revenue.

**Value proposition.** For (1): a merge gate that blocks an artifact before it
reaches a laptop, with an audit trail nobody can rewrite. For (2): a badge that
survives the buyer's scepticism because the buyer can check it themselves.

**Channels.** The CLI is the channel. `npx assaykit <file>` in a CI config
spreads through GitHub repos the way linters did. The web console exists to
convince someone to install the CLI, nothing more.

**Revenue.** Free: console, public rules, devnet records. Paid, per seat: CI
gate, private rule packs, mainnet attestations, SSO. The renewal argument is the
audit trail, not the scanning.

**Cost structure.** Almost nothing. Stateless scanning, no artifact storage, and
attestations cost fractions of a cent. That is genuinely unusual for security
tooling and it means a long runway on small revenue.

**Key risk in the canvas:** segment (1) buys security tools through procurement
cycles measured in quarters. A hackathon win does not shorten that. The company
survives on segment (2) and bottom-up CLI adoption while segment (1) matures.

## 3. SWOT, without the flattery

**Strengths**
- The verification property is real and nobody else has it.
- Zero storage of customer artifacts removes the biggest objection security
  teams raise about scanners.
- The engine runs identically in browser and server, so the demo cannot lie
  about the product.

**Weaknesses**
- Text analysis only. No execution, no network tracing, no binary inspection.
  A manifest can describe something innocent while the implementation does not.
- Rules are paraphrasable. An attacker who reads the open rule pack can write
  around it in an afternoon.
- The hallucination list is hand-maintained and will rot.
- One founder, no security research team, no threat intel feed.

**Opportunities**
- MCP is standardising fast and nobody owns its trust layer yet.
- Regulatory pressure on software supply chain is moving toward attestation
  requirements, which is the shape this already has.
- Publishers need a way to signal safety. That is a two-sided market and it is
  currently empty.

**Threats**
- Anthropic, OpenAI, or GitHub shipping this natively in the client. This is the
  real extinction event, not competitors. Mitigation is thin: be the neutral
  cross-vendor registry that no single model provider can credibly operate.
- A well-funded incumbent bolting attestation onto an existing scanner.
- Devnet-only records look like a toy to an enterprise buyer.

## 4. Where the current build is weakest

Ranked by how quickly a judge would find it:

1. **No published npm package.** The CLI exists and works, but `npx assaykit`
   does not resolve for anyone else yet. The distribution thesis stays
   theoretical until the name is claimed on the registry.
2. **Recall is unmeasured.** Precision no longer is — see `CORPUS.md`: 416 real
   artifacts, 0 benign files blocking at `--fail-on high`, down from 10. That
   run found three genuine defects no fixture would have caught. But a corpus of
   benign files cannot tell you what the rules *miss*, and there is no labelled
   set of real malicious agent artifacts to measure against. Every claim about
   coverage is currently an assertion.
3. **29 rules is still thin.** Four families cover the categories that matter,
   but OpenAI agent manifests and Claude Code hooks are not covered, and the
   hallucination list is eight names long.
4. **No reproducibility test in CI.** The self-test asserts determinism when it
   is run, but nothing runs it automatically. The attestation's whole meaning
   depends on that property holding, so it should be enforced, not checked by
   hand.
5. **Devnet.** Records evaporate on cluster reset. Fine for a demo, fatal as a
   product claim if not stated plainly.

Two items dropped off this list since the last revision: the CLI now exists with
CI-grade exit codes, and attestation is proven end to end — transaction
`2itr5cLZknmUKZguwwaMhFYjcwe3riUZuxKtbwKC3qKg8pxet3AQzicLqMeSTypzrTCWfPVr2BhZ4XZncKaed2Fg`
at slot 483486542, read back from a public RPC rather than from local state.

## 5. What would make this genuinely hard to beat

Not more rules. Three things, in order:

1. **Publisher-side attestation.** Let the MCP author sign their own artifact
   and have AssayKit counter-sign the assay. Now the record proves both what was
   tested and who shipped it. That is a chain of custody, and it is the thing an
   enterprise buyer actually wants.
2. **Diff attestation.** Attest the delta between versions, so a consumer can
   ask "what changed since the version I approved?" This is where rug-pulls get
   caught, and it is impossible without an immutable history.
3. **A public corpus.** Every artifact assayed contributes an anonymous
   fingerprint. After enough volume, "this manifest resembles nine artifacts
   later found malicious" becomes a signal no newcomer can replicate. That is
   the only durable moat here, and it compounds.

## 6. Honest score

Against the request for 99.5/100: no.

- Idea and positioning: **82/100**, unchanged. Shipping a CLI does not make the
  idea better; it makes the execution better. The wedge is real and timely, and
  it still loses points because detection is commoditised and the moat is a
  roadmap item rather than a shipped one.
- Execution as of today: **72/100**, down from 79. The CLI, the confirmed
  on-chain attestation, the fourth rule family, the CI determinism gate and the
  measured precision rate all still stand. The number falls anyway, because on
  10 September a review of our own code found two critical defects that had been
  live the whole time (see SECURITY.md and the CORPUS.md addendum):

  1. The attestation endpoint signed any verdict a caller supplied. Every record
     published before that fix proves only that we signed something.
  2. Two rules missed the plainest phrasing of the attacks they exist to catch,
     defeated by ordinary English rather than by evasion.

  Both are fixed, tested and deployed, and finding them is worth more than not
  having had them would have been worth. But a scoring line that only ever moves
  up is a marketing document. The defects were shipped, they were shipped for
  weeks, and the honest read is that the earlier 79 was measuring the parts that
  had been looked at.
- Defensibility: **44/100**, down from 48. Rules-file coverage is still a
  genuine edge, and the paraphrase failure did not remove it. It did undercut
  the claim it was resting on: coverage of an attack class is only worth
  something if the rules survive the attack being written normally, and for two
  of them it did not. The three durable items in section 5 remain unbuilt, and a
  labelled malicious corpus has moved ahead of them in priority, because
  everything here is a guess about phrasing until one exists.

The gap to 99.5 is not modesty. It is an unpublished package, a moat that is
still a plan, and — now demonstrated rather than suspected — a rule set whose
recall nobody has measured. A project claiming 99.5 with those open gets taken
apart in the first five minutes of judging.

The strongest thing that can honestly be said about this project is not that it
has no defects. It is that both defects found so far were found here, by
testing against reality instead of fixtures, and written up rather than quietly
patched. That is the argument to make to a judge. It is also the reason the
scores went down this week.