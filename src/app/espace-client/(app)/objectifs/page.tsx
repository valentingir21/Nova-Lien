import { BadgeCheck, CalendarCheck, Footprints, Gauge as GaugeIcon, Heart, PencilLine, Route, Sparkles, Star, Target } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadTimeline } from "@/lib/espace/timeline";
import { fmtShort } from "@/lib/domain/dates";
import { evolutionSentence, loadEvolution } from "@/lib/domain/mentalLoad";
import { COMMITMENT, EXPECTATIONS, labelOf, labelsOf, PRIORITIES } from "@/lib/schemas/options";
import { Card, Collapsible, EmptyState, PageHeader } from "@/components/private/ui";
import { ObjectivesForm } from "@/components/private/espace/ObjectivesForm";
import { Timeline } from "@/components/private/espace/Timeline";
import { Checkin } from "@/components/private/espace/Checkin";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Nos objectifs" };

export default async function ObjectifsPage() {
  const { duo, readOnly } = await getEspaceContext();
  const supabase = await createClient();
  const [{ data: obj }, timeline, { data: problems }, { data: checkins }, { count: sessions }, { data: logDays }, { data: ms }] = await Promise.all([
    supabase.from("duo_objectives").select("*").eq("dog_id", duo.id).maybeSingle(),
    loadTimeline(supabase, duo.id, { reportHref: (id) => `/espace-client/seances/${id}` }),
    supabase.from("duo_problems").select("id, problem, mental_load").eq("dog_id", duo.id).order("position"),
    supabase.from("problem_checkins").select("problem_id, value, created_at").eq("dog_id", duo.id).order("created_at"),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("dog_id", duo.id).eq("status", "done"),
    supabase.from("exercise_logs").select("day").eq("dog_id", duo.id),
    supabase.from("milestones").select("kind").eq("dog_id", duo.id),
  ]);
  const by = obj?.updated_by ? (await supabase.rpc("profile_name", { uid: obj.updated_by })).data : null;
  const priorities = labelsOf(PRIORITIES, obj?.priorities ?? []);
  const top = obj?.top_expectation ? labelOf(EXPECTATIONS, obj.top_expectation) : null;
  const commitment = labelsOf(COMMITMENT, obj?.commitment ?? []);
  const evo = loadEvolution((problems ?? []).filter((p) => p.problem.trim()), checkins ?? []);
  const counts = [
    { v: sessions ?? 0, l: `séance${(sessions ?? 0) > 1 ? "s" : ""} réalisée${(sessions ?? 0) > 1 ? "s" : ""}`, i: CalendarCheck },
    { v: new Set((logDays ?? []).map((d) => d.day)).size, l: "jours d'entraînement", i: Footprints },
    { v: (ms ?? []).filter((m) => m.kind === "level").length, l: "niveaux franchis", i: BadgeCheck },
    { v: (ms ?? []).filter((m) => m.kind === "win").length, l: "petites victoires", i: Sparkles },
  ];

  return (
    <>
      <PageHeader eyebrow="Ensemble" title="Nos objectifs" lead={`Ce qui compte pour vous et ${duo.name}, et le chemin déjà parcouru.`} />

      {/* 1. Synthèse visuelle */}
      <section aria-labelledby="compte">
        <h2 id="compte" className={s.sectionGroupTitle} style={{ marginTop: 0 }}>
          Ce qui compte le plus pour moi
        </h2>
        {priorities.length === 0 && !top ? (
          <EmptyState icon={Target} title="Vos objectifs arrivent bientôt" text="Remplissez le questionnaire ci-dessous, ou faites-le avec Amandine au bilan." />
        ) : (
          <div className={s.synthGrid}>
            {top && (
              <div className={`${s.synthCard} ${s.synthTop}`}>
                <Star size={20} strokeWidth={1.6} /> Mon attente principale : {top}
              </div>
            )}
            {priorities.map((p) => (
              <div key={p} className={s.synthCard}>
                <Heart size={18} strokeWidth={1.6} /> {p}
              </div>
            ))}
            {commitment.length > 0 && (
              <div className={s.synthCard} style={{ background: "var(--nl-cream)" }}>
                <Target size={18} strokeWidth={1.6} /> Mon engagement : {commitment.join(", ").toLowerCase()}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Le chemin parcouru */}
      <section aria-labelledby="chemin" id="progression">
        <h2 id="chemin" className={s.sectionGroupTitle}>
          Le chemin parcouru
        </h2>
        <div className={s.counters}>
          {counts.map((c) => (
            <div key={c.l} className={s.counter}>
              <c.i size={20} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} aria-hidden="true" />
              <strong>{c.v}</strong>
              <span>{c.l}</span>
            </div>
          ))}
        </div>
        <Card tone="cream" pad="lg" style={{ marginTop: 12 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14 }}>
            <Route size={22} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
            <h3 style={{ fontSize: 18 }}>Carnet de progression</h3>
          </div>
          <Timeline items={timeline} byWeek />
        </Card>
      </section>

      {/* 3. Où en êtes-vous aujourd'hui ? */}
      {evo.length > 0 && (
        <section aria-labelledby="aujourdhui">
          <h2 id="aujourdhui" className={s.sectionGroupTitle}>
            Où en êtes-vous aujourd&apos;hui ?
          </h2>
          <p style={{ fontSize: 14.5, color: "var(--nl-body)", marginBottom: 12 }}>
            Une fois par semaine, dites comment vous vivez chaque sujet. C&apos;est la meilleure preuve du chemin parcouru, et Amandine le voit.
          </p>
          <div className={s.evo}>
            {evo.map((e) => (
              <Card key={e.id}>
                <div className={s.evoHead}>
                  <p className={s.evoTitle}>{e.problem}</p>
                  {e.delta !== null && e.delta !== 0 && (
                    <span className={s.evoDelta}>{e.delta < 0 ? `${-e.delta} point${-e.delta > 1 ? "s" : ""} de moins qu'au bilan` : `${e.delta} point${e.delta > 1 ? "s" : ""} de plus qu'au bilan`}</span>
                  )}
                </div>
                {(e.bilan || e.latest) && (
                  <div className={s.evoBars} role="img" aria-label={evolutionSentence(e)}>
                    {e.bilan && (
                      <>
                        <span>Au bilan</span>
                        <span className={s.evoBar}>
                          <span style={{ width: `${e.bilan * 10}%` }} />
                        </span>
                        <span>{e.bilan}</span>
                      </>
                    )}
                    {e.latest && (
                      <>
                        <span>{e.latestAt ? `Le ${fmtShort(e.latestAt)}` : "Aujourd'hui"}</span>
                        <span className={`${s.evoBar} ${s.evoBarNow}`}>
                          <span style={{ width: `${e.latest * 10}%` }} />
                        </span>
                        <span>{e.latest}</span>
                      </>
                    )}
                  </div>
                )}
                {e.canCheckin ? (
                  <Checkin problemId={e.id} dogId={duo.id} initial={e.latest ?? e.bilan ?? 5} readOnly={readOnly} />
                ) : (
                  <p style={{ fontSize: 13, color: "var(--nl-muted)", marginTop: 10, display: "flex", gap: 6, alignItems: "center" }}>
                    <GaugeIcon size={14} /> Prochaine réévaluation possible le {fmtShort(e.nextCheckinAt!)}.
                  </p>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* 4. Le questionnaire, replié */}
      <div style={{ marginTop: 24 }}>
        <Collapsible title="Modifier mes réponses" hint="Le questionnaire complet, enregistré automatiquement" icon={PencilLine}>
          <ObjectivesForm dogId={duo.id} initial={obj} stampBy={by} readOnly={readOnly} />
        </Collapsible>
      </div>
    </>
  );
}
