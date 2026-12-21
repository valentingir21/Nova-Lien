import Link from "next/link";
import { PawPrint } from "lucide-react";
import b from "./Brand.module.css";

/** Logo « NOVA LIEN » : pastille vert sauge avec empreinte + badge « Espace privé ». */
export function Brand({ href = "/espace-client", badge = "Espace privé", compact, tight }: { href?: string; badge?: string | null; compact?: boolean; tight?: boolean }) {
  return (
    <div className={tight ? b.tight : undefined} style={{ display: "flex", alignItems: "center", gap: 12, rowGap: 10, flexWrap: "wrap", minWidth: 0 }}>
      <Link href={href} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "var(--nl-ink)" }} aria-label="NOVA LIEN, accueil de l'espace">
        <span
          aria-hidden="true"
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: "var(--nl-sage)",
            color: "#fbfaf4",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <PawPrint size={20} strokeWidth={1.6} />
        </span>
        {!compact && (
          <span style={{ fontFamily: "var(--nl-font-display)", fontWeight: 700, fontSize: 16, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>NOVA LIEN</span>
        )}
      </Link>
      {badge && (
        <span
          style={{
            padding: "4px 10px",
            borderRadius: 999,
            background: "var(--nl-sage-soft)",
            color: "var(--nl-sage-dark)",
            fontSize: 12,
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}
