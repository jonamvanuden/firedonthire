import type { ArtVariant } from "@/lib/content";

/** Cover artwork for article cards, drawn in SVG. Swap for real images later via next/image if you like. */
export default function ArticleArt({ variant }: { variant: ArtVariant }) {
  if (variant === "workflow") return <Workflow />;
  if (variant === "strategy") return <Strategy />;
  return <Agents />;
}

function Agents() {
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="agBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9d6ea" />
          <stop offset="0.5" stopColor="#5d7393" />
          <stop offset="1" stopColor="#1a2436" />
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2f5fa" />
          <stop offset="1" stopColor="#8e9bb0" />
        </linearGradient>
      </defs>
      <rect width="320" height="150" fill="url(#agBg)" />
      {/* laptop */}
      <path d="M0 40 L90 20 L110 150 H0Z" fill="#0d1320" />
      <path d="M0 150 L130 95 L250 150Z" fill="#1d2738" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4, 5].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={40 + c * 22 + r * 10}
            y={120 + r * 7}
            width="16"
            height="4"
            rx="1"
            fill="#33425a"
          />
        ))
      )}
      {/* robotic hand */}
      <g stroke="#3b475c" strokeWidth="1">
        <path d="M320 40 L230 62 L215 92 L250 100 L320 80Z" fill="url(#metal)" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${168 + i * 16} ${88 + i * 2}) rotate(${12 - i * 4})`}>
            <rect x="0" y="0" width="11" height="16" rx="4" fill="url(#metal)" />
            <rect x="1" y="17" width="9" height="13" rx="4" fill="url(#metal)" />
            <circle cx="5.5" cy="16.5" r="2" fill="#1d2738" />
          </g>
        ))}
        <rect x="214" y="96" width="10" height="20" rx="4" fill="url(#metal)" transform="rotate(-40 219 106)" />
      </g>
    </svg>
  );
}

function Workflow() {
  const box = (x: number, y: number, color: string) => (
    <g>
      <rect x={x} y={y} width="52" height="22" rx="4" fill="#141922" stroke={color} strokeWidth="2" />
      <path
        d={`M${x + 16} ${y + 12} l5 5 l11 -10`}
        stroke={color === "#cfd6e0" ? "#3ecf6a" : "#ff7a18"}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <radialGradient id="wfBg" cx="0.5" cy="0.5" r="0.7">
          <stop offset="0" stopColor="#262c36" />
          <stop offset="1" stopColor="#0f1217" />
        </radialGradient>
        <marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 L10 5 L0 10z" fill="#cfd6e0" />
        </marker>
      </defs>
      <rect width="320" height="150" fill="url(#wfBg)" />
      <path d="M160 40 V110" stroke="#5a6372" strokeWidth="1" />
      <g stroke="#cfd6e0" strokeWidth="1.6" fill="none" markerEnd="url(#arr)">
        <path d="M128 26 Q 92 30 82 56" />
        <path d="M84 92 Q 92 120 128 126" />
        <path d="M192 126 Q 228 120 236 94" />
        <path d="M236 56 Q 228 30 192 24" />
      </g>
      {box(134, 14, "#cfd6e0")}
      {box(48, 64, "#ff7a18")}
      {box(220, 64, "#ff7a18")}
      {box(134, 114, "#cfd6e0")}
    </svg>
  );
}

function Strategy() {
  const pawn = (x: number, y: number, s: number, o: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="#d9dde4">
      <circle cx="0" cy="-30" r="7" />
      <path d="M-5 -24 h10 l4 22 h-18z" />
      <rect x="-11" y="-3" width="22" height="5" rx="2" />
    </g>
  );
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="stBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b4150" />
          <stop offset="0.6" stopColor="#1e222b" />
          <stop offset="1" stopColor="#5d6270" />
        </linearGradient>
        <linearGradient id="king" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6b2a10" />
          <stop offset="0.45" stopColor="#c0541e" />
          <stop offset="1" stopColor="#4a1a08" />
        </linearGradient>
        <filter id="blur"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <rect width="320" height="150" fill="url(#stBg)" />
      <path d="M0 125 L320 118 V150 H0Z" fill="#9aa0ab" opacity=".35" />
      <g filter="url(#blur)">
        {pawn(20, 118, 1.1, 0.5)}
        {pawn(55, 115, 0.9, 0.45)}
        {pawn(95, 116, 1, 0.55)}
        {pawn(225, 116, 1, 0.55)}
        {pawn(262, 115, 0.9, 0.45)}
        {pawn(300, 118, 1.1, 0.5)}
      </g>
      <g fill="url(#king)">
        <rect x="157" y="10" width="6" height="18" rx="1" />
        <rect x="151" y="15" width="18" height="6" rx="1" />
        <path d="M148 30 h24 l-3 12 h-18z" />
        <path d="M150 44 h20 l6 52 h-32z" />
        <rect x="140" y="96" width="40" height="8" rx="3" />
        <path d="M136 106 h48 l4 14 h-56z" />
      </g>
    </svg>
  );
}
