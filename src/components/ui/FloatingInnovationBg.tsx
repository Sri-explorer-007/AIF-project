/**
 * Lightweight pure SVG/CSS floating innovation motifs distributed per public homepage section.
 * Zero WebGL overhead; strictly GPU-composited transforms and subtle opacity so foreground content
 * (and especially the campus hero building photo & startup logos) stay sharp and readable.
 * Never rendered on Login, Admin, Evaluator, Mentor, or Visitor views.
 */
export type FloatingVariant =
  | 'hero'
  | 'about'
  | 'facilities'
  | 'programs'
  | 'startups'
  | 'gallery';

interface FloatingInnovationBgProps {
  variant?: FloatingVariant;
}

export function FloatingInnovationBg({ variant = 'about' }: FloatingInnovationBgProps) {
  if (variant === 'hero') {
    // Minimal decorative accent only — keep the campus building photo crisp and unobstructed.
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        <svg
          className="hidden sm:block absolute inset-0 w-full h-full opacity-35"
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M-40 430 Q 340 240 780 340 T 1260 190"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
        </svg>
        <span className="hidden sm:block absolute w-2 h-2 rounded-full top-[22%] right-[14%] bg-gold-400/55" />
        <span className="hidden sm:block absolute w-1.5 h-1.5 rounded-full bottom-[24%] right-[24%] bg-white/45" />
      </div>
    );
  }

  if (variant === 'gallery') {
    // Gallery: strictly 2–3 tiny outer-margin decorative accents so photos are never crowded.
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        <div className="hidden lg:block absolute left-3 top-6 opacity-35 aif-float-y">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="10" stroke="#1E5086" strokeWidth="1.5" strokeDasharray="3 4" />
            <circle cx="14" cy="14" r="3.5" fill="#FFCC00" />
          </svg>
        </div>
        <span className="hidden md:block absolute w-2 h-2 rounded-full right-8 top-10 bg-gold-400/55" />
        <span className="hidden lg:block absolute w-2.5 h-2.5 rounded-full left-10 bottom-6 bg-royal-500/20" />
      </div>
    );
  }

  if (variant === 'facilities') {
    // Facilities: interlocking engineering gears, quadcopter drone, innovation bulb, tech element.
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        <svg
          className="hidden sm:block absolute inset-0 w-full h-full opacity-55"
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0 95 Q 260 20 560 110 T 1200 60"
            stroke="rgba(30,80,134,0.14)"
            strokeWidth="1.2"
            strokeDasharray="6 8"
          />
          <path
            d="M0 440 Q 340 360 720 430 T 1200 350"
            stroke="rgba(255,204,0,0.34)"
            strokeWidth="1.1"
            strokeDasharray="4 10"
          />
        </svg>

        {/* Interlocking Engineering Gears (top-right) */}
        <div className="hidden md:flex items-start absolute right-[2%] top-6 opacity-45">
          <svg width="74" height="74" viewBox="0 0 64 64" fill="none" className="aif-spin-slow">
            <circle cx="32" cy="32" r="14" stroke="#1E5086" strokeWidth="4" />
            <circle cx="32" cy="32" r="6" fill="#FFCC00" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <rect
                key={deg}
                x="29"
                y="6"
                width="6"
                height="9"
                rx="2"
                fill="#1E5086"
                transform={`rotate(${deg} 32 32)`}
              />
            ))}
          </svg>
          <svg
            width="44"
            height="44"
            viewBox="0 0 64 64"
            fill="none"
            className="aif-spin-reverse -ml-4 mt-10"
          >
            <circle cx="32" cy="32" r="14" stroke="#2B6CB0" strokeWidth="4" />
            <circle cx="32" cy="32" r="6" fill="#1E5086" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <rect
                key={deg}
                x="29"
                y="7"
                width="6"
                height="9"
                rx="2"
                fill="#D9A400"
                transform={`rotate(${deg} 32 32)`}
              />
            ))}
          </svg>
        </div>

        {/* Drone illustration (top-left) */}
        <div className="hidden lg:block absolute left-[2%] top-12 opacity-45 aif-float-diag">
          <svg width="78" height="46" viewBox="0 0 78 46" fill="none">
            <rect x="29" y="18" width="20" height="10" rx="5" fill="#1E5086" />
            <circle cx="39" cy="23" r="3" fill="#FFCC00" />
            <path d="M12 18 H30 M48 18 H66" stroke="#1E5086" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="5" y="10" width="16" height="3.5" rx="1.75" fill="#2B6CB0" opacity="0.85" />
            <rect x="57" y="10" width="16" height="3.5" rx="1.75" fill="#2B6CB0" opacity="0.85" />
            <path d="M30 28 L25 38 M48 28 L53 38" stroke="#1E5086" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        {/* Innovation Bulb (bottom-left) */}
        <div className="hidden md:block absolute left-[3%] bottom-8 opacity-50 aif-float-y">
          <svg width="54" height="54" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="28" r="23" fill="rgba(255,204,0,0.16)" />
            <path
              d="M32 10 C22 10 15 17 15 26 C15 33 19 37 22 41 L22 46 L42 46 L42 41 C45 37 49 33 49 26 C49 17 42 10 32 10 Z"
              stroke="#1E5086"
              strokeWidth="2.4"
              fill="rgba(255,255,255,0.85)"
            />
            <circle cx="32" cy="27" r="6.5" fill="#FFCC00" opacity="0.9" />
            <rect x="24" y="49" width="16" height="3.5" rx="1.75" fill="#1E5086" opacity="0.8" />
          </svg>
        </div>

        {/* Tech Microchip / Circuit Node (bottom-right) */}
        <div className="hidden lg:block absolute right-[4%] bottom-8 opacity-40 aif-float-y">
          <svg width="50" height="50" viewBox="0 0 50 50" fill="none">
            <rect x="13" y="13" width="24" height="24" rx="4" stroke="#1E5086" strokeWidth="2.2" fill="rgba(230,240,250,0.7)" />
            <rect x="19" y="19" width="12" height="12" rx="2" fill="#FFCC00" opacity="0.8" />
            {[19, 25, 31].map((p) => (
              <g key={p} stroke="#1E5086" strokeWidth="2" strokeLinecap="round">
                <line x1={p} y1="6" x2={p} y2="12" />
                <line x1={p} y1="38" x2={p} y2="44" />
                <line x1="6" y1={p} x2="12" y2={p} />
                <line x1="38" y1={p} x2="44" y2={p} />
              </g>
            ))}
          </svg>
        </div>
      </div>
    );
  }

  if (variant === 'programs') {
    // Programs: floating rockets, innovation bulbs, small tech chips & dotted-line connectors.
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        <svg
          className="hidden sm:block absolute inset-0 w-full h-full opacity-65"
          viewBox="0 0 1200 520"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M40 420 C 260 220, 480 410, 740 160 S 1060 90, 1170 210"
            stroke="rgba(30,80,134,0.18)"
            strokeWidth="1.5"
            strokeDasharray="5 8"
          />
          <circle cx="240" cy="300" r="4" fill="#FFCC00" opacity="0.7" />
          <circle cx="740" cy="160" r="4" fill="#1E5086" opacity="0.3" />
          <path
            d="M240 300 L 420 120"
            stroke="rgba(255,204,0,0.4)"
            strokeWidth="1.2"
            strokeDasharray="4 7"
          />
        </svg>

        {/* Launch Rocket (top-right) */}
        <div className="hidden md:block absolute right-[2.5%] top-8 opacity-55 aif-float-diag">
          <svg width="66" height="66" viewBox="0 0 80 80" fill="none">
            <circle cx="40" cy="40" r="32" fill="rgba(255,204,0,0.16)" />
            <path d="M40 16 C50 24 52 38 48 52 L32 52 C28 38 30 24 40 16 Z" fill="#1E5086" />
            <circle cx="40" cy="34" r="5" fill="#FFCC00" />
            <path d="M32 45 L24 55 L33 52 Z" fill="#2B6CB0" />
            <path d="M48 45 L56 55 L47 52 Z" fill="#2B6CB0" />
            <path d="M36 53 L40 65 L44 53 Z" fill="#FFCC00" />
          </svg>
        </div>

        {/* Innovation Bulb (left-top) */}
        <div className="hidden md:block absolute left-[2%] top-12 opacity-50 aif-float-y">
          <svg width="52" height="52" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="28" r="22" fill="rgba(255,204,0,0.14)" />
            <path
              d="M32 10 C22 10 15 17 15 26 C15 33 19 37 22 41 L22 46 L42 46 L42 41 C45 37 49 33 49 26 C49 17 42 10 32 10 Z"
              stroke="#1E5086"
              strokeWidth="2.4"
              fill="rgba(255,255,255,0.85)"
            />
            <circle cx="32" cy="27" r="6" fill="#FFCC00" />
            <rect x="24" y="49" width="16" height="3.5" rx="1.75" fill="#1E5086" opacity="0.75" />
          </svg>
        </div>

        {/* Small Rocket (bottom-left) */}
        <div className="hidden xl:block absolute left-[3%] bottom-10 opacity-40 aif-float-diag">
          <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
            <path d="M32 10 C40 18 42 30 39 42 L25 42 C22 30 24 18 32 10 Z" fill="#2B6CB0" />
            <circle cx="32" cy="26" r="4" fill="#FFCC00" />
            <path d="M25 36 L18 44 L26 42 Z" fill="#1E5086" />
            <path d="M39 36 L46 44 L38 42 Z" fill="#1E5086" />
            <path d="M29 43 L32 52 L35 43 Z" fill="#FFCC00" />
          </svg>
        </div>

        {/* Small Tech Nodes (bottom-right) */}
        <div className="hidden lg:block absolute right-[4%] bottom-12 opacity-40 aif-float-y">
          <svg width="56" height="36" viewBox="0 0 56 36" fill="none">
            <line x1="10" y1="24" x2="28" y2="10" stroke="#1E5086" strokeWidth="1.6" strokeDasharray="3 3" />
            <line x1="28" y1="10" x2="46" y2="22" stroke="#1E5086" strokeWidth="1.6" strokeDasharray="3 3" />
            <circle cx="10" cy="24" r="5" fill="#1E5086" />
            <circle cx="28" cy="10" r="6" fill="#FFCC00" />
            <circle cx="46" cy="22" r="5" fill="#2B6CB0" />
          </svg>
        </div>
      </div>
    );
  }

  if (variant === 'startups') {
    // Startups: subtle rocket & growth-chart accents strictly in outer margins so logos stay crisp.
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        <div className="hidden lg:block absolute right-4 top-8 opacity-40 aif-float-diag">
          <svg width="54" height="54" viewBox="0 0 80 80" fill="none">
            <circle cx="40" cy="40" r="30" fill="rgba(255,204,0,0.14)" />
            <path d="M40 18 C48 25 50 37 47 49 L33 49 C30 37 32 25 40 18 Z" fill="#1E5086" />
            <circle cx="40" cy="34" r="4.5" fill="#FFCC00" />
            <path d="M36 50 L40 60 L44 50 Z" fill="#FFCC00" />
          </svg>
        </div>

        <div className="hidden lg:block absolute left-4 bottom-8 opacity-35 aif-float-y">
          <svg width="64" height="44" viewBox="0 0 64 44" fill="none">
            <rect x="8" y="28" width="9" height="12" rx="2" fill="#E6F0FA" stroke="#1E5086" strokeWidth="1.5" />
            <rect x="22" y="20" width="9" height="20" rx="2" fill="#2B6CB0" opacity="0.65" />
            <rect x="36" y="12" width="9" height="28" rx="2" fill="#1E5086" opacity="0.85" />
            <path d="M10 24 L26 14 L40 8 L54 4" stroke="#D9A400" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 3" />
            <circle cx="54" cy="4" r="3.5" fill="#FFCC00" />
          </svg>
        </div>
      </div>
    );
  }

  // 'about' (default): refined innovation bulb, subtle rotating gear, and orbital arc.
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      <svg
        className="hidden sm:block absolute inset-0 w-full h-full opacity-55"
        viewBox="0 0 1200 500"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-60 400 Q 320 130 760 280 T 1260 120"
          stroke="rgba(43,108,176,0.14)"
          strokeWidth="1.2"
          strokeDasharray="6 8"
        />
      </svg>

      <div className="hidden md:block absolute right-[3%] top-10 opacity-45 aif-float-y">
        <svg width="58" height="58" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="28" r="23" fill="rgba(255,204,0,0.16)" />
          <path
            d="M32 10 C22 10 15 17 15 26 C15 33 19 37 22 41 L22 46 L42 46 L42 41 C45 37 49 33 49 26 C49 17 42 10 32 10 Z"
            stroke="#1E5086"
            strokeWidth="2.4"
            fill="rgba(255,255,255,0.85)"
          />
          <circle cx="32" cy="27" r="6.5" fill="#FFCC00" />
          <rect x="24" y="49" width="16" height="3.5" rx="1.75" fill="#1E5086" opacity="0.8" />
        </svg>
      </div>

      <div className="hidden lg:block absolute left-[2.5%] bottom-10 opacity-35">
        <svg width="56" height="56" viewBox="0 0 64 64" fill="none" className="aif-spin-slow">
          <circle cx="32" cy="32" r="14" stroke="#1E5086" strokeWidth="4" />
          <circle cx="32" cy="32" r="6" fill="#FFCC00" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect
              key={deg}
              x="29"
              y="7"
              width="6"
              height="9"
              rx="2"
              fill="#1E5086"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
        </svg>
      </div>

      <span className="hidden sm:block absolute w-2.5 h-2.5 rounded-full top-[28%] left-[12%] bg-gold-400/45" />
      <span className="hidden sm:block absolute w-2 h-2 rounded-full bottom-[24%] right-[14%] bg-royal-500/20" />
    </div>
  );
}
