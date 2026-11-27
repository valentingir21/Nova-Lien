import Image from "next/image";
import { Activity, Dog, HeartPulse, House, ListChecks, PawPrint, Sprout, Stethoscope, UserRound } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dogPhotoUrl } from "@/lib/espace/data";
import { DOG_SECTIONS, OWNER_SECTIONS } from "@/lib/schemas/duoSections";
import { Card, Collapsible, EmptyState, Notice } from "@/components/private/ui";
import { InfoList } from "@/components/private/espace/InfoList";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Mon duo" };

const icons = { informations: Dog, developpement: Sprout, regles: House, besoins: Activity, bases: ListChecks };

export default async function DuoPage() {
  const { duo } = await getEspaceContext();
  const supabase = await createClient();
  const [{ data: dog }, { data: client }, { data: problems }, photo] = await Promise.all([
    supabase.from("dogs").select("*").eq("id", duo.id).single(),
    supabase
      .from("clients")
      .select("first_name, last_name, email, phone, address, housing, household, daily_caregiver, first_dog, discovery_source, previous_educator, recent_changes, bilan_date")
      .eq("id", duo.client_id)
      .single(),
    supabase.from("duo_problems").select("id, problem, since, situations, actions_taken, human_attitude, mental_load").eq("dog_id", duo.id).order("position"),
    dogPhotoUrl(duo.photo_path),
  ]);
  if (!dog || !client) return null;
  const subtitle = [dog.breed, dog.age_text, dog.sex === "female" ? "Femelle" : dog.sex === "male" ? "Mâle" : null].filter(Boolean).join(" · ");

  return (
    <>
      <div className={`${s.duoHero} ${photo ? "" : s.duoHeroEmpty}`}>
        {photo ? <Image src={photo} alt={`Photo de ${dog.name}`} fill sizes="(max-width: 900px) 100vw, 1000px" priority /> : <Dog size={72} strokeWidth={1} />}
        {photo && <div className={s.duoHeroShade} />}
        <div className={s.duoHeroText} style={photo ? undefined : { color: "var(--nl-ink)" }}>
          <h1 style={photo ? undefined : { color: "var(--nl-ink)" }}>{dog.name}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <h2 className={s.sectionGroupTitle}>Carte d&apos;identité de {dog.name}</h2>
      {DOG_SECTIONS.map((sec, i) => (
        <Collapsible key={sec.id} title={sec.title} hint={sec.hint} icon={icons[sec.id as keyof typeof icons]} defaultOpen={i === 0}>
          <InfoList section={sec} row={dog as unknown as Record<string, unknown>} />
        </Collapsible>
      ))}

      <h2 className={s.sectionGroupTitle}>Ce que nous travaillons ensemble</h2>
      {dog.vet_check_needed && (
        <div style={{ marginBottom: 12 }}>
          <Notice icon={Stethoscope} tone="warn">
            Un passage chez le vétérinaire est conseillé avant de commencer le travail, pour écarter toute douleur ou cause médicale.
          </Notice>
        </div>
      )}
      {(problems ?? []).length === 0 ? (
        <EmptyState icon={PawPrint} title="Rien à signaler pour l'instant" text="Les points travaillés ensemble apparaîtront ici après le bilan." />
      ) : (
        <div className={s.problems}>
          {(problems ?? []).map((p, i) => (
            <Card key={p.id} tone={i % 3 === 1 ? "cream" : "white"}>
              <p className={s.problemTitle}>{p.problem}</p>
              <dl className={s.problemRows}>
                {p.since && (
                  <div>
                    <dt>Depuis quand</dt>
                    <dd>{p.since}</dd>
                  </div>
                )}
                {p.situations && (
                  <div>
                    <dt>Dans quelles situations</dt>
                    <dd>{p.situations}</dd>
                  </div>
                )}
                {p.actions_taken && (
                  <div>
                    <dt>Ce qui a déjà été essayé</dt>
                    <dd>{p.actions_taken}</dd>
                  </div>
                )}
                {p.human_attitude && (
                  <div>
                    <dt>De votre côté</dt>
                    <dd>{p.human_attitude}</dd>
                  </div>
                )}
              </dl>
              {p.mental_load && (
                <div className={s.load}>
                  <div className={s.loadHead}>
                    <span>Charge mentale ressentie</span>
                    <span>{p.mental_load}/10</span>
                  </div>
                  <div className={s.loadTrack} role="img" aria-label={`Charge mentale : ${p.mental_load} sur 10`}>
                    <span className={s.loadMark} style={{ left: `${((p.mental_load - 1) / 9) * 100}%` }} />
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <h2 className={s.sectionGroupTitle}>Ma fiche</h2>
      {OWNER_SECTIONS.map((sec) => (
        <Collapsible key={sec.id} title={sec.title} icon={sec.id === "foyer" ? House : UserRound}>
          <InfoList section={sec} row={client as unknown as Record<string, unknown>} />
        </Collapsible>
      ))}
      <p style={{ fontSize: 13, color: "var(--nl-muted)", marginTop: 14, display: "flex", gap: 6, alignItems: "center" }}>
        <HeartPulse size={14} strokeWidth={1.6} /> Une information à corriger ? Signalez-la à Amandine lors de votre prochaine séance ou dans « Mon retour ».
      </p>
    </>
  );
}
