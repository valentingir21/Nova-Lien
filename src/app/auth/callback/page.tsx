"use client";

import { useEffect, useState } from "react";
import { getBrowserClient } from "@/lib/supabase/browser";

/**
 * Finalise une connexion arrivée par un lien au format implicite
 * (e-mails par défaut de Supabase Auth, ex. invitation) : jetons dans le fragment #.
 */
export default function AuthCallback() {
  const [message, setMessage] = useState("Connexion en cours…");
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const params = new URLSearchParams(window.location.search);
    const rawNext = params.get("next") ?? "/espace";
    const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/espace";
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (hash.get("error")) {
      window.location.replace("/connexion?erreur=lien");
      return;
    }
    if (!access_token || !refresh_token) {
      setMessage("Ce lien n'est plus valide.");
      window.location.replace("/connexion?erreur=lien");
      return;
    }
    getBrowserClient()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => window.location.replace(error ? "/connexion?erreur=lien" : next));
  }, []);
  return (
    <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "#fbfaf4", fontFamily: "var(--font-manrope), system-ui, sans-serif", color: "#4a4f3f" }}>
      <p>{message}</p>
    </main>
  );
}
