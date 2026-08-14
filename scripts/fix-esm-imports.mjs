/**
 * TypeScript emits extensionless relative imports under bundler resolution.
 * Node's ESM loader requires explicit extensions, so the CLI build appends
 * them after compilation. Cheaper and more predictable than adding a bundler
 * to a package whose whole point is a small dependency surface.
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const RELATIVE_IMPORT = /(\bfrom\s+["'])(\.\.?\/[^"']+)(["'])/g;

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
    } else if (full.endsWith(".js")) {
      const before = readFileSync(full, "utf8");
      const after = before.replace(RELATIVE_IMPORT, (m, open, spec, close) =>
        /\.(js|json|mjs)$/.test(spec) ? m : `${open}${spec}.js${close}`
      );
      if (after !== before) writeFileSync(full, after);
    }
  }
}

walk("dist");

/**
 * The root package stays CommonJS so the Next toolchain behaves normally.
 * Scoping "type": "module" to dist lets the emitted ES modules load without
 * that decision leaking into the rest of the project.
 */
writeFileSync(join("dist", "package.json"), JSON.stringify({ type: "module" }, null, 2) + "\n");

console.log("dist: relative imports carry explicit extensions, scope marked as ESM");
