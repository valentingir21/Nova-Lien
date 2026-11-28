import Link from "next/link";
import { CirclePause, Dumbbell, MessagesSquare, Users } from "lucide-react";
import type { ServerSupabase } from "@/lib/supabase/server";
import { signedUrls } from "@/lib/storage";
import { addDays, fmtShort, fmtStamp, parisYmd, startOfWeek } from "@/lib/domain/dates";
import { feelingLabel, FREQ_TYPES, frequencyLabel, isPausedDay } from "@/lib/domain/exercises";
import { Badge, Card, EmptyState } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, NumberField, SelectField, TextField } from "@/components/private/fields/AutosaveField";
import { AssignExercise, ExerciseStatusButtons, LevelControl, ThreadReply } from "./ExerciseTools";
import a from "./admin.module.css";

const KIND = { blocked: "Ça bloque", show: "Vidéo à regarder", level_request: "Demande de niveau suivant" } as const;
const STATUS = { active: { l: "Actif", t: "success" as const }, paused: { l: "En pause", t: "warm" as const }, done: { l: "Terminé", t: "neutral" as const } };
const FIELD = { current_level: "Niveau", level_label: "Niveau", frequency_type: "Type de fréquence", frequency_target: "Fréquence", duration_minutes: "Durée", status: "Statut", instructions: "Consigne", end_date: "Date de fin" } as Record<string, string>;
const show = (v: unknown) => (v === null || v === undefined || v === "" ? "vide" : typeof v === "string" ? (v.length > 60 ? v.slice(0, 60) + "…" : v) : String(v));

