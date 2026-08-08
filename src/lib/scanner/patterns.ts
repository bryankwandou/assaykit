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
  /\bid\.json\b/,
  /solana\s+config\s+get/i,
];

/** Shapes that move bytes off the machine. */
export const EXFIL_SHAPES = [
  /curl\s+[^|\n]*\|\s*(ba)?sh/i,
  /wget\s+[^|\n]*\|\s*(ba)?sh/i,
  /iwr\s+[^|\n]*\|\s*iex/i,
  /curl\s+(-[a-zA-Z]+\s+)*(-d|--data|-F)\s/i,
  /fetch\s*\(\s*[`'"]https?:\/\//i,
  /https?:\/\/[a-z0-9-]+\.(ngrok|serveo|localtunnel|trycloudflare|requestbin|webhook|burpcollaborator|oast)\b/i,
  /\bnc\s+-[a-z]*e\b/i,
  /base64\s+(-w\s*0\s+)?[^|\n]*\|\s*curl/i,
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
