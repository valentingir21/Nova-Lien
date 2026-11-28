import Link from "next/link";
import { cookies } from "next/headers";
import { countFilled } from "@/components/private/espace/InfoList";
import { FicheToc } from "@/components/private/admin/FicheToc";
import { DiscreetToggle, Reveal } from "@/components/private/admin/Discreet";
import { Timeline } from "@/components/private/espace/Timeline";
import { loadTimeline } from "@/lib/espace/timeline";
import { evolutionSentence, loadEvolution } from "@/lib/domain/mentalLoad";

import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BookOpenText,
  CalendarDays,
  Dog,
  Dumbbell,
  HeartHandshake,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  Mail,
  Navigation,
  PauseCircle,
  Phone,
  ShieldCheck,
  Star,
  TrendingUp,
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
import { addDays, fmtHour, fmtLong, fmtShort, fmtStamp, parisYmd } from "@/lib/domain/dates";
import { numberSessions, packageProgress } from "@/lib/domain/progress";
import { DOG_SECTIONS, OWNER_SECTIONS, readValue } from "@/lib/schemas/duoSections";
import { APPOINTMENT_STATUS, APPOINTMENT_TYPES, EXPECTATIONS, labelOf, labelsOf, PAYMENT_METHODS, PRIORITIES, STATUS_TONE } from "@/lib/schemas/options";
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
  { id: "vue", l: "Vue d'ensemble", i: LayoutDashboard },
  { id: "fiche", l: "Fiche du duo", i: Dog },
  { id: "notes", l: "Notes privées", i: Lock },
  { id: "forfaits", l: "Forfaits", i: Wallet },
  { id: "rendez-vous", l: "Rendez-vous", i: CalendarDays },
  { id: "comptes-rendus", l: "Comptes rendus", i: BookOpenText },
  { id: "exercices", l: "Exercices", i: Dumbbell },
  { id: "medias", l: "Photos et vidéos", i: Images },
  { id: "historique", l: "Historique", i: History },
  { id: "donnees", l: "Données", i: ShieldCheck },
];
const PAY_STATUS = [
  { value: "pending", label: "À encaisser" },
  { value: "paid", label: "Encaissé" },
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
  const [{ dogId }, { onglet = "vue" }] = await Promise.all([params, searchParams]);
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
  const tab = TABS.some((t) => t.id === onglet) ? onglet : "vue";
  const discreet = (await cookies()).get("nl_discreet")?.value === "1";
  const names = async (ids: (string | null)[]) => {
    const uniq = [...new Set(ids.filter(Boolean) as string[])];
    const out = new Map<string, string>();
    for (const id of uniq) {
      const { data } = await supabase.rpc("profile_name", { uid: id });
      if (data) out.set(id, data);
    }
    return out;
  };

  const secondary = (
    <>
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
    </>
  );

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
          {status === "active" ? (
            <form action={createBlankReport.bind(null, dog.id)}>
              <button type="submit" className={a.primaryAction}>
                <NotebookPen size={16} /> Nouveau compte rendu
              </button>
            </form>
          ) : (
            <InviteButton clientId={client.id} dogId={dog.id} invited={!!client.invited_at} active={!!client.activated_at} hasEmail={!!client.email} />
          )}
          <DiscreetToggle on={discreet} />
          <div className="nl-desktop-only" style={{ display: "contents" }}>
            {status === "active" && <InviteButton clientId={client.id} dogId={dog.id} invited={!!client.invited_at} active={!!client.activated_at} hasEmail={!!client.email} />}
            {secondary}
          </div>
          <details className={`${a.moreMenu} nl-mobile-only`}>
            <summary aria-label="Plus d'actions">⋯</summary>
            <div className={a.moreList}>{secondary}</div>
          </details>
        </div>
      </header>

      <nav className={a.tabs} aria-label="Sections du dossier">
        {TABS.map((t) => (
          <Link key={t.id} href={`?onglet=${t.id}`} scroll={false} className={`${a.tabLink} ${tab === t.id ? a.tabOn : ""}`} aria-current={tab === t.id ? "page" : undefined}>
            <t.i size={16} strokeWidth={1.6} /> {t.l}
          </Link>
        ))}
      </nav>

      {tab === "vue" && (await VueTab())}
      {tab === "fiche" && (await FicheTab())}
      {tab === "notes" && (await NotesTab())}
      {tab === "donnees" && (await DonneesTab())}
      {tab === "forfaits" && (await ForfaitsTab())}
      {tab === "rendez-vous" && (await RdvTab())}
      {tab === "comptes-rendus" && (await ReportsTab())}
      {tab === "exercices" && <ExercisesTab supabase={supabase} dogId={dogId} dogName={dog.name} household={dog.household_members ?? []} />}
      {tab === "medias" && (await MediasTab())}
      {tab === "historique" && (await HistoryTab())}
    </>
  );

  /* ------------------------------------------------------------------ */
  /** Vue d'ensemble : où en est le duo, en 10 secondes. */
  async function VueTab() {
    const today = parisYmd();
    const weekAgo = addDays(today, -7);
    const [{ data: appts }, { data: pkgs }, { data: lastRep }, { data: lastFb }, { data: problems }, { data: checkins }, { data: objectives }, { data: weekLogs }, { data: activeEx }, { data: threads }, { data: pauses }, { data: requests }, timeline] =
      await Promise.all([
        supabase.from("appointments").select("id, package_id, starts_at, status, type, place_label, place_address").eq("dog_id", dogId).order("starts_at"),
        supabase.from("packages").select("id, title, sessions_count, amount_cents, payment_status, purchase_date").eq("dog_id", dogId).order("purchase_date", { ascending: false }).limit(1),
        supabase.from("session_reports").select("id, session_number, session_total, session_date, status").eq("dog_id", dogId).order("session_date", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("client_feedback").select("report_id, rating, between_text, submitted_at").eq("dog_id", dogId).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("duo_problems").select("id, problem, mental_load").eq("dog_id", dogId),
        supabase.from("problem_checkins").select("problem_id, value, created_at").eq("dog_id", dogId),
        supabase.from("duo_objectives").select("priorities, top_expectation").eq("dog_id", dogId).maybeSingle(),
        supabase.from("exercise_logs").select("day").eq("dog_id", dogId).gte("day", weekAgo),
        supabase.from("duo_exercises").select("id").eq("dog_id", dogId).eq("status", "active"),
        supabase.from("exercise_threads").select("kind").eq("dog_id", dogId).eq("status", "open"),
        supabase.from("duo_pauses").select("start_date, end_date").eq("dog_id", dogId).gte("end_date", weekAgo),
        supabase.from("client_requests").select("id, kind, body, created_at").eq("client_id", client!.id).eq("status", "new").order("created_at", { ascending: false }),
        loadTimeline(supabase, dogId, { reportHref: (id) => `/admin/comptes-rendus/${id}` }),
      ]);
    const nowIso = new Date().toISOString();
    const next = (appts ?? []).find((x) => x.starts_at >= nowIso && ["to_confirm", "confirmed"].includes(x.status));
    const pkg = (pkgs ?? [])[0];
    const prog = pkg ? packageProgress(pkg, appts ?? []) : null;
    const evo = loadEvolution((problems ?? []).filter((p) => p.problem.trim()), checkins ?? []).sort((x, y) => (y.latest ?? y.bilan ?? 0) - (x.latest ?? x.bilan ?? 0));
    const days = new Set((weekLogs ?? []).map((l) => l.day)).size;
    const paused = (pauses ?? []).length > 0;
    const blocked = (threads ?? []).filter((t) => t.kind === "blocked").length;
    const levelReq = (threads ?? []).filter((t) => t.kind === "level_request").length;
    const tel = client!.phone?.replace(/[^\d+]/g, "");
    const maps = client!.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(client!.address)}` : null;
    const priorities = labelsOf(PRIORITIES, objectives?.priorities ?? []);
    const REQ: Record<string, string> = { correction: "Correction demandée", cancellation: "Ne pourra pas venir", renewal: "Et après ?", checkin: "Réévaluation", contact_update: "Coordonnées modifiées" };
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <div className={a.vueGrid}>
          <Card>
            <p className={a.vueTitle}>Contact</p>
            <p style={{ fontWeight: 650 }}>{fullName}</p>
            <p style={{ fontSize: 14, color: "var(--nl-body)", marginTop: 2 }}>{client!.address ?? "Adresse non renseignée"}</p>
            <div className={a.contactRow} style={{ marginTop: 10 }}>
              {tel && (
                <ButtonLink href={`tel:${tel}`} variant="secondary" size="sm">
                  <Phone size={15} /> Appeler
                </ButtonLink>
              )}
              {client!.email && (
                <ButtonLink href={`mailto:${client!.email}`} variant="secondary" size="sm">
                  <Mail size={15} /> Écrire
                </ButtonLink>
              )}
              {maps && (
                <ButtonLink href={maps} variant="ghost" size="sm" target="_blank" rel="noopener noreferrer">
                  <Navigation size={15} /> Itinéraire
                </ButtonLink>
              )}
            </div>
          </Card>
          <Card tone="cream">
            <p className={a.vueTitle}>Prochain rendez-vous</p>
            {next ? (
              <>
                <p style={{ fontWeight: 650 }}>
                  {fmtLong(next.starts_at)} à {fmtHour(next.starts_at)}
                </p>
                <p style={{ fontSize: 14, color: "var(--nl-body)" }}>{next.place_label ?? labelOf(APPOINTMENT_TYPES, next.type)}</p>
                <div style={{ marginTop: 8 }}>
                  <Badge tone={STATUS_TONE[next.status]} dot>
                    {labelOf(APPOINTMENT_STATUS, next.status)}
                  </Badge>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Aucun rendez-vous à venir.</p>
            )}
          </Card>
          <Card>
            <p className={a.vueTitle}>Forfait en cours</p>
            {pkg && prog ? (
              <>
                <p style={{ fontWeight: 650 }}>{pkg.title}</p>
                <div style={{ margin: "10px 0 6px" }}>
                  <Gauge value={prog.ratio} label="Progression du forfait" />
                </div>
                <p style={{ fontSize: 13.5, color: "var(--nl-body)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {prog.done}/{prog.total} séances, {prog.remaining} restante{prog.remaining > 1 ? "s" : ""}
                  <Badge tone={pkg.payment_status === "paid" ? "success" : "warm"}>{pkg.payment_status === "paid" ? "Encaissé" : "À encaisser"}</Badge>
                </p>
              </>
            ) : (
              <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Pas de forfait.</p>
            )}
          </Card>
          <Card>
            <p className={a.vueTitle}>Dernier compte rendu et retour</p>
            {lastRep ? (
              <Link href={`/admin/comptes-rendus/${lastRep.id}`} style={{ fontWeight: 650, color: "var(--nl-ink)" }}>
                {lastRep.session_number ? `Séance ${lastRep.session_number}/${lastRep.session_total ?? "?"}` : "Compte rendu"} du {fmtShort(lastRep.session_date)}
                {lastRep.status === "draft" ? " (brouillon)" : ""}
              </Link>
            ) : (
              <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Aucun compte rendu.</p>
            )}
            {lastFb && (
              <p style={{ fontSize: 14, color: "var(--nl-body)", marginTop: 8 }}>
                {lastFb.rating && <Badge tone="sage">Ressenti {lastFb.rating}/10</Badge>} {lastFb.between_text ? `« ${lastFb.between_text.slice(0, 140)}${lastFb.between_text.length > 140 ? "…" : ""} »` : ""}
              </p>
            )}
          </Card>
          <Card tone="mist">
            <p className={a.vueTitle}>Exercices cette semaine</p>
            <p style={{ fontWeight: 650 }}>
              {(activeEx ?? []).length ? `${days} jour${days > 1 ? "s" : ""} d'entraînement sur 7` : "Aucun exercice en cours"}
            </p>
            {paused && (
              <p className={a.alertRow}>
                <PauseCircle size={16} /> Pause déclarée par le client cette semaine
              </p>
            )}
            {blocked > 0 && (
              <Link href="?onglet=exercices#echanges" className={a.alertRow}>
                <HelpCircle size={16} /> {blocked} blocage{blocked > 1 ? "s" : ""} signalé{blocked > 1 ? "s" : ""}
              </Link>
            )}
            {levelReq > 0 && (
              <Link href="?onglet=exercices#echanges" className={a.alertRow}>
                <TrendingUp size={16} /> Demande de niveau suivant
              </Link>
            )}
            {(activeEx ?? []).length > 0 && days === 0 && !paused && (
              <p className={a.alertRow}>
                <HeartHandshake size={16} /> Pas d&apos;entraînement depuis 7 jours. Peut-être un petit message ?
              </p>
            )}
          </Card>
          {(requests ?? []).length > 0 && (
            <Card>
              <p className={a.vueTitle}>À traiter</p>
              {(requests ?? []).map((r) => (
                <p key={r.id} className={a.alertRow}>
                  <Inbox size={16} /> <strong>{REQ[r.kind] ?? r.kind}</strong> {r.body ? `: ${r.body.slice(0, 90)}` : ""}
                </p>
              ))}
              <Link href="/admin#a-traiter" style={{ display: "inline-block", marginTop: 8, fontSize: 14, color: "var(--nl-sage-deep)", fontWeight: 600 }}>
                Traiter depuis le tableau de bord
              </Link>
            </Card>
          )}
        </div>
        <div className={a.vueGrid}>
          <Card>
            <p className={a.vueTitle}>Problématiques, par charge mentale</p>
            {evo.length === 0 && <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Pas encore de problématique renseignée.</p>}
            {evo.map((e) => (
              <p key={e.id} style={{ fontSize: 14.5, padding: "6px 0", borderBottom: "1px solid var(--nl-border)" }}>
                {evolutionSentence(e)}
              </p>
            ))}
          </Card>
          <Card>
            <p className={a.vueTitle}>Ce qui compte le plus pour le client</p>
            {objectives?.top_expectation && (
              <p style={{ fontWeight: 650, marginBottom: 6 }}>
                <Star size={15} style={{ verticalAlign: -2, color: "var(--nl-sage-deep)" }} /> {labelOf(EXPECTATIONS, objectives.top_expectation)}
              </p>
            )}
            {priorities.length ? (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14.5, lineHeight: 1.7 }}>
                {priorities.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Pas encore renseigné.</p>
            )}
          </Card>
        </div>
        <Card tone="cream" pad="lg">
          <p className={a.vueTitle}>Frise de progression</p>
          <Timeline items={timeline} byWeek />
        </Card>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /** Données : export, archivage, suppression RGPD, fin d'accompagnement et purge prévue. */
  async function DonneesTab() {
    const { data: settings } = await supabase.from("settings").select("retention_years").eq("id", 1).maybeSingle();
    const years = settings?.retention_years ?? 3;
    const ended = dog!.archived_at ?? client!.archived_at;
    const purge = ended ? new Date(new Date(ended).setFullYear(new Date(ended).getFullYear() + years)).toISOString() : null;
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <Card>
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Exporter</h2>
          <p style={{ fontSize: 14, color: "var(--nl-body)", marginBottom: 12 }}>Pour une demande d&apos;accès ou de portabilité : l&apos;export complet inclut les notes privées.</p>
          <div className={a.contactRow}>
            <ButtonLink href={`/api/admin/export/${client!.id}`} variant="secondary" download="">
              <Download size={16} /> Export complet (JSON)
            </ButtonLink>
            <ButtonLink href={`/api/pdf/duo/${dog!.id}?version=admin`} variant="secondary" target="_blank">
              <FileText size={16} /> Fiche du duo (PDF)
            </ButtonLink>
          </div>
        </Card>
        <Card>
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Fin d&apos;accompagnement et conservation</h2>
          <p style={{ fontSize: 14.5, color: "var(--nl-body)", lineHeight: 1.6 }}>
            {ended ? (
              <>
                Accompagnement terminé (archivé) le <strong>{fmtShort(ended)}</strong>. Purge prévue le <strong>{fmtShort(purge!)}</strong> ({years} ans après la fin, réglable dans Réglages).
              </>
            ) : (
              <>Accompagnement en cours. À la fin, archivez le dossier : la purge sera alors prévue {years} ans plus tard.</>
            )}
          </p>
          <div style={{ marginTop: 12 }}>
            <ArchiveButton dogId={dog!.id} archived={!!dog!.archived_at} />
          </div>
        </Card>
        <DangerZone clientId={client!.id} dogName={dog!.name} />
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  async function FicheTab() {
    const [{ data: problems }, { data: objectives }] = await Promise.all([
      supabase.from("duo_problems").select("id, problem, since, situations, actions_taken, mental_load, duo_problem_private(human_attitude, visible_to_client)").eq("dog_id", dogId).order("position"),
      supabase.from("duo_objectives").select("*").eq("dog_id", dogId).maybeSingle(),
    ]);
    const nm = await names([client!.updated_by, dog!.updated_by, objectives?.updated_by ?? null]);
    const vals = (row: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.map((k) => [k, readValue(row, k)]));
    const toc = [
      ...OWNER_SECTIONS.map((sec) => ({ id: sec.id, label: sec.title, filled: countFilled(sec, client as unknown as Record<string, unknown>), total: sec.fields.length })),
      ...DOG_SECTIONS.map((sec) => ({ id: sec.id, label: sec.id === "informations" ? "Carte d'identité" : sec.title, filled: countFilled(sec, dog as unknown as Record<string, unknown>), total: sec.fields.length })),
      { id: "problematiques", label: "Problématiques", filled: (problems ?? []).filter((p) => p.problem.trim()).length, total: null },
      { id: "objectifs", label: "Objectifs", filled: objectives ? 1 : 0, total: null },
    ];
    return (
      <div className={a.ficheGrid}>
        <FicheToc items={toc} dogId={dog!.id} />
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 0, minWidth: 0 }}>
        <h2 style={{ fontSize: 18, margin: "4px 0 12px" }}>Le propriétaire</h2>
        {OWNER_SECTIONS.map((sec, i) => (
          <Collapsible key={sec.id} id={sec.id} title={sec.title} icon={sectionIcons[sec.id] ?? CalendarDays} defaultOpen={i === 0}>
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
          <Collapsible key={sec.id} id={sec.id} title={sec.title} hint={sec.hint} icon={sectionIcons[sec.id]} defaultOpen={i === 0}>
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

        <h2 id="problematiques" style={{ fontSize: 18, margin: "28px 0 12px", scrollMarginTop: 90 }}>Les problématiques</h2>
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

        <h2 id="objectifs" style={{ fontSize: 18, margin: "28px 0 12px", display: "flex", gap: 8, alignItems: "center", scrollMarginTop: 90 }}>
          <Target size={18} strokeWidth={1.6} /> Les objectifs
        </h2>
        <Card>
          <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginBottom: 14 }}>Section co-rédigée : le client peut aussi la compléter depuis son espace.</p>
          <ObjectivesForm dogId={dog!.id} initial={objectives} stampBy={nm.get(objectives?.updated_by ?? "") ?? null} readOnly={false} voice="admin" />
        </Card>

        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  async function NotesTab() {
    const { data: notes } = await supabase.from("private_notes").select("*").eq("dog_id", dogId).maybeSingle();
    const nm = await names([notes?.updated_by ?? null]);
    const obs = (notes?.observations ?? {}) as Record<string, string | null>;
    if (discreet)
      return (
        <p className={a.discreetNote}>
          <Lock size={18} /> Mode discret actif : les notes privées sont masquées. Désactivez-le en haut du dossier pour les afficher.
        </p>
      );
    return (
      <div data-private>
        <Reveal>
        <div className={a.lock}>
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
                <TextField key={k} target={{ table: "private_notes", id: dog!.id, field: `observations.${k}` }} label={l} initial={obs[k] ?? null} multiline rows={2} dictation />
              ))}
              <TextField target={{ table: "private_notes", id: dog!.id, field: "free_text" }} label="Texte libre" initial={notes?.free_text ?? null} multiline rows={5} full dictation />
            </FieldGrid>
          </AutosaveScope>
        </div>

        </Reveal>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  async function ForfaitsTab() {
    const [{ data: packages }, { data: appts }, { data: settings }, { data: catalog }] = await Promise.all([
      supabase.from("packages").select("*").eq("dog_id", dogId).order("purchase_date", { ascending: false }),
      supabase.from("appointments").select("id, package_id, starts_at, status").eq("dog_id", dogId),
      supabase.from("settings").select("vat_exempt, vat_mention").eq("id", 1).single(),
      supabase.from("service_catalog").select("id, kind, title, sessions_count, price_cents").eq("active", true).eq("kind", "forfait").order("position"),
    ]);
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <Card tone="cream">
          <p style={{ fontWeight: 650, marginBottom: 10 }}>Ajouter un forfait (catalogue, prix modifiable ensuite)</p>
          <AddPackage dogId={dogId} catalog={(catalog ?? []).map((c) => ({ id: c.id, title: c.kind === "forfait" ? `Forfait ${c.title}, ${c.sessions_count} séances` : c.title, sessions: c.sessions_count, cents: c.price_cents }))} />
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
                  <SelectField target={{ table: "packages", id: p.id, field: "payment_status" }} label="Paiement" initial={p.payment_status} options={PAY_STATUS} allowEmpty={false} />
                  <TextField target={{ table: "packages", id: p.id, field: "paid_at" }} label="Encaissé le" type="date" initial={p.paid_at} hint="Le client voit seulement « Réglé » ou « À régler »" />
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
                      {!ap.package_id && (
                        <>
                          <NumberField target={{ table: "appointments", id: ap.id, field: "price_cents" }} label="Prix hors forfait (€)" hint="Bilan ou séance à l'unité" initial={ap.price_cents} euros />
                          <SelectField target={{ table: "appointments", id: ap.id, field: "payment_status" }} label="Paiement" initial={ap.payment_status} options={PAY_STATUS} />
                          <TextField target={{ table: "appointments", id: ap.id, field: "paid_at" }} label="Encaissé le" type="date" initial={ap.paid_at} />
                          <SelectField target={{ table: "appointments", id: ap.id, field: "payment_method" }} label="Mode de paiement" initial={ap.payment_method} options={PAYMENT_METHODS} />
                        </>
                      )}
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
