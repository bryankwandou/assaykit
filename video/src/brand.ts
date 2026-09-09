/**
 * Pulled from the project's brand.md rather than reinvented for video.
 *
 * Deliberately not Solana purple and green. A security tool that wears the
 * chain's brand colours looks like a crypto project in a security costume,
 * and the audience for this clip is a platform engineer first. Assaying is a
 * craft performed in an assay office, so the palette comes from struck metal.
 */
export const C = {
  graphite: "#0B0D0E",
  slate: "#16191B",
  raised: "#1E2225",
  line: "#2A2F33",
  bone: "#F7F5F2",
  ash: "#8A9199",
  assay: "#E8B33C",
  patina: "#3DD6A8",
  ember: "#FF5C4D",
} as const;

export const F = {
  sans: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
} as const;

export const FPS = 30;

/**
 * The whole video uses two motion ideas and no others: a settle (spring, no
 * bounce) for anything arriving, and a fade for anything leaving. Mixing in a
 * third technique per scene is the single clearest tell of a generated video.
 */
export const SETTLE = { damping: 200, mass: 0.7, stiffness: 110 } as const;
