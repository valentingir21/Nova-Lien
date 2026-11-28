import { AlarmClock, BellRing, Download, FileText, KeyRound, ShieldCheck, Star } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtStamp } from "@/lib/domain/dates";
import { AutosaveScope, YesNoField } from "@/components/private/fields/AutosaveField";
import { ButtonLink, Card, PageHeader } from "@/components/private/ui";
import { DeletionRequest, PasswordForm, TestimonialForm } from "@/components/private/espace/AccountForms";
import { ReminderSettings } from "@/components/private/exercises/ReminderSettings";

export const metadata = { title: "Mon compte" };

function Block({ icon: Icon, title, children }: { icon: typeof BellRing; title: string; children: React.ReactNode }) {
  return (
    <Card pad="lg">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <Icon size={21} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
        <h2 style={{ fontSize: 18 }}>{title}</h2>
      </div>
      {children}
    </Card>
  );
}

export default async function ComptePage() {
  const { client, duo, readOnly, viewer } = await getEspaceContext();
  const supabase = await createClient();
  const [{ data: prefs }, { data: settings }, { data: testimonials }, { data: reminder }] = await Promise.all([
    supabase.from("client_preferences").select("notify_email, rgpd_consent_at, rgpd_consent_version").eq("client_id", client.id).maybeSingle(),
    supabase.from("settings").select("google_review_url").eq("id", 1).maybeSingle(),
    supabase.from("testimonials").select("id").eq("client_id", client.id).limit(1),
    supabase.from("reminder_preferences").select("enabled, at_time, weekdays, via_push, via_email").eq("client_id", client.id).maybeSingle(),
  ]);

  return (
    <>
      <PageHeader eyebrow="Réglages" title="Mon compte" lead={readOnly ? undefined : `Connecté(e) avec ${viewer.email}`} />
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
        <Block icon={BellRing} title="Mes notifications">
          <AutosaveScope readOnly={readOnly} showStamp={false}>
            <YesNoField
              target={{ table: "client_preferences", id: client.id, field: "notify_email" }}
              initial={prefs?.notify_email ?? true}
              label="Recevoir les e-mails (compte rendu disponible, rendez-vous à confirmer, rappel deux jours avant)"
              labels={["Oui", "Non"]}
            />
          </AutosaveScope>
          <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginTop: 12 }}>Notifications par SMS : bientôt disponibles.</p>
        </Block>

        <Block icon={AlarmClock} title="Rappel d'entraînement">
          <ReminderSettings
            initial={reminder ?? { enabled: false, at_time: "18:00", weekdays: [1, 2, 3, 4, 5, 6, 7], via_push: true, via_email: false }}
            readOnly={readOnly}
            vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null}
          />
        </Block>

        <Block icon={KeyRound} title="Mot de passe">
          <PasswordForm readOnly={readOnly} />
        </Block>

        <Block icon={Star} title="Laisser un avis">
          <p style={{ fontSize: 14.5, color: "var(--nl-body)", marginBottom: 14 }}>
            Votre expérience peut aider d&apos;autres duos à franchir le pas. C&apos;est facultatif, et toujours apprécié.
          </p>
          <TestimonialForm readOnly={readOnly} defaultName={client.first_name} dogId={duo.id} googleUrl={settings?.google_review_url ?? null} already={(testimonials ?? []).length > 0} />
        </Block>

        <Block icon={ShieldCheck} title="Mes données">
          <p style={{ fontSize: 14.5, color: "var(--nl-body)", lineHeight: 1.6 }}>
            {prefs?.rgpd_consent_at
              ? `Vous avez accepté l'utilisation de vos données pour le suivi le ${fmtStamp(prefs.rgpd_consent_at)} (version ${prefs.rgpd_consent_version}).`
              : "Consentement non encore enregistré."}{" "}
            Vous pouvez à tout moment télécharger vos données ou demander leur suppression.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0 18px" }}>
            <ButtonLink href="/api/espace/export" variant="secondary" download="">
              <Download size={16} strokeWidth={1.6} /> Télécharger mes données (JSON)
            </ButtonLink>
            <ButtonLink href={`/api/pdf/duo/${duo.id}`} variant="secondary" target="_blank">
              <FileText size={16} strokeWidth={1.6} /> Fiche du duo (PDF)
            </ButtonLink>
            <ButtonLink href="/confidentialite" variant="ghost" target="_blank">
              Politique de confidentialité
            </ButtonLink>
          </div>
          <DeletionRequest readOnly={readOnly} />
        </Block>
      </div>
    </>
  );
}
