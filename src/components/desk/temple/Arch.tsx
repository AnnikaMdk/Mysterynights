import type { CSSProperties, ReactNode } from "react";

// A cusped arch, four scallops a side and a swept point, in a 240 by 250 box.
const LEFT: [number, number][] = [[9, 120], [14, 84], [37, 54], [69, 33], [101, 22]];

const r = (a: [number, number], b: [number, number]) => (Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.55).toFixed(1);

function archPath() {
  const right = LEFT.map(([x, y]) => [240 - x, y] as [number, number]).reverse();
  const arcs = (pts: [number, number][]) =>
    pts.slice(1).map((p, i) => `A${r(pts[i], p)} ${r(pts[i], p)} 0 0 1 ${p[0]} ${p[1]}`).join("");
  return `M9 250V120${arcs(LEFT)}Q115 18 120 3Q125 18 139 22${arcs(right)}V250`;
}

const ARCH = archPath();

const MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 250"><path d="${ARCH}Z"/></svg>`,
)}")`;

const maskStyle: CSSProperties = {
  maskImage: MASK,
  maskSize: "100% 100%",
  WebkitMaskImage: MASK,
  WebkitMaskSize: "100% 100%",
};

/** A niche in the wall, its arch painted round with a band of one colour. */
export function Niche({ band, children, className = "" }: { band: string; children: ReactNode; className?: string }) {
  return (
    <span className={`relative block aspect-[24/25] ${className}`}>
      <span className="absolute inset-0 block overflow-hidden bg-[#3a2018]" style={maskStyle}>
        {children}
        {/* The depth of the recess. */}
        <span aria-hidden className="absolute inset-0 shadow-[inset_0_16px_26px_rgba(30,8,4,.55)]" />
      </span>
      <svg aria-hidden viewBox="0 0 240 250" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
        <path d={ARCH} stroke="#e3b552" strokeWidth="15" />
        <path d={ARCH} stroke={band} strokeWidth="11.5" />
        <path d={ARCH} stroke="#f6e2b4" strokeWidth="3" strokeDasharray="0 7.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** A clay lamp. Lit where there is someone to speak to. */
export function Diya({ lit, className = "" }: { lit: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 60 60" className={className}>
      {lit && (
        <>
          <circle cx="30" cy="27" r="27" fill="#ffc65c" opacity=".28" />
          <g className="tn-flame">
            <path d="M30 10C38 22 38 30 30 37C22 30 22 22 30 10Z" fill="#f59a1e" />
            <path d="M30 20C34 27 34 32 30 36C26 32 26 27 30 20Z" fill="#fff0b4" />
          </g>
        </>
      )}
      <path d="M8 37Q30 44 52 37Q48 56 30 56Q12 56 8 37Z" fill="#a5512c" stroke="#5c2412" />
      <path d="M8 37Q30 31 52 37Q30 44 8 37Z" fill="#6b2f18" stroke="#5c2412" />
      <path d="M14 46q4 4 8 1q4 5 8 1q4 4 8-1q4 3 8-1" fill="none" stroke="#f0c98a" strokeWidth="1.4" />
    </svg>
  );
}

/** Nobody has painted them yet: a figure in the lamplight. */
export function NoPortrait() {
  return (
    <svg aria-hidden viewBox="0 0 200 250" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
      <rect width="200" height="250" fill="#6b4a3a" />
      <circle cx="100" cy="112" r="62" fill="#d8a050" opacity=".6" />
      <path d="M36 250c0-58 22-76 50-81 9-2 9-9 5-15-20-24-10-56 9-56s29 32 9 56c-4 6-4 13 5 15 28 5 50 23 50 81z" fill="#2c1812" />
    </svg>
  );
}
