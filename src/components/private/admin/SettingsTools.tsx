"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Plus, RefreshCw } from "lucide-react";
import { addCatalogItem, refreshPublicPrices, regenerateIcsToken } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import a from "./admin.module.css";

function useRun() {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return {
    pending,
    run: (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
      start(async () => {
        const r = await fn();
        toast(r.ok ? ok : (r.error ?? "Action impossible."), r.ok ? undefined : "error");
        router.refresh();
      }),
  };
}

/** URL privée de l'agenda, à copier dans Google Agenda ou Apple Calendrier. */
export function IcsUrl({ url }: { url: string }) {
  const toast = useToast();
  const { pending, run } = useRun();
  const [shown, setShown] = useState(false);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input className={a.input} style={{ flex: "1 1 260px", fontFamily: "monospace", fontSize: 13 }} readOnly value={shown ? url : url.replace(/[a-f0-9]{20,}/, "••••••••••••")} aria-label="Adresse privée de l'agenda" />
        <Button size="sm" variant="secondary" onClick={() => setShown(!shown)}>
          {shown ? "Masquer" : "Afficher"}
        </Button>
        <Button
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            toast("Adresse copiée");
          }}
        >
          <Copy size={15} /> Copier
        </Button>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <a className="nl-btn-inline" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, textDecoration: "none" }} href={url.replace(/^https?:/, "webcal:")}>
          Ouvrir dans l&apos;agenda du téléphone
        </a>
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => confirm("Créer une nouvelle adresse ? L'ancienne cessera de fonctionner partout où elle a été ajoutée.") && run(regenerateIcsToken, "Nouvelle adresse créée")}
        >
          <RefreshCw size={15} /> Régénérer l&apos;adresse
        </Button>
      </div>
    </div>
  );
}

export function CatalogActions() {
  const { pending, run } = useRun();
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => addCatalogItem("forfait"), "Forfait ajouté")}>
        <Plus size={15} /> Ajouter un forfait
      </Button>
      <Button size="sm" disabled={pending} onClick={() => run(refreshPublicPrices, "La page Tarifs du site est à jour")}>
        <RefreshCw size={15} /> Mettre à jour la page Tarifs du site
      </Button>
    </div>
  );
}
