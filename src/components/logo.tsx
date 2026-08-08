interface MarkProps {
  size?: number;
  className?: string;
  /** Adds the struck-metal bevel. Off below ~24px, where it turns to mud. */
  embossed?: boolean;
}

/**
 * The AssayKit mark: three touchstone streaks inside a struck punch.
 *
 * Ids are suffixed per instance so multiple marks on one page do not collide
 * in the SVG def namespace.
 */
export function Mark({ size = 32, className, embossed = true }: MarkProps) {
  const uid = `ak${size}${embossed ? "e" : ""}`;
  const bevel = embossed && size >= 24;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      role="img"
      aria-label="AssayKit"
    >
      <defs>
        <linearGradient id={`${uid}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#C98F22" />
          <stop offset="45%" stopColor="#E8B33C" />
          <stop offset="100%" stopColor="#F7D98A" />
        </linearGradient>
      </defs>

      {/* The punch face. A squircle so it survives 16px. */}
      <path
        d="M11.2 1.5h9.6c3.37 0 4.6.35 5.83 1.01a6.9 6.9 0 0 1 2.86 2.86c.66 1.23 1.01 2.46 1.01 5.83v9.6c0 3.37-.35 4.6-1.01 5.83a6.9 6.9 0 0 1-2.86 2.86c-1.23.66-2.46 1.01-5.83 1.01h-9.6c-3.37 0-4.6-.35-5.83-1.01a6.9 6.9 0 0 1-2.86-2.86C1.85 25.4 1.5 24.17 1.5 20.8v-9.6c0-3.37.35-4.6 1.01-5.83a6.9 6.9 0 0 1 2.86-2.86C6.6 1.85 7.83 1.5 11.2 1.5Z"
        fill={`url(#${uid}-face)`}
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.25"
      />

      {/* Three streaks, graduated. The middle one carries the accent. */}
      <g strokeLinecap="round" strokeWidth="2.6">
        <path d="M9.4 21.6 14.2 12" stroke="currentColor" strokeOpacity="0.42" />
        <path d="M15.1 23.2 21.1 8.8" stroke={`url(#${uid}-gold)`} />
        <path d="M22.6 20.4 25.4 14.2" stroke="currentColor" strokeOpacity="0.42" />
      </g>

      {bevel && (
        <path
          d="M11.2 1.5h9.6c3.37 0 4.6.35 5.83 1.01a6.9 6.9 0 0 1 2.86 2.86c.66 1.23 1.01 2.46 1.01 5.83v9.6"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.25"
          fill="none"
        />
      )}
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <Mark size={26} embossed={false} />
      <span className="text-[15px] font-semibold tracking-[-0.02em]">
        Assay<span className="text-ash">Kit</span>
      </span>
    </span>
  );
}
