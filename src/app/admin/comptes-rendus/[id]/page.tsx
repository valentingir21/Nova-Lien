import { notFound } from "next/navigation";
import { ArrowLeft, Eye, FileText, Images, Info, Lock, MessageSquareHeart, Repeat } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrls, videoEmbed } from "@/lib/storage";
import { env } from "@/lib/env";
import { addDays, fmtHour, fmtLong, fmtShort, fmtStamp, parisYmd } from "@/lib/domain/dates";
import { STRESS_LEVELS, WORKED_THEMES } from "@/lib/schemas/options";
import { Badge, ButtonLink, Card } from "@/components/private/ui";
import { AutosaveScope, ChipsField, FieldGrid, MOOD_GRADIENT, NumberField, SelectField, SliderField, TextField } from "@/components/private/fields/AutosaveField";
import { PhraseField } from "@/components/private/admin/PhraseField";
import { AddWin, ContextTabs, CopyPrevious, DeleteDraft, MarkRead, PublishButton, SchedulePublish, SessionNumber } from "@/components/private/admin/ReportTools";
import { DiscreetToggle } from "@/components/private/admin/Discreet";
import { numberSessions } from "@/lib/domain/progress";
import { cookies } from "next/headers";
import Link from "next/link";
import { AssignExercise, ExerciseStatusButtons, InsertSummary, LevelControl } from "@/components/private/admin/ExerciseTools";
import { loadSinceLastSession } from "@/lib/admin/since";
import { feelingLabel, FREQ_TYPES } from "@/lib/domain/exercises";
import { MediaManager } from "@/components/private/admin/MediaManager";
import { Gallery, type ViewItem } from "@/components/private/media/Viewer";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Compte rendu" };

function Block({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <Card pad="lg" id={id}>
      <h2 style={{ fontSize: 18, marginBottom: 14 }}>{title}</h2>
      {children}
    </Card>
  );
}

