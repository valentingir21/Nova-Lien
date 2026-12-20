import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, UserPlus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtStamp } from "@/lib/domain/dates";
import { Badge, ButtonLink, Card, Notice } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, SelectField, TextField } from "@/components/private/fields/AutosaveField";
import { convertContactRequest } from "@/app/admin/actions";
import { CONTACT_STATUS } from "@/lib/admin/contact";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Demande de contact" };

const SERVICES: Record<string, string> = { chiot: "Éducation chiot", "pre-adoption": "Pré-adoption", reeducation: "Rééducation comportementale", "renforcement-lien": "Renforcement du lien", autre: "Autre" };
const MOMENT: Record<string, string> = { morning: "matin", afternoon: "après-midi", evening: "soir" };

export default async function DemandePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  await requireAdmin();
  const [{ id }, { erreur }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: c } = await supabase.from("contact_requests").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  // Ouvrir une nouvelle demande la passe « en cours ».
  if (c.status === "new") await supabase.from("contact_requests").update({ status: "in_progress" }).eq("id", id);
  const st = CONTACT_STATUS[(c.status === "new" ? "in_progress" : c.status) as keyof typeof CONTACT_STATUS];
  const tel = c.phone?.replace(/[^\d+]/g, "");
  const avail = (c.availability as { date: string; timeOfDay: string }[]) ?? [];
  return (
    <>
      <ButtonLink href="/admin/demandes" variant="ghost" size="sm">
        <ArrowLeft size={16} /> Demandes
      </ButtonLink>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-end", margin: "10px 0 16px" }}>
        <div>
          <p className={a.vueTitle}>Demande du {fmtStamp(c.created_at)}</p>
          <h1 style={{ fontSize: "clamp(24px, 3vw, 32px)" }}>
            {c.full_name}
            {c.dog_name ? ` et ${c.dog_name}` : ""}
          </h1>
          <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Badge tone={st.t} dot>
              {st.l}
            </Badge>
            {c.email_status !== "sent" && <Badge tone="neutral">E-mail de notification non envoyé (Resend)</Badge>}
          </div>
        </div>
        <div className={a.contactRow}>
          {tel && (
            <ButtonLink href={`tel:${tel}`} variant="secondary">
              <Phone size={16} /> Appeler
            </ButtonLink>
          )}
          {c.email && (
            <ButtonLink href={`mailto:${c.email}?subject=${encodeURIComponent("Votre demande auprès de NOVA LIEN")}`} variant="secondary">
              <Mail size={16} /> Répondre
            </ButtonLink>
          )}
          {c.dog_id ? (
            <ButtonLink href={`/admin/dossiers/${c.dog_id}`}>Ouvrir le dossier</ButtonLink>
          ) : (
            <form action={convertContactRequest.bind(null, c.id)}>
              <button type="submit" className={a.primaryAction}>
                <UserPlus size={16} /> Créer le dossier
              </button>
            </form>
          )}
        </div>
      </header>
      {erreur && (
        <div style={{ marginBottom: 12 }}>
          <Notice tone="warn">{erreur}</Notice>
        </div>
      )}
      <div className={a.vueGrid}>
        <Card>
          <p className={a.vueTitle}>Coordonnées</p>
          <p>{c.email}</p>
          <p>{c.phone}</p>
          <p>{c.address}</p>
        </Card>
        <Card tone="cream">
          <p className={a.vueTitle}>Le chien</p>
          <p style={{ fontWeight: 650 }}>{c.dog_name}</p>
          <p>{[c.dog_breed, c.dog_age, c.dog_sex === "male" ? "mâle" : c.dog_sex === "female" ? "femelle" : null, c.dog_neutered ? "stérilisé(e) / castré" : c.dog_neutered === false ? "non stérilisé(e) / castré" : null].filter(Boolean).join(", ")}</p>
          {c.services.length > 0 && <p style={{ marginTop: 6 }}>Intéressé(e) par : {c.services.map((s) => SERVICES[s] ?? s).join(", ")}</p>}
        </Card>
        <Card>
          <p className={a.vueTitle}>Disponibilités</p>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
            {avail.map((x, i) => (
              <li key={i}>
                {x.date} ({MOMENT[x.timeOfDay] ?? x.timeOfDay})
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card style={{ marginTop: 12 }}>
        <p className={a.vueTitle}>Le message</p>
        <p className="nl-prose">{c.message}</p>
      </Card>
      <Card style={{ marginTop: 12 }}>
        <AutosaveScope initialAt={c.updated_at}>
          <FieldGrid>
            <SelectField
              target={{ table: "contact_requests", id: c.id, field: "status" }}
              label="Statut"
              initial={c.status === "new" ? "in_progress" : c.status}
              options={Object.entries(CONTACT_STATUS).map(([value, v]) => ({ value, label: v.l }))}
            />
            <TextField target={{ table: "contact_requests", id: c.id, field: "notes" }} label="Notes (appel, suite donnée…)" initial={c.notes} multiline rows={3} full dictation />
          </FieldGrid>
        </AutosaveScope>
      </Card>
    </>
  );
}
