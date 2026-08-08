# AssayKit — brand reference

## The name

An assay is the test that establishes the purity of a metal before anyone
accepts it as payment. Once tested, the metal is struck with a hallmark: a small
punch that any later holder can read without repeating the test or trusting the
person who ran it.

That is the whole product in one word. AssayKit tests an agent artifact, then
writes a mark anyone can verify independently.

Say it: *uh-SAY-kit*.

## The mark

Three diagonal strokes inside a struck punch.

When a jeweller tests gold, they draw the metal across a dark touchstone and
compare the streak against known standards. Three streaks of graduated length
is what that test physically looks like. It also resolves, at small sizes, into
a rising signal — and the strokes carry the eye upward, which is the direction
of increasing purity in our score.

Why not the obvious options: shields, padlocks, and checkmarks are what every
security vendor already uses, which makes them invisible in a crowded tab bar.
A hexagon reads as generic crypto. The touchstone streak belongs to assaying
specifically, so nobody else in the category can take it.

Construction rules:
- The punch is a squircle, never a circle, so it holds its shape at 16px.
- The middle stroke is always the accent colour. The outer two carry the
  foreground colour at reduced opacity. This asymmetry is the recognisable part.
- Minimum clear space equals the stroke width on all sides.
- Never place the mark on a mid-tone background; it needs either the graphite or
  a near-white surface to hold contrast.

## Palette

Security tooling defaults to blue and red. Both are exhausted, and both read as
alarm rather than judgment. Assaying is a craft performed in an assay office, so
the palette comes from struck metal instead.

| Token | Hex | Use |
| --- | --- | --- |
| `graphite` | `#0B0D0E` | Primary surface, dark mode base |
| `slate` | `#16191B` | Raised surfaces, cards |
| `bone` | `#F7F5F2` | Light mode surface, dark mode text |
| `assay` | `#E8B33C` | The accent. Struck gold. Used sparingly. |
| `patina` | `#3DD6A8` | Pass verdict only |
| `ember` | `#FF5C4D` | Fail verdict only |
| `ash` | `#8A9199` | Secondary text, borders |

The accent is load-bearing: gold appears on the mark, on the purity figure, and
on exactly one call to action per screen. If gold appears three times on a
screen it has stopped meaning anything.

## Typography

- Interface: Inter. Tight tracking on headings (-0.02em), normal in body.
- Digests, signatures, rule identifiers: JetBrains Mono. Anything a reader might
  compare character by character must be monospaced.
- Numerals in the purity score use tabular figures so the number does not shift
  while it counts up.

## Voice

Write like an assay report, not like marketing.

State what was found, why it matters to the person who would have installed the
artifact, and what to do next. No exclamation marks. No adjectives that cannot
be defended in a report a security team will read. Never describe a finding as
"scary" or "dangerous" — describe the mechanism and let the reader conclude.

Avoid: revolutionary, seamless, unlock, supercharge, game-changing, robust,
cutting-edge, leverage as a verb.

Prefer: what the rule matched, what an attacker gains, what the fix is.