export default async function ReportEditor({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: r } = await supabase.from("session_reports").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const [{ data: dog }, { data: exercises }, { data: templates }, { data: resources }, { data: appts }, { data: note }, { data: feedback }, { data: media }, { data: wins }, { data: library }, since] =
    await Promise.all([
      supabase.from("dogs").select("id, name, clients(first_name, last_name)").eq("id", r.dog_id).single(),
      supabase.from("duo_exercises").select("*, exercise_templates(exercise_template_levels(position, name))").eq("report_id", id).order("position"),
      supabase.from("templates").select("id, kind, section, title, body").eq("kind", "phrase").order("position"),
      supabase.from("resources").select("id, title, is_troubleshooting").eq("published", true).order("title"),
      supabase.from("appointments").select("id, starts_at, place_label, status").eq("dog_id", r.dog_id).gte("starts_at", r.session_date).neq("id", r.appointment_id ?? "00000000-0000-0000-0000-000000000000").order("starts_at").limit(10),
      supabase.from("report_private_notes").select("content, updated_at").eq("report_id", id).maybeSingle(),
      supabase.from("client_feedback").select("*").eq("report_id", id).maybeSingle(),
      supabase.from("media").select("id, kind, storage_path, external_url, caption, report_id, feedback_id").eq("report_id", id).order("created_at"),
      supabase.from("milestones").select("id, title").eq("report_id", id),
      supabase.from("exercise_templates").select("id, title, category").eq("status", "published").order("category").order("title"),
      loadSinceLastSession(supabase, r),
    ]);
  // Numéro de séance calculé (forfait + rendez-vous réalisés), contexte et contrôle avant publication
  let computed: string | null = null;
  const { data: linkedAppt } = r.appointment_id ? await supabase.from("appointments").select("id, package_id").eq("id", r.appointment_id).maybeSingle() : { data: null };
  if (linkedAppt?.package_id) {
    const [{ data: pk }, { data: pa }] = await Promise.all([
      supabase.from("packages").select("id, sessions_count").eq("id", linkedAppt.package_id).single(),
      supabase.from("appointments").select("id, package_id, starts_at, status").eq("package_id", linkedAppt.package_id),
    ]);
    const n = pk ? numberSessions(pa ?? [], pk.id).get(linkedAppt.id) : null;
    if (pk && n) computed = `${n}/${pk.sessions_count}`;
  }
  const [{ data: prevReport }, { data: prevFeedback }] = await Promise.all([
    supabase.from("session_reports").select("id, session_number, session_total, session_date, goal, wins, vigilance").eq("dog_id", r.dog_id).neq("id", id).lt("session_date", r.session_date).order("session_date", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("client_feedback").select("rating, between_text, difficulties, questions, submitted_at").eq("dog_id", r.dog_id).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const missing = [!r.goal && "l'objectif de la séance", !(r.worked_details || r.worked_themes.length) && "ce qu'on a travaillé", (exercises ?? []).length === 0 && "la prochaine étape (aucun devoir)"].filter(Boolean) as string[];
  const tomorrow9 = `${addDays(parisYmd(), 1)}T09:00`;
  const { data: fbMedia } = feedback ? await supabase.from("media").select("id, kind, storage_path, external_url, caption").eq("feedback_id", feedback.id) : { data: [] };
  const urls = await signedUrls(supabase, "media", [...(media ?? []), ...(fbMedia ?? [])].map((m) => m.storage_path));
  const toView = (m: { id: string; kind: string; storage_path: string | null; external_url: string | null; caption: string | null }): ViewItem => ({
    id: m.id,
    kind: m.kind as ViewItem["kind"],
    url: m.storage_path ? urls.get(m.storage_path) ?? null : m.external_url,
    embed: m.kind === "link" ? videoEmbed(m.external_url) : null,
    caption: m.caption,
  });
  const owner = dog?.clients as unknown as { first_name: string; last_name: string } | null;
  const phrases = (section: string) => (templates ?? []).filter((t) => t.kind === "phrase" && t.section === section);
  const resOpts = (resources ?? []).map((x) => ({ value: x.id, label: x.title }));
  const t = (field: string) => ({ table: "session_reports", id, field });

  return (
    <>
      <div style={{ marginBottom: 10 }}>
        <ButtonLink href={`/admin/dossiers/${r.dog_id}?onglet=comptes-rendus`} variant="ghost" size="sm">
          <ArrowLeft size={16} /> Dossier de {dog?.name}
        </ButtonLink>
      </div>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 18 }}>
        <div>
          <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--nl-sage-deep)" }}>Compte rendu</p>
          <h1 style={{ fontSize: "clamp(24px,3.2vw,32px)" }}>
            {dog?.name} & {owner?.first_name}, {fmtLong(r.session_date)}
          </h1>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <DiscreetToggle on={(await cookies()).get("nl_discreet")?.value === "1"} />
        <Badge tone={r.status === "published" ? "success" : "warm"} dot>
          {r.status === "published" ? `Publié le ${fmtShort(r.published_at!)}` : r.scheduled_publish_at ? `Programmé le ${fmtShort(r.scheduled_publish_at)} à ${fmtHour(r.scheduled_publish_at)}` : "Brouillon, invisible pour le client"}
        </Badge>
        </div>
      </header>

      <div className={a.editorGrid}>
        <div style={{ display: "grid", gap: 12 }}>
          <AutosaveScope key={r.updated_at} initialAt={r.updated_at} showStamp={false}>
            <Block title="En-tête">
              <FieldGrid>
                {computed ? (
                  <SessionNumber computed={computed}>
                    <FieldGrid>
                      <NumberField target={t("session_number")} label="Séance n°" initial={r.session_number} min={1} max={99} />
                      <NumberField target={t("session_total")} label="Sur (séances du forfait)" initial={r.session_total} min={1} max={99} />
                    </FieldGrid>
                  </SessionNumber>
                ) : (
                  <>
                    <NumberField target={t("session_number")} label="Séance n°" initial={r.session_number} min={1} max={99} />
                    <NumberField target={t("session_total")} label="Sur (séances du forfait)" initial={r.session_total} min={1} max={99} />
                  </>
                )}
                <TextField target={t("place_label")} label="Lieu" initial={r.place_label} />
                <TextField target={t("attendees")} label="Personnes présentes" initial={r.attendees} />
              </FieldGrid>
              <p style={{ fontSize: 13, color: "var(--nl-muted)", marginTop: 10 }}>
                Date et heure : {fmtLong(r.session_date)} à {fmtHour(r.session_date)} (celles du rendez-vous).
              </p>
            </Block>

            <Block title={`L'état de ${dog?.name} ce jour-là`}>
              <FieldGrid>
                <SliderField target={t("mood_energy")} label="Humeur et énergie à l'arrivée" initial={r.mood_energy} gradient={MOOD_GRADIENT} scale={["Tendu", "Disponible"]} />
                <SelectField target={t("stress_level")} label="Niveau de stress observé" initial={r.stress_level} options={STRESS_LEVELS} />
              </FieldGrid>
              <div style={{ marginTop: 14 }}>
                <PhraseField target={t("context")} label="Contexte particulier" initial={r.context} phrases={phrases("context")} rows={2} placeholder="Chaleur, mauvaise nuit, événement récent…" />
              </div>
            </Block>

            <Block title="L'objectif de la séance">
              <PhraseField target={t("goal")} label="En une phrase" initial={r.goal} phrases={phrases("goal")} rows={2} />
            </Block>

            <Block title="Ce qu'on a travaillé">
              <ChipsField target={t("worked_themes")} label="Thèmes" initial={r.worked_themes} options={WORKED_THEMES} />
              <div style={{ marginTop: 14 }}>
                <PhraseField target={t("worked_details")} label="Exercices et précisions" initial={r.worked_details} phrases={phrases("worked")} />
              </div>
            </Block>

            <Block title="Ce qui a bien marché">
              <PhraseField target={t("wins")} label="Les victoires du chien et celles du propriétaire" initial={r.wins} phrases={phrases("wins")} />
              {(wins ?? []).length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                  {wins!.map((w) => (
                    <Badge key={w.id} tone="sage">
                      ✦ {w.title}
                    </Badge>
                  ))}
                </div>
              )}
              <AddWin reportId={id} />
            </Block>

            <Block title="Points de vigilance">
              <PhraseField target={t("vigilance")} label="À surveiller, erreurs à éviter, situations à ne pas provoquer" initial={r.vigilance} phrases={phrases("vigilance")} />
            </Block>

            <Block title="Observations d'Amandine">
              <PhraseField target={t("observations")} label="Lecture du comportement" initial={r.observations} phrases={phrases("observations")} placeholder="Focus, motivation, stress, fatigue, incohérences éventuelles…" />
            </Block>
          </AutosaveScope>

          <Block title="La prochaine étape" id="devoirs">
            <div style={{ display: "grid", gap: 12 }}>
              <p style={{ fontSize: 13.5, color: "var(--nl-muted)" }}>
                Les exercices apparaîtront dans « Mes exercices » du client dès la publication, à cocher au quotidien. Dans le compte rendu, ils sont en lecture seule.
              </p>
              {(exercises ?? []).map((h) => {
                const lv = ((h.exercise_templates as unknown as { exercise_template_levels: { position: number; name: string }[] } | null)?.exercise_template_levels ?? []).sort((x, y) => x.position - y.position);
                const ef = (field: string) => ({ table: "duo_exercises", id: h.id, field });
                return (
                  <div key={h.id} style={{ border: "1px solid var(--nl-border)", borderRadius: 18, padding: 16, background: "var(--nl-cream-soft)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontWeight: 650 }}>
                        <Repeat size={16} strokeWidth={1.6} /> {h.template_id ? "Exercice de la bibliothèque" : "Exercice libre"}
                      </span>
                      <ExerciseStatusButtons id={h.id} status={h.status} path={`/admin/comptes-rendus/${id}`} />
                    </div>
                    <AutosaveScope initialAt={h.updated_at} showStamp={false}>
                      <FieldGrid>
                        <TextField target={ef("title")} label="Exercice" initial={h.title} full />
                        <TextField target={ef("instructions")} label="Consigne pour ce duo" initial={h.instructions} multiline rows={2} full />
                        <SelectField target={ef("frequency_type")} label="Type de fréquence" initial={h.frequency_type} options={FREQ_TYPES} />
                        <NumberField target={ef("frequency_target")} label="Combien de fois" initial={h.frequency_target} min={1} max={14} />
                        <NumberField target={ef("duration_minutes")} label="Durée (minutes)" initial={h.duration_minutes} min={1} max={180} />
                        {lv.length === 0 && <TextField target={ef("level_label")} label="Niveau à travailler" initial={h.level_label} />}
                        <SelectField target={ef("resource_id")} label="Fiche liée" initial={h.resource_id} options={resOpts} />
                        <TextField target={ef("end_date")} label="Date de fin indicative" type="date" initial={h.end_date} hint="Laissez vide si l'exercice continue" />
                      </FieldGrid>
                    </AutosaveScope>
                    {lv.length > 0 && (
                      <div style={{ marginTop: 12 }}>
                        <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Niveau de départ</p>
                        <LevelControl exerciseId={h.id} current={h.current_level} levels={lv} />
                      </div>
                    )}
                  </div>
                );
              })}
              <AssignExercise dogId={r.dog_id} reportId={id} templates={library ?? []} />
              {prevReport && <CopyPrevious reportId={id} />}
              <AutosaveScope showStamp={false}>
                <FieldGrid>
                  <TextField target={t("equipment")} label="Matériel nécessaire" initial={r.equipment} full />
                  <SelectField target={t("troubleshooting_resource_id")} label="Et si ça bloque : fiche de renvoi" initial={r.troubleshooting_resource_id} options={resOpts} />
                  <SelectField
                    target={t("next_appointment_id")}
                    label="Prochain rendez-vous"
                    initial={r.next_appointment_id}
                    options={(appts ?? []).map((x) => ({ value: x.id, label: `${fmtShort(x.starts_at)} ${fmtHour(x.starts_at)}${x.place_label ? `, ${x.place_label}` : ""}` }))}
                  />
                </FieldGrid>
              </AutosaveScope>
            </div>
          </Block>

          <Card pad="lg">
            <h2 style={{ fontSize: 18, marginBottom: 14, display: "flex", gap: 8, alignItems: "center" }}>
              <Images size={18} strokeWidth={1.6} /> Photos et vidéos de la séance
            </h2>
            <MediaManager dogId={r.dog_id} reportId={id} items={(media ?? []).filter((m) => m.report_id === id).map(toView)} maxVideoMb={env.videoMaxMb} />
          </Card>

          <div className={a.lock} data-private>
            <div className={a.lockHead}>
              <Lock size={20} strokeWidth={1.6} />
              <h3>Notes privées de séance</h3>
              <Badge tone="lock">Jamais visibles par le client</Badge>
            </div>
            <AutosaveScope initialAt={note?.updated_at ?? null}>
              <TextField target={{ table: "report_private_notes", id, field: "content" }} label="Ressenti, points à approfondir, idées pour la prochaine séance" initial={note?.content ?? null} multiline rows={5} full />
            </AutosaveScope>
            <p style={{ fontSize: 12.5, color: "var(--nl-lock-ink)", marginTop: 10, display: "flex", gap: 6 }}>
              <Info size={14} /> Le client peut en demander communication au titre du droit d&apos;accès : restez factuelle et professionnelle.
            </p>
          </div>
        </div>

        <aside className={a.sticky}>
          <Card>
            <p style={{ fontWeight: 650, marginBottom: 10 }}>Publication</p>
            <PublishButton reportId={id} status={r.status} missing={missing} />
            {r.status === "draft" && <SchedulePublish reportId={id} scheduledAt={r.scheduled_publish_at} defaultAt={tomorrow9} />}
            <p style={{ fontSize: 12.5, color: "var(--nl-muted)", marginTop: 10, lineHeight: 1.5 }}>
              Tout est enregistré automatiquement. À la publication, le client est prévenu par e-mail (s&apos;il l&apos;a accepté) et la séance rejoint sa frise.
            </p>
            <div style={{ display: "grid", gap: 6, marginTop: 12 }}>
              <ButtonLink href={`/admin/comptes-rendus/${id}/apercu`} variant="secondary" size="sm" target="_blank">
                <Eye size={14} /> Aperçu comme le client
              </ButtonLink>
              <ButtonLink href={`/api/pdf/compte-rendu/${id}`} variant="ghost" size="sm" target="_blank">
                <FileText size={14} /> Export PDF
              </ButtonLink>
            </div>
            {r.updated_at && <p style={{ fontSize: 12, color: "var(--nl-muted)", marginTop: 10 }}>Dernière modification : {fmtStamp(r.updated_at)}</p>}
          </Card>

          <Card tone="cream" id="retour">
            <p style={{ fontWeight: 650, marginBottom: 8, display: "flex", gap: 8, alignItems: "center" }}>
              <MessageSquareHeart size={18} strokeWidth={1.6} /> Retour du client
            </p>
            {!feedback?.submitted_at ? (
              <p style={{ fontSize: 13.5, color: "var(--nl-muted)" }}>{r.status === "published" ? "Pas encore de retour." : "Disponible pour le client après publication."}</p>
            ) : (
              <div style={{ display: "grid", gap: 8, fontSize: 14, lineHeight: 1.5 }}>
                <p style={{ fontSize: 12.5, color: "var(--nl-muted)" }}>Envoyé le {fmtStamp(feedback.submitted_at)}</p>
                {feedback.rating && <Badge tone="sage">Ressenti : {feedback.rating}/10</Badge>}
                {feedback.between_text && <p className="nl-prose" style={{ fontSize: 14 }}>{feedback.between_text}</p>}
                {feedback.exercises_done && (
                  <p>
                    <strong>Exercices :</strong> {feedback.exercises_done}
                  </p>
                )}
                {feedback.difficulties && (
                  <p>
                    <strong>Difficultés :</strong> {feedback.difficulties}
                  </p>
                )}
                {feedback.questions && (
                  <p>
                    <strong>Questions :</strong> {feedback.questions}
                  </p>
                )}
                {(fbMedia ?? []).length > 0 && <Gallery items={(fbMedia ?? []).map(toView)} />}
                {!feedback.read_by_admin_at ? <MarkRead feedbackId={feedback.id} /> : <p style={{ fontSize: 12.5, color: "var(--nl-muted)" }}>Lu le {fmtShort(feedback.read_by_admin_at)}</p>}
              </div>
            )}
          </Card>
          <Card tone="lock" data-private>
            <p style={{ fontWeight: 650, marginBottom: 10, display: "flex", gap: 8, alignItems: "center" }}>
              <Lock size={16} strokeWidth={1.6} /> Contexte (invisible pour le client)
            </p>
            <ContextTabs
              tabs={[
                {
                  id: "depuis",
                  label: "Depuis la dernière séance",
                  node: (
                    <div>
            <p style={{ fontSize: 12.5, color: "var(--nl-lock-ink)", marginBottom: 10 }}>
              Du {fmtShort(since.from + "T12:00:00Z")} au {fmtShort(since.to + "T12:00:00Z")}. Aide de travail, invisible pour le client.
            </p>
            <div className={a.since}>
              {since.exercises.length === 0 && <p>Pas d&apos;entraînement noté dans l&apos;espace sur cette période.</p>}
              {since.exercises.map((e) => (
                <div key={e.id}>
                  <p style={{ fontWeight: 650, color: "var(--nl-ink)" }}>{e.title}</p>
                  <p>
                    {e.days} jour{e.days > 1 ? "s" : ""}, {e.moments} moment{e.moments > 1 ? "s" : ""}
                    {e.easy + e.mixed + e.hard > 0 && ` · ${e.easy} facile, ${e.mixed} mitigé, ${e.hard} difficile`}
                    {e.people.length > 0 && ` · avec ${e.people.join(", ")}`}
                  </p>
                  {e.notes.slice(0, 3).map((n, i) => (
                    <p key={i} style={{ fontStyle: "normal", color: "var(--nl-muted)" }}>
                      « {n.text} »{n.feeling ? ` (${feelingLabel(n.feeling)?.toLowerCase()})` : ""}
                    </p>
                  ))}
                </div>
              ))}
              {since.blocks.length > 0 && <p><strong>Blocages :</strong> {since.blocks.map((b) => `${b.exercise}${b.answered ? " (répondu)" : ""}`).join(", ")}</p>}
              {since.videos.length > 0 && <p><strong>Vidéos :</strong> {since.videos.length} envoyée{since.videos.length > 1 ? "s" : ""}</p>}
              {since.levelRequests.length > 0 && <p><strong>Demandes de niveau :</strong> {since.levelRequests.map((b) => b.exercise).join(", ")}</p>}
              {since.pauses.length > 0 && <p><strong>Pauses :</strong> {since.pauses.map((p) => `${fmtShort(p.start + "T12:00:00Z")} au ${fmtShort(p.end + "T12:00:00Z")}${p.reason ? ` (${p.reason})` : ""}`).join(", ")}</p>}
            </div>
            <InsertSummary reportId={id} />
            <ButtonLink href={`/admin/dossiers/${r.dog_id}?onglet=exercices`} variant="ghost" size="sm" style={{ marginTop: 8 }}>
              Voir le détail dans le dossier
            </ButtonLink>
                    </div>
                  ),
                },
                {
                  id: "precedent",
                  label: "Séance précédente",
                  node: prevReport ? (
                    <div className={a.since}>
                      <p style={{ fontWeight: 650, color: "var(--nl-ink)" }}>
                        <Link href={`/admin/comptes-rendus/${prevReport.id}`}>
                          {prevReport.session_number ? `Séance ${prevReport.session_number}/${prevReport.session_total ?? "?"}` : "Séance"} du {fmtShort(prevReport.session_date)}
                        </Link>
                      </p>
                      {prevReport.goal && (
                        <p>
                          <strong>Objectif :</strong> {prevReport.goal}
                        </p>
                      )}
                      {prevReport.wins && (
                        <p>
                          <strong>Réussites :</strong> {prevReport.wins.slice(0, 280)}
                        </p>
                      )}
                      {prevReport.vigilance && (
                        <p>
                          <strong>Vigilance :</strong> {prevReport.vigilance.slice(0, 280)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className={a.since}>C&apos;est la première séance de ce duo.</p>
                  ),
                },
                {
                  id: "retour",
                  label: "Dernier retour du client",
                  node: prevFeedback ? (
                    <div className={a.since}>
                      <p style={{ color: "var(--nl-muted)" }}>Envoyé le {fmtShort(prevFeedback.submitted_at!)}</p>
                      {prevFeedback.rating && <p>Ressenti : {prevFeedback.rating}/10</p>}
                      {prevFeedback.between_text && <p>« {prevFeedback.between_text} »</p>}
                      {prevFeedback.difficulties && (
                        <p>
                          <strong>Difficultés :</strong> {prevFeedback.difficulties}
                        </p>
                      )}
                      {prevFeedback.questions && (
                        <p>
                          <strong>Ses questions pour cette séance :</strong> {prevFeedback.questions}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className={a.since}>Pas encore de retour du client.</p>
                  ),
                },
              ]}
            />
          </Card>
          {r.status === "draft" && <DeleteDraft reportId={id} dogId={r.dog_id} />}
        </aside>
      </div>
    </>
  );
}
