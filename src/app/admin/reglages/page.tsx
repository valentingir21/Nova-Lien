import Link from "next/link";
import { BellRing, CalendarSync, CalendarX, Dumbbell, Mail, ShieldCheck, Tags, Trash2 } from "lucide-react";
import { CatalogActions, IcsUrl } from "@/components/private/admin/SettingsTools";
import { appUrl } from "@/lib/url";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { fmtShort, fmtStamp } from "@/lib/domain/dates";
import { Badge, Card, Notice, PageHeader } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, NumberField, TextField, YesNoField } from "@/components/private/fields/AutosaveField";
import a from "@/components/private/admin/admin.module.css";
import { CONTACT_EMAIL } from "@/lib/site";
import { GOOGLE_REVIEW_URL } from "@/lib/seo";

export const metadata = { title: "Réglages" };

export default async function SettingsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: s }, { data: log }] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("notification_log").select("*").order("created_at", { ascending: false }).limit(40),
  ]);
  const years = s?.retention_years ?? 3;
  const limit = new Date();
  limit.setFullYear(limit.getFullYear() - years);
  const { data: toPurge } = await supabase
    .from("clients")
    .select("id, first_name, last_name, archived_at, dogs(id)")
    .not("archived_at", "is", null)
    .lt("archived_at", limit.toISOString())
    .order("archived_at");
  const t = (field: string) => ({ table: "settings", id: "1", field });
  const contactYears = s?.contact_retention_years ?? 3;
  const contactLimit = new Date();
  contactLimit.setFullYear(contactLimit.getFullYear() - contactYears);
  const [{ data: oldContacts }, { data: catalog }, { data: secret }] = await Promise.all([
    supabase.from("contact_requests").select("id, full_name, last_contact_at, status").neq("status", "converted").lt("last_contact_at", contactLimit.toISOString()).order("last_contact_at"),
    supabase.from("service_catalog").select("*").order("position"),
    supabase.from("admin_secrets").select("value").eq("key", "ics_token").maybeSingle(),
  ]);
  const icsUrl = secret?.value ? `${appUrl()}/api/agenda/${secret.value}.ics` : null;

  return (
    <>
      <PageHeader eyebrow="Administration" title="Réglages" />
      <div style={{ display: "grid", gap: 12 }}>
        <Card pad="lg">
          <h2 style={{ fontSize: 18, marginBottom: 14, display: "flex", gap: 8, alignItems: "center" }}>
            <CalendarX size={18} strokeWidth={1.6} /> Rendez-vous et facturation
          </h2>
          <AutosaveScope initialAt={s?.updated_at}>
            <FieldGrid>
              <TextField target={t("cancellation_policy")} label="Conditions d'annulation (affichées au client)" initial={s?.cancellation_policy ?? ""} multiline rows={4} full hint="Texte provisoire à valider par Amandine." />
              <YesNoField target={t("vat_exempt")} label="Franchise en base de TVA" initial={s?.vat_exempt ?? true} />
              <TextField target={t("vat_mention")} label="Mention légale TVA" initial={s?.vat_mention ?? ""} />
              <YesNoField target={t("reminders_enabled")} label="Rappel automatique par e-mail deux jours avant chaque séance" initial={s?.reminders_enabled ?? true} />
              <TextField target={t("admin_notify_email")} label="Adresse qui reçoit les notifications (retours, confirmations)" type="email" initial={s?.admin_notify_email ?? null} hint={`Vide : ${CONTACT_EMAIL}`} />
              <TextField target={t("google_review_url")} label="Lien de votre fiche Google (avis)" type="url" initial={s?.google_review_url || GOOGLE_REVIEW_URL} full />
            </FieldGrid>
          </AutosaveScope>
        </Card>

        <Card pad="lg" id="exercices">
          <h2 style={{ fontSize: 18, marginBottom: 14, display: "flex", gap: 8, alignItems: "center" }}>
            <Dumbbell size={18} strokeWidth={1.6} /> Mes exercices
          </h2>
          <AutosaveScope showStamp={false}>
            <FieldGrid>
              <TextField
                target={t("response_delay_text")}
                label="Délai de réponse affiché au client"
                initial={s?.response_delay_text ?? ""}
                full
                hint="Visible sous « Ça bloque » et « Montrer à Amandine ». Rappelle que ce n'est pas un chat en temps réel."
              />
              <YesNoField target={t("admin_block_email")} label="E-mail immédiat quand un client signale un blocage" initial={s?.admin_block_email ?? true} />
              <YesNoField target={t("admin_digest_enabled")} label="Récapitulatif quotidien des entraînements" initial={s?.admin_digest_enabled ?? true} hint="Un seul e-mail par jour, jamais un e-mail par coche." />
              <NumberField target={t("admin_digest_hour")} label="Heure du récapitulatif (0 à 23)" initial={s?.admin_digest_hour ?? 19} min={0} max={23} />
            </FieldGrid>
          </AutosaveScope>
        </Card>

        <Card pad="lg">
          <h2 style={{ fontSize: 18, marginBottom: 14, display: "flex", gap: 8, alignItems: "center" }}>
            <ShieldCheck size={18} strokeWidth={1.6} /> Comptes et données (RGPD)
          </h2>
          <AutosaveScope showStamp={false}>
            <FieldGrid>
              <YesNoField
                target={t("allow_self_signup")}
                label="Inscription libre des clients"
                initial={s?.allow_self_signup ?? false}
                hint="Désactivée : les comptes sont créés par vous, sur invitation. L'ouverture demande aussi d'activer les inscriptions dans Supabase (voir le rapport)."
              />
              <NumberField target={t("retention_years")} label="Durée de conservation après la fin de l'accompagnement (années)" initial={years} min={1} max={10} hint="Proposition par défaut : 3 ans, à valider." />
              <NumberField
                target={t("contact_retention_years")}
                label="Conservation des demandes de contact sans suite (années)"
                initial={contactYears}
                min={1}
                max={10}
                hint="Après le dernier échange. Proposition : 3 ans, à valider."
              />
            </FieldGrid>
          </AutosaveScope>
          <div style={{ marginTop: 18 }}>
            <p style={{ fontWeight: 650, marginBottom: 8, display: "flex", gap: 8, alignItems: "center" }}>
              <Trash2 size={16} strokeWidth={1.6} /> Dossiers à purger ({(toPurge ?? []).length})
            </p>
            {(toPurge ?? []).length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Aucun dossier archivé depuis plus de {years} ans.</p>
            ) : (
              (toPurge ?? []).map((c) => {
                const dog = (c.dogs as unknown as { id: string }[])[0];
                return (
                  <Link key={c.id} href={dog ? `/admin/dossiers/${dog.id}` : "/admin/dossiers"} className={a.row}>
                    <span className={a.rowMain}>
                      <span className={a.rowTitle} style={{ display: "block" }}>
                        {c.first_name} {c.last_name}
                      </span>
                      <span className={a.rowSub} style={{ display: "block" }}>Archivé le {fmtShort(c.archived_at!)}</span>
                    </span>
                    <Badge tone="warm">À supprimer ou anonymiser</Badge>
                  </Link>
                );
              })
            )}
          </div>
          {(oldContacts ?? []).length > 0 && (
            <div style={{ marginTop: 18 }}>
              <p style={{ fontWeight: 650, marginBottom: 8 }}>Demandes de contact à purger ({(oldContacts ?? []).length})</p>
              {(oldContacts ?? []).map((c) => (
                <Link key={c.id} href={`/admin/demandes/${c.id}`} className={a.row}>
                  <span className={a.rowMain}>
                    <span className={a.rowTitle} style={{ display: "block" }}>
                      {c.full_name}
                    </span>
                    <span className={a.rowSub} style={{ display: "block" }}>Dernier échange le {fmtShort(c.last_contact_at)}</span>
                  </span>
                  <Badge tone="warm">À supprimer</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card pad="lg" id="catalogue">
          <h2 style={{ fontSize: 18, marginBottom: 6, display: "flex", gap: 8, alignItems: "center" }}>
            <Tags size={18} strokeWidth={1.6} /> Catalogue des prestations
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginBottom: 14 }}>
            Une seule source pour les prix : les nouveaux forfaits se créent depuis ce catalogue (prix prérempli, modifiable), et la page Services &amp; tarifs du site le lit.
          </p>
          <div style={{ display: "grid", gap: 10 }}>
            {(catalog ?? []).map((c) => (
              <div key={c.id} className={a.childRow}>
                <div className={a.childHead}>
                  <span>{c.kind === "bilan" ? "Bilan" : c.kind === "seance" ? "Séance à l'unité" : "Forfait"}</span>
                </div>
                <AutosaveScope showStamp={false}>
                  <FieldGrid>
                    <TextField target={{ table: "service_catalog", id: c.id, field: "title" }} label="Intitulé" initial={c.title} />
                    <NumberField target={{ table: "service_catalog", id: c.id, field: "price_cents" }} label="Prix (€)" initial={c.price_cents} euros />
                    {c.kind === "forfait" && (
                      <>
                        <NumberField target={{ table: "service_catalog", id: c.id, field: "sessions_count" }} label="Séances" initial={c.sessions_count} min={1} max={50} />
                        <NumberField target={{ table: "service_catalog", id: c.id, field: "discount_pct" }} label="Remise affichée (%)" initial={c.discount_pct} min={0} max={90} />
                        <YesNoField target={{ table: "service_catalog", id: c.id, field: "highlighted" }} label="Mis en avant sur le site" initial={c.highlighted} />
                      </>
                    )}
                    <YesNoField target={{ table: "service_catalog", id: c.id, field: "active" }} label="Proposé" initial={c.active} />
                    <TextField target={{ table: "service_catalog", id: c.id, field: "description" }} label="Description (site)" initial={c.description} full />
                  </FieldGrid>
                </AutosaveScope>
              </div>
            ))}
            <CatalogActions />
          </div>
        </Card>

        <Card pad="lg" id="agenda">
          <h2 style={{ fontSize: 18, marginBottom: 6, display: "flex", gap: 8, alignItems: "center" }}>
            <CalendarSync size={18} strokeWidth={1.6} /> Mes rendez-vous dans l&apos;agenda de mon téléphone
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginBottom: 14 }}>
            Adresse privée et secrète : ajoutez-la dans Google Agenda (« À partir de l&apos;URL ») ou Apple Calendrier (« Ajouter un abonnement »). Les événements ne
            contiennent que le prénom du client, le nom du chien, le type de séance et le lieu. Mise à jour automatique toutes les heures environ.
          </p>
          {icsUrl ? <IcsUrl url={icsUrl} /> : <p>Adresse indisponible.</p>}
        </Card>

        <Card pad="lg" id="notifications">
          <h2 style={{ fontSize: 18, marginBottom: 14, display: "flex", gap: 8, alignItems: "center" }}>
            <BellRing size={18} strokeWidth={1.6} /> Notifications envoyées
          </h2>
          {!env.resendKey && (
            <div style={{ marginBottom: 14 }}>
              <Notice tone="warn" icon={Mail}>
                La clé Resend n&apos;est pas encore configurée : les e-mails sont journalisés ci-dessous avec le statut « non envoyé » au lieu d&apos;être envoyés.
                Les e-mails de connexion (invitation, mot de passe oublié) passent par Supabase en attendant.
              </Notice>
            </div>
          )}
          {(log ?? []).length === 0 ? (
            <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Aucune notification pour l&apos;instant.</p>
          ) : (
            <div className={a.scrollX}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Destinataire</th>
                    <th>Objet</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {(log ?? []).map((l) => (
                    <tr key={l.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{fmtStamp(l.created_at)}</td>
                      <td>{l.kind}</td>
                      <td>{l.recipient}</td>
                      <td>{l.subject}</td>
                      <td>
                        <Badge tone={l.status === "sent" ? "success" : l.status === "skipped" ? "warm" : "danger"}>
                          {l.status === "sent" ? "Envoyé" : l.status === "skipped" ? "Non envoyé" : "Échec"}
                        </Badge>
                        {l.error && <span style={{ display: "block", fontSize: 12, color: "var(--nl-muted)" }}>{l.error}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
