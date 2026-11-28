/** Laptop illustration with a sunset/hiker scene, drawn in SVG so no image assets are needed. */
export default function HeroLaptop() {
  return (
    <div className="hero-visual" aria-hidden>
      <div className="blob blob-big" />
      <div className="blob blob-small" />
      <div className="laptop">
        <div className="laptop-lid">
          <div className="laptop-screen">
            <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#3a2f5c" />
                  <stop offset="0.45" stopColor="#c8566a" />
                  <stop offset="0.7" stopColor="#ff8a3d" />
                  <stop offset="1" stopColor="#ffcf7a" />
                </linearGradient>
                <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0" stopColor="#fff6d6" />
                  <stop offset="0.35" stopColor="#ffd37a" stopOpacity="0.9" />
                  <stop offset="1" stopColor="#ff9a3d" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="400" height="250" fill="url(#sky)" />
              <circle cx="250" cy="165" r="70" fill="url(#sun)" />
              <path d="M260 120 L400 40" stroke="#ffe2b0" strokeOpacity=".5" strokeWidth="1.2" />
              <path
                d="M0 175 L40 150 L80 165 L130 135 L175 160 L220 140 L265 158 L310 132 L360 152 L400 140 V250 H0Z"
                fill="#8a4a63"
                opacity=".75"
              />
              <path
                d="M0 195 L50 172 L95 188 L150 165 L200 186 L250 170 L300 190 L350 168 L400 182 V250 H0Z"
                fill="#5a3049"
              />
              <path
                d="M0 220 L60 200 L120 214 L170 198 L230 216 L290 204 L350 220 L400 208 V250 H0Z"
                fill="#3a1f30"
              />
              {/* rock */}
              <path d="M150 250 L175 205 L195 196 L220 200 L240 212 L262 250Z" fill="#1c1018" />
              <path d="M175 205 L195 196 L205 210 L185 222Z" fill="#3b2230" />
              {/* hiker */}
              <g fill="#140a10">
                <circle cx="203" cy="112" r="7" />
                <rect x="190" y="121" width="13" height="26" rx="5" />
                <path d="M197 120 h12 l4 32 h-16z" />
                <path d="M199 150 l-6 49 h7 l6 -40 z" />
                <path d="M207 150 l10 50 h7 l-9 -50 z" />
                <path d="M209 126 l10 18 l-3 2 l-10 -15z" />
              </g>
            </svg>
          </div>
        </div>
        <div className="laptop-base">
          <div className="laptop-notch" />
        </div>
      </div>
    </div>
  );
}
