import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1.0 },
    { path: "/services", priority: 0.9 },
    { path: "/a-propos", priority: 0.8 },
    { path: "/faq", priority: 0.7 },
    { path: "/contact", priority: 0.9 },
  ];
  return pages.map((p) => ({
    url: `${SITE_URL}${p.path === "/" ? "/" : p.path}`,
    changeFrequency: "monthly",
    priority: p.priority,
  }));
}
