import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BookOpenText,
  CalendarDays,
  Dog,
  Dumbbell,
  Download,
  Eye,
  FileText,
  History,
  House,
  Images,
  Info,
  ListChecks,
  Lock,
  NotebookPen,
  Plus,
  Sprout,
  Target,
  UserRound,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrl, signedUrls, videoEmbed } from "@/lib/storage";
import { env } from "@/lib/env";
import { fmtHour, fmtLong, fmtShort, fmtStamp } from "@/lib/domain/dates";
import { numberSessions, packageProgress } from "@/lib/domain/progress";
import { DOG_SECTIONS, OWNER_SECTIONS, readValue } from "@/lib/schemas/duoSections";
import { APPOINTMENT_STATUS, APPOINTMENT_TYPES, labelOf, PAYMENT_METHODS, STATUS_TONE } from "@/lib/schemas/options";
import { FIELD_LABELS, showValue, TABLE_LABELS } from "@/lib/admin/history";
import { Badge, ButtonLink, Card, Collapsible, EmptyState, Gauge, Notice } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, NumberField, SelectField, TextField, YesNoField } from "@/components/private/fields/AutosaveField";
import { SectionFields } from "@/components/private/admin/SectionFields";
import { ProblemsTable } from "@/components/private/admin/ProblemsTable";
import { ArchiveButton, DangerZone, InviteButton, PhotoChanger } from "@/components/private/admin/DossierActions";
import { AddPackage, DeleteButton } from "@/components/private/admin/PackageTools";
import { AppointmentForm } from "@/components/private/admin/AppointmentForm";
import { MediaManager } from "@/components/private/admin/MediaManager";
import { ExercisesTab } from "@/components/private/admin/ExercisesTab";
import { ObjectivesForm } from "@/components/private/espace/ObjectivesForm";
import type { ViewItem } from "@/components/private/media/Viewer";
import { createBlankReport, openReportForAppointment, startPreview } from "../../actions";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Dossier" };

const TABS = [
  { id: "fiche", l: "Fiche du duo", i: Dog },
  { id: "forfaits", l: "Forfaits", i: Wallet },
  { id: "rendez-vous", l: "Rendez-vous", i: CalendarDays },
  { id: "comptes-rendus", l: "Comptes rendus", i: BookOpenText },
  { id: "exercices", l: "Exercices", i: Dumbbell },
  { id: "medias", l: "Photos et vidéos", i: Images },
  { id: "historique", l: "Historique", i: History },
];
const sectionIcons: Record<string, typeof Dog> = { informations: Dog, developpement: Sprout, regles: House, besoins: Activity, bases: ListChecks, proprietaire: UserRound, foyer: House };

const OBS_FIELDS: [string, string][] = [
  ["dog_attitude", "Attitude du chien"],
  ["human_attitude", "Attitude de l'humain"],
  ["human_personality", "Personnalité de l'humain"],
  ["expectations", "Attentes de l'humain"],
  ["emotional_state", "État émotionnel"],
  ["priorities", "Priorités"],
  ["hypotheses", "Hypothèses"],
  ["attention_points", "Points d'attention"],
  ["feeling", "Ressenti sur le duo"],
];

