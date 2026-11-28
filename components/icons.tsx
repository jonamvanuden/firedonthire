type P = { size?: number; className?: string };

const base = (size = 24) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const ArrowRight = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const Search = ({ size = 24, className }: P) => (
  <svg {...base(size)} className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const Play = ({ size = 22, className }: P) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M10 8.5v7l5.5-3.5z" />
  </svg>
);

export const Robot = ({ size = 28, className }: P) => (
  <svg {...base(size)} className={className}>
    <rect x="4" y="8" width="16" height="11" rx="3.5" />
    <path d="M12 8V5M12 4.5h.01M2 13v2M22 13v2" />
    <circle cx="9" cy="13" r="1" />
    <circle cx="15" cy="13" r="1" />
    <path d="M10 16.2c1.2.7 2.8.7 4 0" />
  </svg>
);

export const Layers = ({ size = 28, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3 12.5 9 5 9-5M3 16.5l9 5 9-5" />
  </svg>
);

export const Hierarchy = ({ size = 28, className }: P) => (
  <svg {...base(size)} className={className}>
    <rect x="9.5" y="3" width="5" height="4.5" rx="1" />
    <rect x="3" y="16.5" width="5" height="4.5" rx="1" />
    <rect x="9.5" y="16.5" width="5" height="4.5" rx="1" />
    <rect x="16" y="16.5" width="5" height="4.5" rx="1" />
    <path d="M12 7.5v9M5.5 16.5V12h13v4.5" />
  </svg>
);

export const BarChart = ({ size = 28, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M3 21h18M6 17v-3M10 17v-6M14 17V8M18 17V4" />
  </svg>
);

export const Calendar = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);

export const Clock = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const Mail = ({ size = 36, className }: P) => (
  <svg {...base(size)} className={className}>
    <rect x="2.5" y="5" width="19" height="14" rx="1.5" />
    <path d="m3 6 9 7 9-7M3 18l6.5-6M21 18l-6.5-6" />
  </svg>
);

export const Menu = ({ size = 26, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const Close = ({ size = 26, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const Flame = ({ size = 48, className }: P) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 48 56" className={className} aria-hidden>
    <defs>
      <linearGradient id="flameOuter" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff8a1f" />
        <stop offset="1" stopColor="#ff3d00" />
      </linearGradient>
      <linearGradient id="flameInner" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd84a" />
        <stop offset="1" stopColor="#ff9a1f" />
      </linearGradient>
    </defs>
    <path
      fill="url(#flameOuter)"
      d="M24 2c2 9 12 14 14 25 2 10-4 26-16 27C10 55 2 46 4 35c1-7 6-11 7-17 4 4 5 9 5 12 3-4 2-11 0-16 5 1 9 5 10 9 2-7 0-14-2-21Z"
    />
    <path
      fill="url(#flameInner)"
      d="M24 26c1 5 8 8 8 16 0 7-4 11-9 11s-9-4-8-10c1-5 4-6 5-10 2 2 3 4 3 6 2-4 2-9 1-13Z"
    />
  </svg>
);
