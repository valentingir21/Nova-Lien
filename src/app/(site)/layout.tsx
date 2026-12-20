import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { BUSINESS, JsonLd } from "@/lib/seo";

/** Layout du site vitrine (nav + footer). Les URLs publiques sont inchangées. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={BUSINESS} />
      <SiteNav />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
