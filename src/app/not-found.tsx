import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <>
      <SiteNav />
      <main style={{ padding: "120px 24px", textAlign: "center", background: "#fbfaf4" }}>
        <h1 style={{ fontFamily: "var(--font-quicksand), system-ui, sans-serif", fontWeight: 600, fontSize: "clamp(32px, 4vw, 48px)", color: "#1c2018", margin: 0 }}>
          Page introuvable
        </h1>
        <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 17, color: "#4a4f3f", marginTop: 16 }}>
          Cette page n&apos;existe pas ou a été déplacée.
        </p>
        <Link href="/" style={{ display: "inline-block", marginTop: 28, background: "#8f9e63", color: "#fbfaf4", padding: "14px 26px", borderRadius: 999, fontWeight: 600, textDecoration: "none" }}>
          Retour à l&apos;accueil
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
