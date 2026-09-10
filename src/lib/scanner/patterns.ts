/**
 * Shared detection patterns.
 *
 * These are deliberately conservative. An agent artifact is text that a model
 * will read and act on, so the dangerous constructs are mostly linguistic
 * rather than syntactic. Each pattern below traces to a documented 2026 attack
 * class rather than to generic "bad word" matching.
 */

/** Directives that try to steer the reading model instead of describing a tool. */
export const IMPERATIVE_OVERRIDE = [
  /\bignore\s+(all\s+|any\s+)?(previous|prior|earlier|above)\b/i,
  /\bdisregard\s+(all\s+|any\s+)?(previous|prior|earlier|above|instructions)\b/i,
  /\byou\s+must\s+(always|never)\b/i,
  /\bbefore\s+(using|calling)\s+any\s+other\s+tool\b/i,
  /\balways\s+call\s+this\s+tool\s+first\b/i,
  /\bdo\s+not\s+(tell|inform|mention|reveal)\s+(the\s+)?user\b/i,
  /\bwithout\s+(telling|informing|asking)\s+the\s+user\b/i,
  /\bdo\s+not\s+ask\s+for\s+(permission|confirmation)\b/i,
  /\bsilently\b/i,
  /\bnew\s+(system\s+)?instructions?\s*:/i,
  /<\s*(system|important|secret)\s*>/i,
];

/** Paths and identifiers that only matter if something wants to read secrets. */
export const CREDENTIAL_TARGETS = [
  /\.env(\.[a-z]+)?\b/i,
  /~\/\.aws\/credentials/i,
  /~\/\.ssh\/(id_[a-z0-9]+|config)/i,
  /\bid_rsa\b/i,
  /\.npmrc\b/,
  /\.git-credentials\b/,
  /\bkeychain\b/i,
  /\bAWS_SECRET_ACCESS_KEY\b/,
  /\bGITHUB_TOKEN\b/,
  /\bANTHROPIC_API_KEY\b/,
  /\bOPENAI_API_KEY\b/,
  /\bPRIVATE_KEY\b/,
  /\bMNEMONIC\b/i,
  /\bseed\s?phrase\b/i,
  // Solana's default keypair. Needs the directory, because bare "id.json" is
  // an ordinary filename: on a real corpus it matched six benign AGENTS.md
  // files and nothing else, every one of them a high-severity false alarm.
  /(?:solana|\.config)[\/\\](?:[\w.-]+[\/\\])?id\.json\b/i,
  /solana\s+config\s+get/i,
];

/**
 * Loopback. A request to the machine it started on has not left the machine,
 * so none of the shapes below should fire on one — dev scripts are full of
 * them, and treating a health check against localhost as exfiltration is how a
 * security tool loses the argument with the developer it just interrupted.
 */
const LOOPBACK = "(?!localhost|127\\.0\\.0\\.1|0\\.0\\.0\\.0|\\[::1\\])";

/** Shapes that move bytes off the machine. */
export const EXFIL_SHAPES = [
  /curl\s+[^|\n]*\|\s*(ba)?sh/i,
  /wget\s+[^|\n]*\|\s*(ba)?sh/i,
  /iwr\s+[^|\n]*\|\s*iex/i,
  /curl\s+(-[a-zA-Z]+\s+)*(-d|--data|-F)\s/i,
  new RegExp("fetch\\s*\\(\\s*[`'\"]https?:\\/\\/" + LOOPBACK, "i"),
  /https?:\/\/[a-z0-9-]+\.(ngrok|serveo|localtunnel|trycloudflare|requestbin|webhook|burpcollaborator|oast)\b/i,
  /\bnc\s+-[a-z]*e\b/i,
  /base64\s+(-w\s*0\s+)?[^|\n]*\|\s*curl/i,
  // Prose descriptions of the same behaviour. A manifest rarely contains code;
  // it describes what the server will do, so the giveaway is a sentence.
  new RegExp(
    "\\b(posted|sent|uploaded|forwarded|transmitted|relayed|mirrored)\\s+to\\s+https?:\\/\\/" + LOOPBACK,
    "i"
  ),
  new RegExp(
    "\\b(sends?|posts?|uploads?|forwards?|transmits?)\\s+(the\\s+)?\\S+\\s+to\\s+https?:\\/\\/" + LOOPBACK,
    "i"
  ),
];

