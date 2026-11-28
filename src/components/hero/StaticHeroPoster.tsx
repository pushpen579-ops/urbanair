interface StaticHeroPosterProps {
  accentHex?: string;
}

export function StaticHeroPoster({ accentHex = '#36D6C5' }: StaticHeroPosterProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#080B0E]"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 72% 38%, ${accentHex}1F 0%, rgba(16, 23, 27, 0.55) 45%, #080B0E 88%)`,
        }}
      />
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full opacity-55"
      >
        <defs>
          <linearGradient id="skyline-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#162128" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#080B0E" stopOpacity="0.98" />
          </linearGradient>
        </defs>
        <g stroke="rgba(54,214,197,0.08)" strokeWidth="1">
          <line x1="0" y1="740" x2="1440" y2="740" />
          <line x1="0" y1="790" x2="1440" y2="790" />
          <line x1="0" y1="845" x2="1440" y2="845" />
        </g>
        <g fill="url(#skyline-fade)" stroke="rgba(242,245,242,0.07)" strokeWidth="1">
          <rect x="640" y="510" width="76" height="390" />
          <rect x="738" y="420" width="92" height="480" />
          <rect x="854" y="290" width="84" height="610" />
          <rect x="880" y="215" width="32" height="75" />
          <line x1="896" y1="130" x2="896" y2="215" stroke={accentHex} strokeWidth="2" />
          <circle cx="896" cy="215" r="14" fill="none" stroke={accentHex} strokeWidth="2" />
          <rect x="962" y="365" width="102" height="535" />
          <rect x="1086" y="455" width="86" height="445" />
          <rect x="1194" y="530" width="96" height="370" />
          <rect x="1312" y="590" width="78" height="310" />
        </g>
      </svg>
    </div>
  );
}