export default async function DossierPage({ params, searchParams }: { params: Promise<{ dogId: string }>; searchParams: Promise<{ onglet?: string }> }) {
  await requireAdmin();
  const [{ dogId }, { onglet = "fiche" }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: dog } = await supabase.from("dogs").select("*").eq("id", dogId).maybeSingle();
  if (!dog) notFound();
  const [{ data: client }, { data: prefs }, { data: profile }, photo] = await Promise.all([
    supabase.from("clients").select("*").eq("id", dog.client_id).single(),
    supabase.from("client_preferences").select("*").eq("client_id", dog.client_id).maybeSingle(),
    supabase.from("profiles").select("id").eq("client_id", dog.client_id).maybeSingle(),
    signedUrl(supabase, "dog-photos", dog.photo_path),
  ]);
  if (!client) notFound();
  const fullName = `${client.first_name} ${client.last_name}`.trim();
  const status = dog.archived_at || client.archived_at ? "archived" : client.activated_at ? "active" : client.invited_at ? "invited" : "not_invited";
  const statusLabel = {
    archived: { l: "Archivé", t: "neutral" as const },
    active: { l: "Actif", t: "success" as const },
    invited: { l: `Invitation envoyée le ${client.invited_at ? fmtShort(client.invited_at) : ""}`, t: "warm" as const },
    not_invited: { l: "Pas encore invité", t: "neutral" as const },
  }[status];
  const tab = TABS.some((t) => t.id === onglet) ? onglet : "fiche";
  const names = async (ids: (string | null)[]) => {
    const uniq = [...new Set(ids.filter(Boolean) as string[])];
    const out = new Map<string, string>();
    for (const id of uniq) {
      const { data } = await supabase.rpc("profile_name", { uid: id });
      if (data) out.set(id, data);
    }
    return out;
  };

  return (
    <>
      <div style={{ marginBottom: 10 }}>
        <ButtonLink href="/admin/dossiers" variant="ghost" size="sm">
          <ArrowLeft size={16} /> Dossiers
        </ButtonLink>
      </div>
      <header className={a.dossierHead}>
        <div>
          <span className={a.bigPhoto}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photo ? <img src={photo} alt={`Photo de ${dog.name}`} /> : <Dog size={40} strokeWidth={1.2} />}
          </span>
        </div>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: "clamp(26px, 3.5vw, 34px)", lineHeight: 1.1 }}>
            {dog.name} <span style={{ color: "var(--nl-muted)", fontWeight: 500 }}>& {fullName}</span>
          </h1>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <Badge tone={statusLabel.t} dot>
              {statusLabel.l}
            </Badge>
            {prefs?.rgpd_consent_at && <Badge tone="sage">Consentement RGPD le {fmtShort(prefs.rgpd_consent_at)}</Badge>}
            {prefs && <Badge tone="neutral">{prefs.notify_email ? "Notifications e-mail activées" : "Notifications e-mail désactivées"}</Badge>}
          </div>
          <PhotoChanger dogId={dog.id} />
        </div>
        <div className={a.dossierActions}>
          <InviteButton clientId={client.id} dogId={dog.id} invited={!!client.invited_at} active={!!client.activated_at} hasEmail={!!client.email} />
          {profile && (
            <form action={startPreview.bind(null, dog.id)}>
              <button type="submit" className="nl-btn-inline" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Eye size={16} /> Voir comme le client
              </button>
            </form>
          )}
          <ButtonLink href={`/api/pdf/duo/${dog.id}?version=admin`} variant="ghost" target="_blank">
            <FileText size={16} /> PDF
          </ButtonLink>
          <ButtonLink href={`/api/admin/export/${client.id}`} variant="ghost" download="">
            <Download size={16} /> Export
          </ButtonLink>
          <ArchiveButton dogId={dog.id} archived={!!dog.archived_at} />
        </div>
      </header>

      <nav className={a.tabs} aria-label="Sections du dossier">
        {TABS.map((t) => (
          <Link key={t.id} href={`?onglet=${t.id}`} scroll={false} className={`${a.tabLink} ${tab === t.id ? a.tabOn : ""}`} aria-current={tab === t.id ? "page" : undefined}>
            <t.i size={16} strokeWidth={1.6} /> {t.l}
          </Link>
        ))}
      </nav>

      {tab === "fiche" && (await FicheTab())}
      {tab === "forfaits" && (await ForfaitsTab())}
      {tab === "rendez-vous" && (await RdvTab())}
      {tab === "comptes-rendus" && (await ReportsTab())}
      {tab === "exercices" && <ExercisesTab supabase={supabase} dogId={dogId} dogName={dog.name} household={dog.household_members ?? []} />}
      {tab === "medias" && (await MediasTab())}
      {tab === "historique" && (await HistoryTab())}
    </>
  );

  /* ------------------------------------------------------------------ */
  async function FicheTab() {
    const [{ data: problems }, { data: objectives }, { data: notes }] = await Promise.all([
      supabase.from("duo_problems").select("id, problem, since, situations, actions_taken, mental_load, duo_problem_private(human_attitude, visible_to_client)").eq("dog_id", dogId).order("position"),
      supabase.from("duo_objectives").select("*").eq("dog_id", dogId).maybeSingle(),
      supabase.from("private_notes").select("*").eq("dog_id", dogId).maybeSingle(),
    ]);
    const nm = await names([client!.updated_by, dog!.updated_by, objectives?.updated_by ?? null, notes?.updated_by ?? null]);
    const vals = (row: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.map((k) => [k, readValue(row, k)]));
    const obs = (notes?.observations ?? {}) as Record<string, string | null>;
    return (
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 0 }}>
        <h2 style={{ fontSize: 18, margin: "4px 0 12px" }}>Le propriétaire</h2>
        {OWNER_SECTIONS.map((sec, i) => (
          <Collapsible key={sec.id} title={sec.title} icon={sectionIcons[sec.id]} defaultOpen={i === 0}>
            <SectionFields
              table="clients"
              id={client!.id}
              fields={sec.fields}
              values={vals(client as unknown as Record<string, unknown>, sec.fields.map((f) => f.key))}
              stampAt={client!.updated_at}
              stampBy={nm.get(client!.updated_by ?? "") ?? null}
            />
          </Collapsible>
        ))}

        <h2 style={{ fontSize: 18, margin: "28px 0 12px" }}>Carte d&apos;identité de {dog!.name}</h2>
        {DOG_SECTIONS.map((sec, i) => (
          <Collapsible key={sec.id} title={sec.title} hint={sec.hint} icon={sectionIcons[sec.id]} defaultOpen={i === 0}>
            <SectionFields
              table="dogs"
              id={dog!.id}
              fields={sec.fields}
              values={vals(dog as unknown as Record<string, unknown>, sec.fields.map((f) => f.key))}
              stampAt={dog!.updated_at}
              stampBy={nm.get(dog!.updated_by ?? "") ?? null}
            />
          </Collapsible>
        ))}

        <h2 style={{ fontSize: 18, margin: "28px 0 12px" }}>Les problématiques</h2>
        <Card>
          <AutosaveScope showStamp={false}>
            <YesNoField target={{ table: "dogs", id: dog!.id, field: "vet_check_needed" }} label="Besoin de passer par le vétérinaire avant de commencer ?" initial={dog!.vet_check_needed} />
          </AutosaveScope>
          <div style={{ marginTop: 16 }}>
            <ProblemsTable
              dogId={dog!.id}
              rows={(problems ?? []).map(({ duo_problem_private: pv, ...p }) => {
                const priv = (Array.isArray(pv) ? pv[0] : pv) as { human_attitude: string | null; visible_to_client: boolean } | null;
                return { ...p, human_attitude: priv?.human_attitude ?? null, attitude_visible: priv?.visible_to_client ?? false };
              })}
            />
          </div>
        </Card>

        <h2 style={{ fontSize: 18, margin: "28px 0 12px", display: "flex", gap: 8, alignItems: "center" }}>
          <Target size={18} strokeWidth={1.6} /> Les objectifs
        </h2>
        <Card>
          <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginBottom: 14 }}>Section co-rédigée : le client peut aussi la compléter depuis son espace.</p>
          <ObjectivesForm dogId={dog!.id} initial={objectives} stampBy={nm.get(objectives?.updated_by ?? "") ?? null} readOnly={false} voice="admin" />
        </Card>

        <div className={a.lock} style={{ marginTop: 28 }}>
          <div className={a.lockHead}>
            <Lock size={20} strokeWidth={1.6} />
            <h3>Notes privées</h3>
            <Badge tone="lock">Invisible pour le client</Badge>
          </div>
          <div style={{ marginBottom: 14 }}>
            <Notice tone="lock" icon={Info}>
              Ces notes ne sont jamais affichées au client dans l&apos;application. En revanche, au titre du droit d&apos;accès (RGPD), le client peut en demander
              communication : rédigez-les de façon factuelle et professionnelle.
            </Notice>
          </div>
          <AutosaveScope initialAt={notes?.updated_at ?? null} initialBy={nm.get(notes?.updated_by ?? "") ?? null}>
            <FieldGrid>
              {OBS_FIELDS.map(([k, l]) => (
                <TextField key={k} target={{ table: "private_notes", id: dog!.id, field: `observations.${k}` }} label={l} initial={obs[k] ?? null} multiline rows={2} />
              ))}
              <TextField target={{ table: "private_notes", id: dog!.id, field: "free_text" }} label="Texte libre" initial={notes?.free_text ?? null} multiline rows={5} full />
            </FieldGrid>
          </AutosaveScope>
        </div>

        <div style={{ marginTop: 28 }}>
          <DangerZone clientId={client!.id} fullName={fullName} />
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  async function ForfaitsTab() {
    const [{ data: packages }, { data: appts }, { data: settings }] = await Promise.all([
      supabase.from("packages").select("*").eq("dog_id", dogId).order("purchase_date", { ascending: false }),
      supabase.from("appointments").select("id, package_id, starts_at, status").eq("dog_id", dogId),
      supabase.from("settings").select("vat_exempt, vat_mention").eq("id", 1).single(),
    ]);
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <Card tone="cream">
          <p style={{ fontWeight: 650, marginBottom: 10 }}>Ajouter un forfait</p>
          <AddPackage dogId={dogId} />
        </Card>
        {(packages ?? []).length === 0 && <EmptyState icon={Wallet} title="Aucun forfait" text="Ajoutez le forfait choisi par le client : la progression s'affichera dans son espace." />}
        {(packages ?? []).map((p) => {
          const prog = packageProgress(p, appts ?? []);
          return (
            <Card key={p.id} pad="lg">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 240px" }}>
                  <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginBottom: 6 }}>
                    {prog.done} réalisée{prog.done > 1 ? "s" : ""}, {prog.planned} planifiée{prog.planned > 1 ? "s" : ""}, {prog.remaining} restante{prog.remaining > 1 ? "s" : ""}
                  </p>
                  <Gauge value={prog.ratio} />
                </div>
                <DeleteButton table="packages" id={p.id} path={`/admin/dossiers/${dogId}`} label="Supprimer" confirmText="Supprimer ce forfait ? Les rendez-vous associés seront conservés." />
              </div>
              <AutosaveScope initialAt={p.updated_at}>
                <FieldGrid>
                  <TextField target={{ table: "packages", id: p.id, field: "title" }} label="Intitulé du forfait" initial={p.title} full />
                  <TextField target={{ table: "packages", id: p.id, field: "purchase_date" }} label="Date d'achat" type="date" initial={p.purchase_date} />
                  <NumberField target={{ table: "packages", id: p.id, field: "sessions_count" }} label="Nombre de séances achetées" initial={p.sessions_count} min={1} max={50} />
                  <NumberField target={{ table: "packages", id: p.id, field: "amount_cents" }} label="Montant total (€)" initial={p.amount_cents} euros />
                  <SelectField target={{ table: "packages", id: p.id, field: "payment_method" }} label="Mode de paiement" initial={p.payment_method} options={PAYMENT_METHODS} />
                  <TextField target={{ table: "packages", id: p.id, field: "notes" }} label="Notes (visibles seulement par vous)" initial={p.notes} multiline rows={2} full />
                </FieldGrid>
              </AutosaveScope>
            </Card>
          );
        })}
        {settings?.vat_exempt && <p style={{ fontSize: 13, color: "var(--nl-muted)" }}>Mention affichée au client : {settings.vat_mention}</p>}
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  async function RdvTab() {
    const [{ data: appts }, { data: packages }, { data: places }, { data: reports }] = await Promise.all([
      supabase.from("appointments").select("*").eq("dog_id", dogId).order("starts_at", { ascending: false }),
      supabase.from("packages").select("id, title, sessions_count").eq("dog_id", dogId).order("purchase_date", { ascending: false }),
      supabase.from("places").select("id, name, kind").is("archived_at", null).order("name"),
      supabase.from("session_reports").select("id, appointment_id, status").eq("dog_id", dogId),
    ]);
    const numbers = new Map<string, string>();
    for (const p of packages ?? []) for (const [id, n] of numberSessions(appts ?? [], p.id)) numbers.set(id, `${n}/${p.sessions_count}`);
    const reportOf = new Map((reports ?? []).filter((r) => r.appointment_id).map((r) => [r.appointment_id!, r]));
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <Collapsible title="Nouveau rendez-vous" icon={Plus}>
          <AppointmentForm fixedDogId={dogId} dogs={[{ id: dogId, label: dog!.name, packages: packages ?? [] }]} places={places ?? []} />
        </Collapsible>
        {(appts ?? []).length === 0 && <EmptyState icon={CalendarDays} title="Aucun rendez-vous" text="Créez le premier rendez-vous ci-dessus." />}
        {(appts ?? []).map((ap) => {
          const rep = reportOf.get(ap.id);
          return (
            <Card key={ap.id}>
              <div style={{ display: "flex", gap: 12, justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
                <div>
                  <p style={{ fontWeight: 650 }}>
                    {fmtLong(ap.starts_at)} à {fmtHour(ap.starts_at)}
                  </p>
                  <p style={{ fontSize: 13.5, color: "var(--nl-muted)" }}>
                    {labelOf(APPOINTMENT_TYPES, ap.type)}
                    {numbers.get(ap.id) ? ` · séance ${numbers.get(ap.id)}` : ""}
                    {ap.place_label ? ` · ${ap.place_label}` : ""}
                    {ap.confirmed_at ? ` · confirmé le ${fmtShort(ap.confirmed_at)}` : ""}
                    {ap.reminder_sent_at ? " · rappel J-2 envoyé" : ""}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Badge tone={STATUS_TONE[ap.status]}>{labelOf(APPOINTMENT_STATUS, ap.status)}</Badge>
                  {rep ? (
                    <ButtonLink href={`/admin/comptes-rendus/${rep.id}`} variant="secondary" size="sm">
                      <NotebookPen size={14} /> {rep.status === "draft" ? "Brouillon" : "Compte rendu"}
                    </ButtonLink>
                  ) : ap.starts_at <= new Date().toISOString() && ap.status !== "cancelled" ? (
                    <form action={openReportForAppointment.bind(null, ap.id)}>
                      <button type="submit" className="nl-btn-inline">
                        Rédiger le compte rendu
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
              <details style={{ marginTop: 10 }}>
                <summary style={{ cursor: "pointer", fontSize: 13.5, fontWeight: 600, color: "var(--nl-sage-deep)" }}>Modifier</summary>
                <div style={{ marginTop: 12 }}>
                  <AutosaveScope initialAt={ap.updated_at}>
                    <FieldGrid>
                      <SelectField target={{ table: "appointments", id: ap.id, field: "status" }} label="Statut" initial={ap.status} options={APPOINTMENT_STATUS} allowEmpty={false} />
                      <SelectField target={{ table: "appointments", id: ap.id, field: "type" }} label="Type" initial={ap.type} options={APPOINTMENT_TYPES} allowEmpty={false} />
                      <SelectField target={{ table: "appointments", id: ap.id, field: "package_id" }} label="Forfait" initial={ap.package_id} options={(packages ?? []).map((p) => ({ value: p.id, label: p.title }))} />
                      <NumberField target={{ table: "appointments", id: ap.id, field: "duration_min" }} label="Durée (minutes)" initial={ap.duration_min} min={15} max={480} />
                      <TextField target={{ table: "appointments", id: ap.id, field: "place_label" }} label="Lieu" initial={ap.place_label} />
                      <TextField target={{ table: "appointments", id: ap.id, field: "place_address" }} label="Adresse" initial={ap.place_address} />
                      <TextField target={{ table: "appointments", id: ap.id, field: "gps_url" }} label="Lien GPS" type="url" initial={ap.gps_url} />
                      <TextField target={{ table: "appointments", id: ap.id, field: "pre_instructions" }} label="Consigne avant la séance" initial={ap.pre_instructions} multiline rows={2} full />
                    </FieldGrid>
                  </AutosaveScope>
                  <p style={{ fontSize: 12.5, color: "var(--nl-muted)", marginTop: 10 }}>Pour changer la date ou l&apos;heure, utilisez le calendrier (Rendez-vous) ou recréez le rendez-vous.</p>
                </div>
              </details>
            </Card>
          );
        })}
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  async function ReportsTab() {
    const { data: reports } = await supabase
      .from("session_reports")
      .select("id, status, session_number, session_total, session_date, published_at, goal, client_feedback(submitted_at, read_by_admin_at)")
      .eq("dog_id", dogId)
      .order("session_date", { ascending: false });
    return (
      <div style={{ display: "grid", gap: 10 }}>
        <form action={createBlankReport.bind(null, dogId)}>
          <button type="submit" className="nl-btn-inline" style={{ minHeight: 44 }}>
            <Plus size={14} style={{ verticalAlign: -2 }} /> Compte rendu sans rendez-vous
          </button>
        </form>
        {(reports ?? []).length === 0 && <EmptyState icon={BookOpenText} title="Aucun compte rendu" text="Ouvrez un rendez-vous réalisé pour rédiger son compte rendu, en-tête prérempli." />}
        {(reports ?? []).map((r) => {
          const fb = (r.client_feedback as unknown as { submitted_at: string | null; read_by_admin_at: string | null } | null) ?? null;
          return (
            <Card key={r.id} href={`/admin/comptes-rendus/${r.id}`}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <div>
                  <p style={{ fontWeight: 650 }}>
                    {r.session_number ? `Séance ${r.session_number}/${r.session_total ?? "?"}` : "Séance"} du {fmtShort(r.session_date)}
                  </p>
                  {r.goal && <p style={{ fontSize: 13.5, color: "var(--nl-muted)" }}>{r.goal}</p>}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {fb?.submitted_at && <Badge tone={fb.read_by_admin_at ? "neutral" : "warm"}>{fb.read_by_admin_at ? "Retour lu" : "Nouveau retour"}</Badge>}
                  <Badge tone={r.status === "published" ? "success" : "warm"} dot>
                    {r.status === "published" ? `Publié le ${fmtShort(r.published_at!)}` : "Brouillon"}
                  </Badge>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  async function MediasTab() {
    const { data: media } = await supabase.from("media").select("id, kind, storage_path, external_url, caption, visible_to_client, report_id, feedback_id").eq("dog_id", dogId).order("created_at", { ascending: false });
    const urls = await signedUrls(supabase, "media", (media ?? []).map((m) => m.storage_path));
    const items: ViewItem[] = (media ?? []).map((m) => ({
      id: m.id,
      kind: m.kind as ViewItem["kind"],
      url: m.storage_path ? urls.get(m.storage_path) ?? null : m.external_url,
      embed: m.kind === "link" ? videoEmbed(m.external_url) : null,
      caption: [m.caption, m.feedback_id ? "(envoyé par le client)" : m.report_id ? "(séance)" : null].filter(Boolean).join(" "),
    }));
    return (
      <Card pad="lg">
        <p style={{ fontSize: 14, color: "var(--nl-body)", marginBottom: 14 }}>
          Photos et vidéos du duo, visibles par le client dans son espace. Celles d&apos;une séance s&apos;ajoutent depuis le compte rendu.
        </p>
        <MediaManager dogId={dogId} items={items} maxVideoMb={env.videoMaxMb} hidden={(media ?? []).filter((m) => !m.visible_to_client).map((m) => m.id)} />
      </Card>
    );
  }

  /* ------------------------------------------------------------------ */
  async function HistoryTab() {
    const [{ data: pr }, { data: pk }, { data: ap }, { data: rp }, { data: hw }, { data: pz }] = await Promise.all([
      supabase.from("duo_problems").select("id").eq("dog_id", dogId),
      supabase.from("packages").select("id").eq("dog_id", dogId),
      supabase.from("appointments").select("id").eq("dog_id", dogId),
      supabase.from("session_reports").select("id").eq("dog_id", dogId),
      supabase.from("duo_exercises").select("id").eq("dog_id", dogId),
      supabase.from("duo_pauses").select("id").eq("dog_id", dogId),
    ]);
    const ids = [dogId, client!.id, ...[pr, pk, ap, rp, hw, pz].flatMap((x) => (x ?? []).map((r) => r.id))];
    const { data: log } = await supabase
      .from("audit_log")
      .select("id, table_name, row_id, action, field, old_value, new_value, actor, at")
      .in("row_id", ids)
      .order("at", { ascending: false })
      .limit(300);
    const nm = await names((log ?? []).map((l) => l.actor));
    if (!log?.length) return <EmptyState icon={History} title="Aucune modification enregistrée" />;
    return (
      <Card>
        <ul className={a.history}>
          {log.map((l) => (
            <li key={l.id}>
              <div>
                <p style={{ fontWeight: 600 }}>{fmtStamp(l.at)}</p>
                <p style={{ color: "var(--nl-muted)" }}>{l.actor ? nm.get(l.actor) ?? "Utilisateur" : "Système"}</p>
              </div>
              <div>
                <p>
                  <strong>{TABLE_LABELS[l.table_name] ?? l.table_name}</strong>
                  {l.action === "insert" && " : création"}
                  {l.action === "delete" && " : suppression"}
                  {l.field && ` · ${FIELD_LABELS[l.field] ?? l.field}`}
                </p>
                {l.action === "update" && (
                  <p style={{ marginTop: 2 }}>
                    <span className={a.diffOld}>{showValue(l.old_value)}</span> → <span className={a.diffNew}>{showValue(l.new_value)}</span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    );
  }
}
