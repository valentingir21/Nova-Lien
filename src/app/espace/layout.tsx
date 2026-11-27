import type { Metadata, Viewport } from "next";
import "@/components/private/private.css";
import { ToastProvider } from "@/components/private/ui/Toast";
import { PwaRegister } from "@/components/private/shell/PwaRegister";

export const metadata: Metadata = {
  title: { default: "Mon espace", template: "%s · Mon espace NOVA LIEN" },
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "NOVA LIEN", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#8f9e63",
  viewportFit: "cover",
};

export default function EspaceRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="nl-private">
      <PwaRegister />
      <ToastProvider>{children}</ToastProvider>
    </div>
  );
}
