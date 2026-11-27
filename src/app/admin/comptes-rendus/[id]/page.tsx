import { notFound } from "next/navigation";
import { ArrowLeft, Eye, FileText, Images, Info, Lock, MessageSquareHeart, Repeat } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrls, videoEmbed } from "@/lib/storage";
import { env } from "@/lib/env";
import { fmtHour, fmtLong, fmtShort, fmtStamp } from "@/lib/domain/dates";
import { STRESS_LEVELS, WORKED_THEMES } from "@/lib/schemas/options";
import { Badge, ButtonLink, Card } from "@/components/private/ui";
import { AutosaveScope, ChipsField, FieldGrid, MOOD_GRADIENT, NumberField, SelectField, SliderField, TextField } from "@/components/private/fields/AutosaveField";
import { PhraseField } from "@/components/private/admin/PhraseField";
import { AddHomework, AddWin, DeleteDraft, MarkRead, PublishButton } from "@/components/private/admin/ReportTools";
import { DeleteButton } from "@/components/private/admin/PackageTools";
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
  const [{ data: dog }, { data: homework }, { data: templates }, { data: resources }, { data: appts }, { data: note }, { data: feedback }, { data: media }, { data: wins }] =
    await Promise.all([
      supabase.from("dogs").select("id, name, clients(first_name, last_name)").eq("id", r.dog_id).single(),
      supabase.from("homework").select("*").eq("report_id", id).order("position"),
      supabase.from("templates").select("id, kind, section, title, body").order("position"),
      supabase.from("resources").select("id, title, is_troubleshooting").eq("published", true).order("title"),
      supabase.from("appointments").select("id, starts_at, place_label, status").eq("dog_id", r.dog_id).gte("starts_at", r.session_date).neq("id", r.appointment_id ?? "00000000-0000-0000-0000-000000000000").order("starts_at").limit(10),
      supabase.from("report_private_notes").select("content, updated_at").eq("report_id", id).maybeSingle(),
      supabase.from("client_feedback").select("*").eq("report_id", id).maybeSingle(),
      supabase.from("media").select("id, kind, storage_path, external_url, caption, report_id, feedback_id").eq("report_id", id).order("created_at"),
      supabase.from("milestones").select("id, title").eq("report_id", id),
    ]);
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
  const exercises = (templates ?? []).filter((t) => t.kind === "exercise");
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
        <Badge tone={r.status === "published" ? "success" : "warm"} dot>
          {r.status === "published" ? `Publié le ${fmtShort(r.published_at!)}` : "Brouillon, invisible pour le client"}
        </Badge>
      </header>

      <div className={a.editorGrid}>
        <div style={{ display: "grid", gap: 12 }}>
          <AutosaveScope initialAt={r.updated_at} showStamp={false}>
            <Block title="En-tête">
              <FieldGrid>
                <NumberField target={t("session_number")} label="Séance n°" initial={r.session_number} min={1} max={99} />
                <NumberField target={t("session_total")} label="Sur (séances du forfait)" initial={r.session_total} min={1} max={99} />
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
              {(homework ?? []).map((h) => (
                <div key={h.id} style={{ border: "1px solid var(--nl-border)", borderRadius: 18, padding: 16, background: "var(--nl-cream-soft)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontWeight: 650 }}>
                      <Repeat size={16} strokeWidth={1.6} /> Devoir
                    </span>
                    <DeleteButton table="homework" id={h.id} path={`/admin/comptes-rendus/${id}`} label="Retirer" confirmText="Retirer cet exercice (et ses coches) ?" />
                  </div>
                  <AutosaveScope initialAt={h.updated_at} showStamp={false}>
                    <FieldGrid>
                      <TextField target={{ table: "homework", id: h.id, field: "title" }} label="Exercice" initial={h.title} full />
                      <TextField target={{ table: "homework", id: h.id, field: "description" }} label="Description" initial={h.description} multiline rows={2} full />
                      <SelectField target={{ table: "homework", id: h.id, field: "resource_id" }} label="Fiche liée" initial={h.resource_id} options={resOpts} />
                      <TextField target={{ table: "homework", id: h.id, field: "level" }} label="Niveau à travailler" initial={h.level} />
                      <TextField target={{ table: "homework", id: h.id, field: "frequency" }} label="Fréquence conseillée" initial={h.frequency} />
                      <TextField target={{ table: "homework", id: h.id, field: "duration" }} label="Durée conseillée" initial={h.duration} />
                      <TextField target={{ table: "homework", id: h.id, field: "start_date" }} label="Du" type="date" initial={h.start_date} />
                      <TextField target={{ table: "homework", id: h.id, field: "end_date" }} label="Au" type="date" initial={h.end_date} hint="Vide : deux semaines" />
                    </FieldGrid>
                  </AutosaveScope>
                </div>
              ))}
              <AddHomework reportId={id} templates={exercises.map((e) => ({ id: e.id, title: e.title }))} />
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

          <div className={a.lock}>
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
            <PublishButton reportId={id} status={r.status} />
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
          {r.status === "draft" && <DeleteDraft reportId={id} dogId={r.dog_id} />}
        </aside>
      </div>
    </>
  );
}
