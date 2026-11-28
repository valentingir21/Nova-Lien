import Link from "next/link";
import { ArrowDown, ArrowUp, CircleCheck, FileText, Flag, Lightbulb, OctagonPause, Target, TrendingUp, TriangleAlert } from "lucide-react";
import type { ExerciseView } from "@/lib/espace/exercise-types";
import { MediaPlayer } from "./MediaPlayer";
import { EquipmentList } from "./parts";
import s from "./exercises.module.css";

function Box({ icon: Icon, title, children, tone }: { icon: typeof Target; title: string; children: React.ReactNode; tone?: "success" | "stop" }) {
  return (
    <div className={`${s.box} ${tone === "success" ? s.boxSuccess : tone === "stop" ? s.boxStop : ""}`}>
      <h3>
        <Icon size={17} strokeWidth={1.7} color={tone === "stop" ? undefined : "var(--nl-sage-deep)"} /> {title}
      </h3>
      {children}
    </div>
  );
}

/**
 * Contenu d'une fiche d'exercice (objectif, pourquoi, médias, étapes, critères,
 * échelle des niveaux, variantes). Partagé entre l'espace client et l'aperçu
 * « comme le client le verra » de l'éditeur de modèles.
 */
export function SheetContent({ ex, resourceHref, narrow }: { ex: ExerciseView; resourceHref: (id: string) => string; /** Une seule colonne (aperçu « téléphone » de l'éditeur). */ narrow?: boolean }) {
  const g2 = narrow ? `${s.grid2} ${s.grid1}` : s.grid2;
  const t = ex.template;
  const hasLevels = ex.levels.length > 0;
  return (
    <>
        {ex.instructions && (
          <Box icon={Flag} title="La consigne d'Amandine pour vous">
            <p>{ex.instructions}</p>
          </Box>
        )}
        {(t?.objective || t?.why) && (
          <div className={g2}>
            {t?.objective && (
              <Box icon={Target} title="L'objectif">
                <p>{t.objective}</p>
              </Box>
            )}
            {t?.why && (
              <Box icon={Lightbulb} title="Pourquoi on fait cet exercice">
                <p>{t.why}</p>
              </Box>
            )}
          </div>
        )}

        {(ex.media.length > 0 || ex.resource) && (
          <section className={s.section} style={{ marginTop: 14 }} aria-labelledby="demo">
            <h2 className={s.sectionTitle} id="demo" style={{ marginBottom: 10 }}>
              En images
            </h2>
            {ex.media.length > 0 && <MediaPlayer items={ex.media} />}
            {ex.resource && (
              <Link href={resourceHref(ex.resource.id)} className={s.helpBtn} style={{ textDecoration: "none", marginTop: 8 }}>
                <FileText size={22} strokeWidth={1.5} />
                <span>
                  Fiche : {ex.resource.title}
                  <small>À ouvrir ou télécharger</small>
                </span>
              </Link>
            )}
          </section>
        )}

        {(t?.equipment?.length || t?.setup) && (
          <section className={s.section} style={{ marginTop: 14 }} aria-labelledby="prep">
            <h2 className={s.sectionTitle} id="prep" style={{ marginBottom: 8 }}>
              Avant de commencer
            </h2>
            {t?.equipment?.length ? <EquipmentList items={t.equipment} /> : null}
            {t?.setup && (
              <div className={s.tip}>
                <Lightbulb size={18} strokeWidth={1.6} />
                <span style={{ whiteSpace: "pre-line" }}>{t.setup}</span>
              </div>
            )}
          </section>
        )}

        {t?.steps?.length ? (
          <section className={s.section} style={{ marginTop: 14 }} aria-labelledby="etapes">
            <h2 className={s.sectionTitle} id="etapes" style={{ marginBottom: 10 }}>
              Les étapes
            </h2>
            <ol className={s.steps}>
              {t.steps.map((st, i) => (
                <li key={i}>
                  <span>
                    {st.body}
                    {st.tip && <span style={{ display: "block", fontSize: 14, color: "var(--nl-muted)", marginTop: 4 }}>Astuce : {st.tip}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {(t?.success || t?.mistakes || t?.stress || t?.stopIf) && (
          <div className={g2} style={{ marginTop: 6 }}>
            {t?.success && (
              <Box icon={CircleCheck} title="C'est réussi quand…" tone="success">
                <p>{t.success}</p>
              </Box>
            )}
            {t?.mistakes && (
              <Box icon={TriangleAlert} title="Les erreurs fréquentes">
                <p>{t.mistakes}</p>
              </Box>
            )}
            {(t?.stress || t?.stopIf) && (
              <Box icon={OctagonPause} title="Signaux à surveiller : arrêtez et reprenez plus tard si…" tone="stop">
                <p>{[t?.stopIf, t?.stress].filter(Boolean).join("\n\n")}</p>
              </Box>
            )}
          </div>
        )}

        {hasLevels && (
          <section className={s.section} style={{ marginTop: 14 }} aria-labelledby="niveaux">
            <h2 className={s.sectionTitle} id="niveaux" style={{ marginBottom: 12 }}>
              L&apos;échelle des niveaux
            </h2>
            <ol className={s.ladder}>
              {ex.levels.map((l) => {
                const cur = ex.currentLevel ?? 1;
                const state = l.position < cur ? "past" : l.position === cur ? "now" : "future";
                return (
                  <li key={l.position} className={state === "past" ? s.ladderPast : state === "now" ? s.ladderNow : s.ladderFuture} aria-current={state === "now" ? "step" : undefined}>
                    <span className={s.ladderDot}>{state === "past" ? "✓" : l.position}</span>
                    <div>
                      <p className={s.ladderName}>
                        Niveau {l.position} : {l.name}
                        {state === "now" && " (en cours)"}
                      </p>
                      {l.context && <p className={s.ladderCtx}>{l.context}</p>}
                      {state === "now" && (l.advance || l.back) && (
                        <div className={s.ladderNowBox}>
                          {l.advance && (
                            <div className={`${s.box} ${s.boxSuccess}`}>
                              <h3>
                                <ArrowUp size={16} /> Quand passer au suivant
                              </h3>
                              <p>{l.advance}</p>
                            </div>
                          )}
                          {l.back && (
                            <div className={s.box}>
                              <h3>
                                <ArrowDown size={16} /> Quand revenir en arrière
                              </h3>
                              <p>{l.back}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {(t?.easier || t?.harder) && (
          <div className={g2}>
            {t?.easier && (
              <Box icon={ArrowDown} title="Variante plus facile">
                <p>{t.easier}</p>
              </Box>
            )}
            {t?.harder && (
              <Box icon={TrendingUp} title="Variante plus difficile">
                <p>{t.harder}</p>
              </Box>
            )}
          </div>
        )}

    </>
  );
}
