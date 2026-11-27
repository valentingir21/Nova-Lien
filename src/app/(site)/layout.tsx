import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

/** Layout du site vitrine (nav + footer). Les URLs publiques sont inchangées. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteNav />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
