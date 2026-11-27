/** Anneau de progression (séances réalisées sur le total). */
export function Ring({ done, total, size = 132 }: { done: number; total: number; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? Math.min(1, done / total) : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`${done} séances réalisées sur ${total}`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--nl-sage-mist)" strokeWidth="10" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="var(--nl-sage)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${c * ratio} ${c}`}
        transform="rotate(-90 60 60)"
        style={{ transition: "stroke-dasharray 0.8s cubic-bezier(0.22,1,0.36,1)" }}
      />
      <text x="60" y="58" textAnchor="middle" style={{ fontFamily: "var(--nl-font-display)", fontWeight: 700, fontSize: 28, fill: "var(--nl-ink)" }}>
        {done}/{total}
      </text>
      <text x="60" y="78" textAnchor="middle" style={{ fontSize: 11, fill: "var(--nl-muted)", fontWeight: 600 }}>
        séances
      </text>
    </svg>
  );
}
