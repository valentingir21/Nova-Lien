import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Seules les routes techniques sont bloquées. Les pages privées (/admin, /espace-client,
 * /connexion, /auth) et /merci restent explorables : Google doit pouvoir lire leur
 * « noindex » (balise meta et en-tête X-Robots-Tag), ce qu'il ne ferait pas si
 * robots.txt les bloquait.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
