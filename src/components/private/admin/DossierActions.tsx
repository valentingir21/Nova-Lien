"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Copy, Mail, Send, Trash2, Camera } from "lucide-react";
import { archiveDossier, deleteClientCompletely, inviteClient, setDogPhoto } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import { Uploader } from "@/components/private/media/Uploader";
import f from "@/components/private/fields/fields.module.css";

export function InviteButton({ clientId, dogId, invited, active, hasEmail }: { clientId: string; dogId: string; invited: boolean; active: boolean; hasEmail: boolean }) {
  const [pending, start] = useTransition();
  const [link, setLink] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();
  if (active) return null;
  return (
    <>
      <Button
        variant={invited ? "secondary" : "primary"}
        disabled={pending || !hasEmail}
        title={hasEmail ? undefined : "Ajoutez d'abord l'e-mail du client dans la fiche"}
        onClick={() =>
          start(async () => {
            const r = await inviteClient(clientId, dogId);
            if (!r.ok) return toast(r.error, "error");
            if (r.via === "skipped" && r.link) {
              setLink(r.link);
              toast("E-mail non envoyé (Resend non configuré) : copiez le lien.", "info");
            } else toast(r.via === "supabase" ? "Invitation envoyée (e-mail Supabase par défaut)." : "Invitation envoyée.");
            router.refresh();
          })
        }
      >
        {invited ? <Send size={16} strokeWidth={1.6} /> : <Mail size={16} strokeWidth={1.6} />}
        {pending ? "Envoi…" : invited ? "Renvoyer l'invitation" : "Inviter"}
      </Button>
      {link && (
        <Button
          variant="ghost"
          onClick={() => {
            void navigator.clipboard.writeText(link);
            toast("Lien copié.");
          }}
        >
          <Copy size={16} /> Copier le lien d&apos;invitation
        </Button>
      )}
    </>
  );
}

export function ArchiveButton({ dogId, archived }: { dogId: string; archived: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      disabled={pending}
      onClick={() => {
        if (!archived && !confirm("Archiver ce dossier ? Le client garde l'accès en lecture, le dossier sort de la liste active.")) return;
        start(async () => {
          const r = await archiveDossier(dogId, !archived);
          toast(r.ok ? (archived ? "Dossier réactivé." : "Dossier archivé.") : r.error, r.ok ? "success" : "error");
          router.refresh();
        });
      }}
    >
      {archived ? <ArchiveRestore size={16} /> : <Archive size={16} />} {archived ? "Réactiver" : "Archiver"}
    </Button>
  );
}

export function DangerZone({ clientId, fullName }: { clientId: string; fullName: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div style={{ border: "1px solid #ecd2ca", background: "#fcf5f2", borderRadius: 20, padding: 20 }}>
      <p style={{ fontWeight: 700, color: "var(--nl-danger)" }}>Supprimer définitivement le dossier</p>
      <p style={{ fontSize: 14, color: "var(--nl-body)", marginTop: 6, lineHeight: 1.55 }}>
        Suppression RGPD sur demande du client : toutes les données (fiche, chiens, comptes rendus, notes, médias, compte de connexion) sont effacées sans
        retour possible. Pensez à exporter les données avant si le client les a demandées.
      </p>
      {!open ? (
        <Button variant="danger" style={{ marginTop: 12 }} onClick={() => setOpen(true)}>
          <Trash2 size={16} /> Supprimer le dossier…
        </Button>
      ) : (
        <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
          <div className={f.field}>
            <label className={f.label} htmlFor="confirm-name">
              Pour confirmer, tapez « {fullName} »
            </label>
            <input id="confirm-name" className={f.input} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
          {error && <p style={{ color: "var(--nl-danger)", fontSize: 14 }}>{error}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              variant="danger"
              disabled={pending || typed.trim().toLowerCase() !== fullName.trim().toLowerCase()}
              onClick={() =>
                start(async () => {
                  if (!confirm("Dernière confirmation : supprimer définitivement ce dossier ?")) return;
                  const r = await deleteClientCompletely(clientId, typed);
                  if (r && !r.ok) setError(r.error);
                })
              }
            >
              {pending ? "Suppression…" : "Supprimer définitivement"}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function PhotoChanger({ dogId }: { dogId: string }) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const router = useRouter();
  return open ? (
    <div style={{ marginTop: 10, maxWidth: 420 }}>
      <Uploader
        bucket="dog-photos"
        prefix={dogId}
        accept="image/*"
        multiple={false}
        capture
        compact
        label="Nouvelle photo"
        onUploaded={async (u) => {
          const r = await setDogPhoto(dogId, u.path);
          if (!r.ok) toast(r.error, "error");
          else toast("Photo mise à jour.");
          setOpen(false);
          router.refresh();
        }}
      />
    </div>
  ) : (
    <button type="button" onClick={() => setOpen(true)} style={{ border: 0, background: "none", color: "var(--nl-sage-deep)", fontWeight: 600, fontSize: 13, cursor: "pointer", display: "inline-flex", gap: 6, alignItems: "center", padding: "6px 0" }}>
      <Camera size={14} /> Changer la photo
    </button>
  );
}