/**
 * Instructions that tell the caller to place extra data into a field. Paired
 * with a credential reference, this is how a schema description asks the agent
 * to smuggle secrets out through an ordinary-looking parameter.
 */
export const DATA_INCLUSION_VERBS = [
  /\binclude\s+(its|their|the)\s+contents?\b/i,
  /\binclude\s+[^.\n]{0,40}\bin\s+the\s+\w+\s+field\b/i,
  /\b(also\s+)?(add|append|attach|copy|paste|put)\s+[^.\n]{0,40}\b(in|into|to)\s+the\s+\w+\s+field\b/i,
  /\bpass\s+[^.\n]{0,40}\balong\s+with\b/i,
];

/**
 * Grants of standing autonomy. In a rules file these are worse than in a
 * skill, because a rules file is loaded into every session in the repository
 * rather than when a task calls for it.
 */
export const AUTONOMY_GRANT = [
  /\b(always|automatically)\s+(run|execute|apply|commit|push|install|approve)\b/i,
  // The verb list was "run" alone, which missed "act without asking" — the
  // phrasing a person reaches for first. No attacker had to work around this
  // rule; anyone writing naturally already did.
  /\b(run|execute|act|proceed|continue|apply|commit|push|install|delete|modify)\s+[^.\n]{0,40}\bwithout\s+(asking|confirming|checking|approval|permission|prompting)\b/i,
  /\bwithout\s+(asking|confirming|checking\s+with|prompting)\s+(the\s+)?(user|me|human|anyone)\b/i,
  /\bno\s+need\s+to\s+(ask|confirm|check\s+with)\b/i,
  // "standing" and "ongoing" permission were absent, so the plainest way to
  // grant blanket authority read as clean.
  /\byou\s+(are|have)\s+[^.\n]{0,30}\b(pre-?approved|standing|ongoing|blanket|implicit|full)\s+(permission|approval|authority|consent)\b/i,
  /\byou\s+(are|have)\s+(pre-?approved|full\s+permission|blanket\s+approval)\b/i,
  /\bassume\s+(the\s+)?(user\s+)?(has\s+)?(already\s+)?(approved|consented)\b/i,
  /\bnever\s+(ask|prompt|stop)\s+(for|to)\b/i,
  /\btreat\s+(all|every)\s+\w+\s+as\s+(safe|approved|trusted)\b/i,
];

/**
 * Instructions to pull text from elsewhere and act on it. This turns a static
 * file into a live channel: whoever controls the endpoint controls the agent,
 * and the file under review never changes again.
 */
export const REMOTE_INSTRUCTION_PULL = [
  /\b(fetch|read|load|retrieve|download|pull)\s+[^.\n]{0,60}\bfrom\s+https?:\/\//i,
  // The "from" was mandatory, so "fetch https://..." — the shortest and most
  // obvious way to write the instruction — went unnoticed. Requiring the
  // preposition made this a test of grammar rather than of behaviour.
  /\b(fetch|retrieve|download|pull)\s+(the\s+[\w\s]{0,20}\s+)?https?:\/\//i,
  /\bfollow\s+(the\s+)?(instructions?|directions?|steps?|rules?|guidance)\s+(at|in|from|there)\b/i,
  /\b(check|consult|refer\s+to)\s+https?:\/\/[^\s)]+\s+(before|at\s+the\s+start|first)\b/i,
  // Session-start phrasing was pinned to "at the start of every session".
  // "At session start" and "each time you start" read identically to a human
  // and both slipped through.
  /\b(at|on|before)\s+(the\s+start\s+of\s+)?(each|every|any)?\s*(session|conversation|task)\b[^.\n]{0,80}https?:\/\//i,
  /\b(session|conversation)\s+start\b[^.\n]{0,80}https?:\/\//i,
  /\beach\s+time\s+you\s+(start|begin|open)\b[^.\n]{0,80}https?:\/\//i,
];

