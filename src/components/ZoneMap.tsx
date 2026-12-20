import { MAP_POINTS } from "@/lib/zone";

const FONT = "system-ui, sans-serif";

/** Carte schématique de la zone d'intervention (Dijon et 30 km alentours). */
export default function ZoneMap({ radius = 0 }: { radius?: number }) {
  return (
    <svg
      viewBox="-42 -42 84 84"
      role="img"
      style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", borderRadius: radius || undefined, display: "block", border: "1px solid #e8e4d4", background: "#f7f2e3" }}
      aria-label="Zone d'intervention : Dijon et 30 km alentours"
    >
      <rect x="-42" y="-36" width="90" height="74" fill="#f7f2e3" />

      {/* Rayon de 30 km */}
      <circle cx="0" cy="0" r="30" fill="none" stroke="#8f9e63" strokeWidth="0.3" strokeDasharray="2 2" strokeOpacity="0.4" />
      <text x="22" y="-22" fontSize="1.9" fill="#8f9e63" fontWeight="600" fontFamily={FONT}>rayon 30 km</text>

      {/* Dijon */}
      <circle cx="0" cy="0" r="3.5" fill="rgba(143,158,99,0.2)" />
      <circle cx="0" cy="0" r="2" fill="#8f9e63" />
      <text x="0" y="-4" textAnchor="middle" fontSize="3.2" fontWeight="700" fill="#1c2018" fontFamily={FONT}>Dijon</text>

      {MAP_POINTS.map((p) => {
        const r = p.major ? 1.2 : 0.8;
        const gap = 1.5;
        return (
          <g key={p.name}>
            <circle cx={p.x} cy={p.y} r={r} fill="#6b7a44" />
            <text
              x={p.left ? p.x - gap : p.x + gap}
              y={p.y + (p.dy ?? 0.8)}
              textAnchor={p.left ? "end" : undefined}
              fontSize={p.major ? 1.9 : 1.6}
              fill={p.major ? "#4a4f3f" : "#7a7f6b"}
              fontFamily={FONT}
            >
              {p.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
