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
    const privateHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Frame-Options", value: "DENY" },
    ];
    return ["/espace/:path*", "/admin/:path*", "/connexion/:path*"].map((source) => ({ source, headers: privateHeaders }));
  },
};

export default nextConfig;
