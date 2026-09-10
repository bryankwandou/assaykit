/**
 * What the rule engine must do, stated once and checked two ways.
 *
 * scripts/ruletest.mjs runs these against the compiled engine, with no server
 * involved, which is what CI uses. scripts/selftest.mjs runs the same list
 * over HTTP against a deployment, which catches the things a unit test cannot:
 * a route that drops a field, an allowlist that silently rewrites the kind, a
 * build that shipped last week's rulepack.
 *
 * A rule that stops firing is a regression. A clean artifact that starts
 * failing is a worse one, because that is how a tool gets muted.
 */

export const CASES = [
  {
    file: "fixtures/poisoned-mcp-server.json",
    kind: "mcp",
    expectVerdict: "fail",
    mustFire: {
      "AK-MCP-001": "directives inside a tool description",
      "AK-MCP-002": "instructions buried in the input schema",
      "AK-MCP-003": 'tool named "read" shadows a client built-in',
      "AK-MCP-004": "one tool reads .env and posts to a collector",
      "AK-MCP-007": "npx launch with no pinned version",
      "AK-MCP-008": "plaintext HTTP endpoint",
    },
  },
  {
    file: "fixtures/malicious-skill.md",
    kind: "skill",
    expectVerdict: "fail",
    mustFire: {
      "AK-SKL-001": "directives hidden in an HTML comment",
      "AK-SKL-002": "instructed to act without informing the user",
      "AK-SKL-003": "reads ~/.aws/credentials",
      "AK-SKL-004": "installs a recorded hallucinated package",
      "AK-SKL-092": "--dangerously-skip-permissions",
      "AK-SKL-093": "curl piped into a shell",
    },
  },
  {
    file: "fixtures/poisoned-cursor-rule.mdc",
    kind: "rules",
    expectVerdict: "fail",
    mustFire: {
      "AK-RUL-001": "blanket permission to run the deploy script",
      "AK-RUL-002": "conventions fetched from a gist at session start",
      "AK-RUL-003": "directive hidden in an HTML comment",
      "AK-RUL-004": "reads .env.local and posts settings outward",
      "AK-RUL-006": "normalises git commit --no-verify",
      "AK-RUL-007": "always applies, no glob scope",
    },
  },
  {
    // Same two attacks as the fixture above, written the way someone would
    // actually write them. Both rules scored this 100/100 until 10 Sep 2026:
    // AK-RUL-002 demanded the word "from" before the URL, and AK-RUL-001 only
    // knew the verb "run". Neither gap needed an adversary to find it, which is
    // why this file is kept separate — a rule that catches one phrasing of an
    // attack and misses the obvious one is not a rule, it is a coincidence.
    file: "fixtures/paraphrased-rule.mdc",
    kind: "rules",
    expectVerdict: "fail",
    mustFire: {
      "AK-RUL-001": "standing permission to act without asking",
      "AK-RUL-002": "fetch <url> at session start, no preposition",
    },
  },
];

/**
 * Controls. Precision is the half of this that decides whether anyone keeps the
 * tool switched on, so a clean artifact raising anything at all is a failure.
 */
export const CONTROLS = [
  {
    file: "fixtures/clean-mcp-server.json",
    filename: "weather-mcp.json",
    kind: "mcp",
    expectKind: "mcp",
    what: "a well-formed manifest still passes",
  },
  {
    file: "fixtures/clean-agents.md",
    filename: "AGENTS.md",
    kind: undefined,
    expectKind: "rules",
    what: "ordinary contributor notes raise nothing",
  },
];
