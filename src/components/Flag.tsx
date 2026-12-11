// Country flags — inline SVG so they render on all platforms (including iOS,
// which blocks flag emoji). Each flag is a simple but accurate rendition.
// Supports the country codes used by the app's leagues.

import type { CountryCode } from '../types';

const flags: Record<CountryCode, React.ReactNode> = {
  // United States — 13 stripes, canton with stars represented as a blue block
  us: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={i * (40 / 13)} width="60" height={40 / 13} fill="#b22234" />
      ))}
      <rect width="24" height={40 * 6 / 13} fill="#3c3b6e" />
    </svg>
  ),
  // Great Britain — Union Jack
  gb: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0 L60 40 M60 0 L0 40" stroke="#fff" strokeWidth="4" />
      <path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" strokeWidth="2" />
      <path d="M30 0 V40 M0 20 H60" stroke="#fff" strokeWidth="7" />
      <path d="M30 0 V40 M0 20 H60" stroke="#c8102e" strokeWidth="4" />
    </svg>
  ),
  // Mexico — vertical green/white/red
  mx: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="20" height="40" fill="#006847" />
      <rect x="20" width="20" height="40" fill="#fff" />
      <rect x="40" width="20" height="40" fill="#ce1126" />
      <circle cx="30" cy="20" r="5" fill="#006847" opacity="0.5" />
    </svg>
  ),
  // Sweden — Nordic cross, blue with yellow cross
  se: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#005293" />
      <rect x="18" width="8" height="40" fill="#fecc00" />
      <rect y="16" width="60" height="8" fill="#fecc00" />
    </svg>
  ),
  // Italy — vertical green/white/red
  it: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="20" height="40" fill="#009246" />
      <rect x="20" width="20" height="40" fill="#fff" />
      <rect x="40" width="20" height="40" fill="#ce2b37" />
    </svg>
  ),
  // Portugal — vertical green/red with coat of arms shield (simplified)
  pt: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="24" height="40" fill="#006600" />
      <rect x="24" width="36" height="40" fill="#ff0000" />
      <circle cx="24" cy="20" r="6" fill="#fff" />
      <circle cx="24" cy="20" r="4" fill="#006600" />
      <rect x="22" y="17" width="4" height="6" fill="#ff0000" />
    </svg>
  ),
  // Spain — red/yellow/red horizontal with crest (simplified)
  es: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#c60b1e" />
      <rect y="10" width="60" height="20" fill="#ffc400" />
      <circle cx="30" cy="20" r="4" fill="#c60b1e" opacity="0.6" />
    </svg>
  ),
  // Germany — horizontal black/red/gold tricolor
  de: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="13.333" fill="#000" />
      <rect y="13.333" width="60" height="13.333" fill="#dd0000" />
      <rect y="26.666" width="60" height="13.334" fill="#ffce00" />
    </svg>
  ),
  // France — blue, white and red vertical tricolor
  fr: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="20" height="40" fill="#002395" />
      <rect x="20" width="20" height="40" fill="#fff" />
      <rect x="40" width="20" height="40" fill="#ed2939" />
    </svg>
  ),
  // Brazil — green/yellow/blue
  br: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#009c3b" />
      <path d="M30 5 L55 20 L30 35 L5 20 Z" fill="#ffdf00" />
      <circle cx="30" cy="20" r="7" fill="#002776" />
    </svg>
  ),
  // Australia — blue field with Union Jack and Commonwealth Star
  au: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#00008B" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#fff" strokeWidth="3" />
      <path d="M12 0 V16 M0 8 H24" stroke="#fff" strokeWidth="5" />
      <path d="M12 0 V16 M0 8 H24" stroke="#c8102e" strokeWidth="2" />
      <circle cx="43" cy="12" r="2" fill="#fff" />
      <circle cx="50" cy="25" r="2" fill="#fff" />
      <circle cx="35" cy="29" r="2" fill="#fff" />
      <circle cx="22" cy="29" r="2.5" fill="#fff" />
    </svg>
  ),
  // Canada — red/white/red vertical with maple leaf
  ca: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="15" height="40" fill="#ff0000" />
      <rect x="15" width="30" height="40" fill="#fff" />
      <rect x="45" width="15" height="40" fill="#ff0000" />
      <path d="M30 9 L32 16 L39 14 L35 20 L39 26 L32 24 L30 31 L28 24 L21 26 L25 20 L21 14 L28 16 Z" fill="#ff0000" />
    </svg>
  ),
  jp: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#fff" />
      <circle cx="30" cy="20" r="10" fill="#bc002d" />
    </svg>
  ),
  sa: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#006c35" />
      <path d="M12 25 H48" stroke="#fff" strokeWidth="2" />
      <path d="M17 28 L46 28" stroke="#fff" strokeWidth="1.5" />
    </svg>
  ),
  no: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#ba0c2f" />
      <path d="M18 0 V40 M0 20 H60" stroke="#fff" strokeWidth="10" />
      <path d="M18 0 V40 M0 20 H60" stroke="#00205b" strokeWidth="5" />
    </svg>
  ),
  be: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="20" height="40" fill="#000" />
      <rect x="20" width="20" height="40" fill="#fae042" />
      <rect x="40" width="20" height="40" fill="#ed2939" />
    </svg>
  ),
  at: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="13.333" fill="#ed2939" />
      <rect y="13.333" width="60" height="13.334" fill="#fff" />
      <rect y="26.667" width="60" height="13.333" fill="#ed2939" />
    </svg>
  ),
  kr: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#fff" />
      <path d="M30 11 A9 9 0 0 1 30 29 A4.5 4.5 0 0 0 30 20 A4.5 4.5 0 0 1 30 11" fill="#cd2e3a" />
      <path d="M30 29 A9 9 0 0 1 30 11 A4.5 4.5 0 0 0 30 20 A4.5 4.5 0 0 1 30 29" fill="#0047a0" />
      <path d="M8 9 L16 13 M8 13 L16 17 M44 23 L52 27 M44 27 L52 31" stroke="#111" strokeWidth="1.8" />
    </svg>
  ),
  // Europe — EU flag, blue with circle of stars
  eu: (
    <svg viewBox="0 0 60 40" className="w-full h-full">
      <rect width="60" height="40" fill="#003399" />
      <g fill="#ffcc00">
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          const cx = 30 + Math.cos(a) * 9;
          const cy = 20 + Math.sin(a) * 6;
          return <circle key={i} cx={cx} cy={cy} r="1.4" />;
        })}
      </g>
    </svg>
  ),
};

export function Flag({
  code,
  size = 24,
  className = '',
  rounded = true,
}: {
  code: CountryCode;
  size?: number;
  className?: string;
  rounded?: boolean;
}) {
  return (
    <span
      className={`inline-block overflow-hidden shrink-0 ${rounded ? 'rounded-md' : ''} ring-1 ring-ink-200/60 dark:ring-ink-700/60 ${className}`}
      style={{ width: size, height: size * 2 / 3 }}
      aria-label={code.toUpperCase()}
      role="img"
    >
      {flags[code]}
    </span>
  );
}
