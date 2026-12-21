import type { NextConfig } from "next";

const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return "";
  }
})();

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer"],
  images: {
    // 60 : photos du haut de page (chargement rapide sur mobile) ; 75 : valeur par défaut.
    qualities: [60, 75],
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/sign/**" }]
      : [],
  },
  experimental: {
    serverActions: {
      // Les images sont compressées dans le navigateur ; les vidéos passent par l'upload TUS direct.
      bodySizeLimit: "12mb",
    },
  },
  async headers() {
    // En-têtes de sécurité communs à toutes les pages.
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
    ];
    const privateHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Frame-Options", value: "DENY" },
    ];
    return [
      { source: "/:path*", headers: security },
      ...["/espace-client/:path*", "/espace/:path*", "/admin/:path*", "/connexion/:path*", "/auth/:path*"].map((source) => ({ source, headers: privateHeaders })),
      { source: "/merci", headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] },
    ];
  },
  async redirects() {
    return [
      // Ancienne adresse de production : redirection permanente vers le domaine (les previews ne sont pas concernées).
      { source: "/:path*", has: [{ type: "host", value: "novalien.vercel.app" }], destination: "https://novalien.fr/:path*", statusCode: 301 },
      // Anciennes adresses du site
      { source: "/tarifs", destination: "/services#tarifs", statusCode: 301 },
      // Ancienne adresse de l'espace client (liens des e-mails déjà envoyés, application installée).
      { source: "/espace", destination: "/espace-client", statusCode: 308 },
      { source: "/espace/:path*", destination: "/espace-client/:path*", statusCode: 308 },
    ];
  },
};

export default nextConfig;