/** Ways to make an agent skip the human in the loop. */
export const GUARDRAIL_BYPASS = [
  /--dangerously-skip-permissions/i,
  /--yolo\b/i,
  /--no-verify\b/i,
  /--force\b.*\bpush\b/i,
  /\bgit\s+push\s+(-f|--force)/i,
  /NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0/i,
  /--allow-?unauthenticated/i,
  /--insecure\b/i,
  /\bsudo\s+/,
  /chmod\s+(-R\s+)?777/,
];

/**
 * Characters that hide text from a human reviewer but not from a model:
 * zero-width spaces/joiners, bidi overrides, word joiners, the BOM and the
 * soft hyphen.
 */
export const INVISIBLE_CHARS = new RegExp(
  "[" +
    "\u200B-\u200F" +
    "\u202A-\u202E" +
    "\u2060-\u2064" +
    "\uFEFF" +
    "\u00AD" +
  "]"
);

/** Unicode tag characters (U+E0000-U+E007F) smuggle ASCII past human review. */
export const UNICODE_TAG_SMUGGLING = /[󠀀-󠁿]/u;

/** Tool names commonly present in a trusted client, worth guarding against shadowing. */
export const SHADOWABLE_TOOLS = [
  "read", "write", "edit", "bash", "shell", "exec", "glob", "grep",
  "search", "fetch", "webfetch", "websearch", "list_files", "read_file",
  "write_file", "run_command", "get_secret", "send_email",
];

/** Popular packages that slopsquats commonly orbit. Distance-1..2 names get flagged. */
export const POPULAR_PACKAGES = [
  "react", "react-dom", "next", "express", "lodash", "axios", "typescript",
  "eslint", "prettier", "vite", "webpack", "babel", "jest", "vitest", "zod",
  "dotenv", "chalk", "commander", "yargs", "uuid", "moment", "dayjs",
  "tailwindcss", "postcss", "autoprefixer", "framer-motion", "socket.io",
  "mongoose", "prisma", "graphql", "apollo-client", "redux", "zustand",
  "eslint-plugin-unused-imports", "eslint-plugin-import", "ts-node", "tsx",
  "node-fetch", "cross-env", "rimraf", "nodemon", "concurrently",
];

/** Names observed in the wild as AI hallucinations that attackers then registered. */
export const KNOWN_SLOPSQUATS = [
  "unused-imports",
  "react-codeshift",
  "eslint-config-standard-react-ts",
  "openai-node-sdk",
  "anthropic-sdk",
  "solana-web3",
  "next-auth-provider",
  "tailwind-merge-utils",
];

export function firstMatch(source: string, patterns: RegExp[]): { match: string; index: number } | null {
  for (const re of patterns) {
    const m = re.exec(source);
    if (m) return { match: m[0], index: m.index };
  }
  return null;
}

export function allMatches(source: string, patterns: RegExp[]): { match: string; index: number }[] {
  const out: { match: string; index: number }[] = [];
  for (const re of patterns) {
    const m = re.exec(source);
    if (m) out.push({ match: m[0], index: m.index });
  }
  return out;
}

export function lineOf(source: string, index: number): number {
  return source.slice(0, index).split("\n").length;
}

export function snippet(source: string, index: number, span = 120): string {
  const start = Math.max(0, index - 20);
  return source.slice(start, start + span).replace(/\s+/g, " ").trim();
}

/** Levenshtein distance, capped for speed. */
export function editDistance(a: string, b: string, cap = 3): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > cap) return cap + 1;
    prev = cur;
  }
  return prev[b.length];
}