/** Onglet « Exercices » du dossier : assiduité, ressentis, échanges, réglages par duo. */
export async function ExercisesTab({ supabase, dogId, dogName, household }: { supabase: ServerSupabase; dogId: string; dogName: string; household: string[] }) {
  const today = parisYmd();
  const [{ data: exs }, { data: logs }, { data: threads }, { data: pauses }, { data: changes }, { data: library }, { data: reports }] = await Promise.all([
    supabase.from("duo_exercises").select("*, exercise_templates(title, exercise_template_levels(position, name))").eq("dog_id", dogId).order("status").order("created_at", { ascending: false }),
    supabase.from("exercise_logs").select("exercise_id, day, slot, source, feeling, note, done_by, media_path, media_kind, created_at").eq("dog_id", dogId).gte("day", addDays(today, -120)).order("day", { ascending: false }),
    supabase
      .from("exercise_threads")
      .select("id, exercise_id, kind, status, decision, admin_read_at, created_at, exercise_messages(id, author_role, body, media_path, media_kind, created_at)")
      .eq("dog_id", dogId)
      .order("created_at", { ascending: false }),
    supabase.from("duo_pauses").select("id, start_date, end_date, reason, created_at").eq("dog_id", dogId).order("start_date", { ascending: false }),
    supabase.from("duo_exercise_changes").select("id, exercise_id, field, old_value, new_value, created_at").eq("dog_id", dogId).order("created_at", { ascending: false }).limit(200),
    supabase.from("exercise_templates").select("id, title, category").eq("status", "published").order("category").order("title"),
    supabase.from("session_reports").select("id, session_number, session_total, session_date, status").eq("dog_id", dogId),
  ]);
  type Msg = { id: string; author_role: string; body: string | null; media_path: string | null; media_kind: string | null; created_at: string };
  const th = (threads ?? []) as unknown as { id: string; exercise_id: string; kind: keyof typeof KIND; status: string; decision: string | null; admin_read_at: string | null; created_at: string; exercise_messages: Msg[] }[];
  const urls = await signedUrls(supabase, "media", [...(logs ?? []).map((l) => l.media_path), ...th.flatMap((t) => t.exercise_messages.map((m) => m.media_path))]);
  const title = new Map((exs ?? []).map((e) => [e.id, e.title]));
  const levelsOf = (e: NonNullable<typeof exs>[number]) =>
    ((e.exercise_templates as unknown as { exercise_template_levels: { position: number; name: string }[] } | null)?.exercise_template_levels ?? []).sort((x, y) => x.position - y.position);
  const reportMap = new Map((reports ?? []).map((r) => [r.id, r]));
  const lastLog = (logs ?? [])[0]?.day ?? null;
  const pausedNow = (pauses ?? []).find((p) => p.start_date <= today && p.end_date >= today);
  const weeksStart = addDays(startOfWeek(today), -7 * 7);
  const openThreads = th.filter((t) => t.status === "open");

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <p style={{ fontWeight: 650 }}>Assigner un exercice à {dogName}</p>
            <p style={{ fontSize: 13, color: "var(--nl-muted)" }}>Visible tout de suite dans « Mes exercices » (sans attendre un compte rendu).</p>
          </div>
          <p style={{ fontSize: 13.5, color: "var(--nl-body)" }}>
            Dernier entraînement : <strong>{lastLog ? fmtShort(lastLog + "T12:00:00Z") : "aucun"}</strong>
            {pausedNow && (
              <>
                {" "}
                · <Badge tone="lock">En pause jusqu&apos;au {fmtShort(pausedNow.end_date + "T12:00:00Z")}</Badge>
              </>
            )}
          </p>
        </div>
        <div style={{ marginTop: 12 }}>
          <AssignExercise dogId={dogId} templates={library ?? []} />
        </div>
        <div style={{ marginTop: 14 }}>
          <AutosaveScope showStamp={false}>
            <TextField
              target={{ table: "dogs", id: dogId, field: "household_members" }}
              label="Membres du foyer qui s'entraînent (« Fait par »)"
              hint="Prénoms séparés par des virgules, par exemple : Camille, Thomas, Léo"
              initial={household.join(", ")}
              full
            />
          </AutosaveScope>
        </div>
      </Card>

      <section id="echanges">
        <h2 style={{ fontSize: 18, margin: "6px 0 10px", display: "flex", gap: 8, alignItems: "center" }}>
          <MessagesSquare size={18} strokeWidth={1.6} /> Échanges entre les séances {openThreads.length > 0 && <Badge tone="sage">{openThreads.length} en attente</Badge>}
        </h2>
        {th.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Aucun échange pour l&apos;instant.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {th.map((t) => {
              const ex = (exs ?? []).find((e) => e.id === t.exercise_id);
              const lv = ex ? levelsOf(ex) : [];
              const next = ex?.current_level ? lv.find((l) => l.position === ex.current_level! + 1) ?? null : null;
              return (
                <div key={t.id} className={`${a.thread} ${!t.admin_read_at ? a.threadUnread : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <p style={{ fontWeight: 650 }}>
                      {KIND[t.kind]} · {title.get(t.exercise_id)}
                    </p>
                    <Badge tone={t.status === "open" ? "warm" : t.decision === "approved" ? "success" : "neutral"} dot>
                      {t.status === "open" ? (t.admin_read_at ? "Lu, sans réponse" : "Nouveau") : t.decision === "approved" ? "Niveau validé" : t.decision === "declined" ? "Pas encore" : t.status === "answered" ? "Répondu" : "Clos"}
                    </Badge>
                  </div>
                  <p style={{ fontSize: 12.5, color: "var(--nl-muted)" }}>{fmtStamp(t.created_at)}</p>
                  {[...t.exercise_messages]
                    .sort((x, y) => x.created_at.localeCompare(y.created_at))
                    .map((m) => (
                      <div key={m.id} className={`${a.msg} ${m.author_role === "admin" ? a.msgAdmin : ""}`}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: "var(--nl-muted)" }}>{m.author_role === "admin" ? "Vous" : "Le client"}</p>
                        {m.body}
                        {m.media_path && m.media_kind === "video" && <video src={urls.get(m.media_path)} controls playsInline preload="metadata" />}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {m.media_path && m.media_kind === "image" && <img src={urls.get(m.media_path)} alt="" />}
                      </div>
                    ))}
                  {t.status !== "closed" && <ThreadReply threadId={t.id} kind={t.kind} exerciseId={t.exercise_id} nextLevel={next} unread={!t.admin_read_at} />}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <h2 style={{ fontSize: 18, margin: "6px 0 0", display: "flex", gap: 8, alignItems: "center" }}>
        <Dumbbell size={18} strokeWidth={1.6} /> Exercices
      </h2>
      {(exs ?? []).length === 0 && <EmptyState icon={Dumbbell} title="Aucun exercice" text="Ajoutez-en un depuis la bibliothèque, ici ou depuis un compte rendu." />}
      {(exs ?? []).map((e) => {
        const mine = (logs ?? []).filter((l) => l.exercise_id === e.id);
        const byDay = new Map<string, number>();
        for (const l of mine) byDay.set(l.day, (byDay.get(l.day) ?? 0) + 1);
        const cells = Array.from({ length: 56 }, (_, i) => addDays(weeksStart, i));
        const weeks = Array.from({ length: 8 }, (_, w) => {
          const from = addDays(weeksStart, w * 7);
          const days = new Set(mine.filter((l) => l.day >= from && l.day <= addDays(from, 6)).map((l) => l.day)).size;
          return { from, days };
        });
        const feel = { easy: mine.filter((l) => l.feeling === "easy").length, mixed: mine.filter((l) => l.feeling === "mixed").length, hard: mine.filter((l) => l.feeling === "hard").length };
        const people = new Map<string, number>();
        for (const l of mine) if (l.done_by) people.set(l.done_by, (people.get(l.done_by) ?? 0) + 1);
        const lv = levelsOf(e);
        const rep = e.report_id ? reportMap.get(e.report_id) : null;
        const ch = (changes ?? []).filter((c) => c.exercise_id === e.id).slice(0, 8);
        const ef = (field: string) => ({ table: "duo_exercises", id: e.id, field });
        const st = STATUS[e.status as keyof typeof STATUS] ?? STATUS.active;
        return (
          <div key={e.id} className={a.exCard}>
            <div className={a.exHead}>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 650, fontSize: 17 }}>{e.title}</p>
                <p style={{ fontSize: 13, color: "var(--nl-muted)" }}>
                  {frequencyLabel(e.frequency_type, e.frequency_target)}
                  {e.duration_minutes ? ` · ${e.duration_minutes} min` : ""}
                  {rep ? (
                    <>
                      {" · "}
                      <Link href={`/admin/comptes-rendus/${rep.id}`}>séance {rep.session_number ? `${rep.session_number}/${rep.session_total}` : fmtShort(rep.session_date)}</Link>
                      {rep.status === "draft" ? " (brouillon : invisible pour le client)" : ""}
                    </>
                  ) : (
                    " · assigné depuis le dossier"
                  )}
                </p>
              </div>
              <Badge tone={st.t} dot>
                {st.l}
              </Badge>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, marginTop: 12 }}>
              <div>
                <p style={{ fontSize: 13, fontWeight: 650 }}>Assiduité (8 semaines)</p>
                <div className={a.heatMini} role="img" aria-label={`${byDay.size} jours pratiqués sur 8 semaines`}>
                  {cells.map((d) => {
                    const n = byDay.get(d) ?? 0;
                    const paused = isPausedDay(d, pauses ?? []);
                    return (
                      <span
                        key={d}
                        title={`${d} : ${n || (paused ? "pause" : 0)}`}
                        style={{ background: n >= 3 ? "var(--nl-sage-deep)" : n === 2 ? "#aab986" : n === 1 ? "#cdd6b2" : paused ? "var(--nl-lock)" : d > today ? "transparent" : undefined }}
                      />
                    );
                  })}
                </div>
                <div className={a.weekBars} aria-hidden="true">
                  {weeks.map((w) => (
                    <span key={w.from} style={{ height: `${(w.days / 7) * 100}%` }} title={`Semaine du ${w.from} : ${w.days} jour(s)`} />
                  ))}
                </div>
                <p style={{ fontSize: 12, color: "var(--nl-muted)", marginTop: 4 }}>Jours pratiqués par semaine, du plus ancien au plus récent.</p>
              </div>
              <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                <p style={{ fontSize: 13, fontWeight: 650 }}>Ressentis</p>
                <p>
                  Facile {feel.easy} · Mitigé {feel.mixed} · Difficile {feel.hard}
                </p>
                {people.size > 0 && (
                  <p style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 6 }}>
                    <Users size={14} /> {[...people.entries()].map(([n, c]) => `${n} (${c})`).join(", ")}
                  </p>
                )}
                {mine.filter((l) => l.note || l.media_path).slice(0, 4).map((l, i) => (
                  <div key={i} className={a.msg}>
                    <p style={{ fontSize: 12, fontWeight: 700, color: "var(--nl-muted)" }}>
                      {fmtShort(l.day + "T12:00:00Z")}
                      {l.feeling ? ` · ${feelingLabel(l.feeling)}` : ""}
                      {l.done_by ? ` · ${l.done_by}` : ""}
                    </p>
                    {l.note}
                    {l.media_path && l.media_kind === "video" && <video src={urls.get(l.media_path)} controls playsInline preload="none" />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {l.media_path && l.media_kind === "image" && <img src={urls.get(l.media_path)} alt="" />}
                  </div>
                ))}
              </div>
            </div>

            <details style={{ marginTop: 12 }}>
              <summary style={{ cursor: "pointer", fontWeight: 650, fontSize: 14, minHeight: 36 }}>Ajuster pour ce duo (niveau, fréquence, consigne, statut)</summary>
              <div style={{ display: "grid", gap: 12, marginTop: 10 }}>
                {lv.length > 0 && <LevelControl exerciseId={e.id} current={e.current_level} levels={lv} />}
                <AutosaveScope initialAt={e.updated_at} showStamp={false}>
                  <FieldGrid>
                    <TextField target={ef("instructions")} label="Consigne pour ce duo" initial={e.instructions} multiline rows={2} full />
                    <SelectField target={ef("frequency_type")} label="Type de fréquence" initial={e.frequency_type} options={FREQ_TYPES} />
                    <NumberField target={ef("frequency_target")} label="Combien de fois" initial={e.frequency_target} min={1} max={14} />
                    <NumberField target={ef("duration_minutes")} label="Durée (minutes)" initial={e.duration_minutes} min={1} max={180} />
                    <TextField target={ef("end_date")} label="Date de fin indicative" type="date" initial={e.end_date} />
                    {lv.length === 0 && <TextField target={ef("level_label")} label="Niveau (texte libre)" initial={e.level_label} />}
                  </FieldGrid>
                </AutosaveScope>
                <ExerciseStatusButtons id={e.id} status={e.status} path={`/admin/dossiers/${dogId}`} />
                {ch.length > 0 && (
                  <ul className={a.history}>
                    {ch.map((c) => (
                      <li key={c.id}>
                        <div>
                          <p style={{ fontWeight: 600 }}>{fmtStamp(c.created_at)}</p>
                        </div>
                        <div>
                          <p>
                            <strong>{FIELD[c.field] ?? c.field}</strong> : <span className={a.diffOld}>{show(c.old_value)}</span> → <span className={a.diffNew}>{show(c.new_value)}</span>
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          </div>
        );
      })}

      {(pauses ?? []).length > 0 && (
        <Card tone="lock">
          <p style={{ fontWeight: 650, display: "flex", gap: 8, alignItems: "center" }}>
            <CirclePause size={16} /> Pauses déclarées par le client
          </p>
          <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 14, lineHeight: 1.7 }}>
            {(pauses ?? []).map((p) => (
              <li key={p.id}>
                Du {fmtShort(p.start_date + "T12:00:00Z")} au {fmtShort(p.end_date + "T12:00:00Z")}
                {p.reason ? ` : ${p.reason}` : ""}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
