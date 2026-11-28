import Image from "next/image";
import {
  Activity,
  Cake,
  Dog,
  Frown,
  Heart,
  House,
  ListChecks,
  PawPrint,
  Phone,
  Ruler,
  Scale,
  ShieldCheck,
  Sprout,
  Stethoscope,
  UserRound,
  Venus,
  Mars,
} from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dogPhotoUrl } from "@/lib/espace/data";
import { DOG_SECTIONS, OWNER_SECTIONS } from "@/lib/schemas/duoSections";
import { Card, Collapsible, EmptyState, Notice } from "@/components/private/ui";
import { InfoList } from "@/components/private/espace/InfoList";
import { ContactEditor, CorrectionRequest } from "@/components/private/espace/DuoForms";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Mon duo" };

const icons = { informations: Dog, developpement: Sprout, regles: House, besoins: Activity, bases: ListChecks };

export default async function DuoPage() {
  const { duo, readOnly } = await getEspaceContext();
  const supabase = await createClient();
  const [{ data: dog }, { data: client }, { data: problems }, { data: priv }, photo] = await Promise.all([
    supabase.from("dogs").select("*").eq("id", duo.id).single(),
    supabase
      .from("clients")
      .select("first_name, last_name, email, phone, address, contact_preference, housing, household, daily_caregiver, first_dog, discovery_source, previous_educator, recent_changes, bilan_date")
      .eq("id", duo.client_id)
      .single(),
    supabase.from("duo_problems").select("id, problem, since, situations, actions_taken, mental_load").eq("dog_id", duo.id).order("position"),
    // « Attitude de l'humain » : seulement si Amandine l'a rendue visible (la RLS ne renvoie rien sinon).
    supabase.from("duo_problem_private").select("problem_id, human_attitude").eq("dog_id", duo.id).eq("visible_to_client", true),
    dogPhotoUrl(duo.photo_path),
  ]);
  if (!dog || !client) return null;
  const attitude = new Map((priv ?? []).map((p) => [p.problem_id, p.human_attitude]));
  const female = dog.sex === "female";
  const pills = [
    dog.age_text && { i: Cake, t: dog.age_text },
    dog.breed && { i: PawPrint, t: dog.breed },
    dog.weight && { i: Scale, t: dog.weight },
    dog.sex && { i: female ? Venus : Mars, t: female ? "Femelle" : "Mâle" },
    dog.sterilized !== null && { i: ShieldCheck, t: dog.sterilized ? (female ? "Stérilisée" : "Stérilisé") : female ? "Non stérilisée" : "Non stérilisé" },
    dog.adoption_age && { i: Ruler, t: `${female ? "Adoptée" : "Adopté"} à ${dog.adoption_age}` },
  ].filter(Boolean) as { i: typeof Cake; t: string }[];
  const vetTel = dog.vet_phone?.replace(/[^\d+]/g, "");

  return (
    <>
      <div className={s.duoHead}>
        <div className={`${s.duoHero} ${photo ? "" : s.duoHeroEmpty}`}>
          {photo ? <Image src={photo} alt={`Photo de ${dog.name}`} fill sizes="(max-width: 720px) 96px, 1000px" priority /> : <span className={s.duoInitial}>{dog.name.slice(0, 1)}</span>}
          {photo && <div className={s.duoHeroShade} />}
        </div>
        <div className={s.duoHeroText}>
          <h1>{dog.name}</h1>
          {client.first_name && <p>Le duo de {client.first_name}</p>}
        </div>
      </div>

      {pills.length > 0 && (
        <ul className={s.pills} aria-label={`Carte d'identité de ${dog.name}`}>
          {pills.map((p) => (
            <li key={p.t}>
              <p.i size={16} strokeWidth={1.6} aria-hidden="true" /> {p.t}
            </li>
          ))}
        </ul>
      )}

      <div className={s.likeGrid}>
        <Card tone="cream">
          <p className={s.likeTitle}>
            <Heart size={18} strokeWidth={1.6} /> Ce {female ? "qu'elle" : "qu'il"} aime
          </p>
          <p className="nl-prose" style={{ fontSize: 15 }}>
            {dog.likes || "Amandine le notera avec vous au fil des séances."}
          </p>
        </Card>
        <Card>
          <p className={s.likeTitle}>
            <Frown size={18} strokeWidth={1.6} /> Ce qui {female ? "la" : "le"} gêne
          </p>
          <p className="nl-prose" style={{ fontSize: 15 }}>
            {dog.dislikes || "Rien de noté pour l'instant."}
          </p>
        </Card>
        {(dog.vet || dog.health) && (
          <Card>
            <p className={s.likeTitle}>
              <Stethoscope size={18} strokeWidth={1.6} /> Santé et vétérinaire
            </p>
            {dog.health && (
              <p className="nl-prose" style={{ fontSize: 15 }}>
                {dog.health}
              </p>
            )}
            {dog.vet && <p style={{ fontSize: 14.5, marginTop: 6, color: "var(--nl-body)" }}>{dog.vet}</p>}
            {vetTel && (
              <a href={`tel:${vetTel}`} className={s.callBtn}>
                <Phone size={16} strokeWidth={1.7} /> Appeler le vétérinaire
              </a>
            )}
          </Card>
        )}
      </div>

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
                {attitude.get(p.id) && (
                  <div>
                    <dt>Votre ressenti</dt>
                    <dd>{attitude.get(p.id)}</dd>
                  </div>
                )}
              </dl>
              {p.mental_load && (
                <div className={s.load}>
                  <div className={s.loadHead}>
                    <span>Charge mentale au bilan</span>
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

      <h2 className={s.sectionGroupTitle}>Tout le détail</h2>
      {DOG_SECTIONS.map((sec) => (
        <Collapsible key={sec.id} title={sec.title} hint={sec.hint} icon={icons[sec.id as keyof typeof icons]}>
          <InfoList section={sec} row={dog as unknown as Record<string, unknown>} />
        </Collapsible>
      ))}

      <h2 className={s.sectionGroupTitle}>Ma fiche</h2>
      <Collapsible title="Mes coordonnées" hint="Modifiables par vous, Amandine est prévenue" icon={Phone} defaultOpen>
        <ContactEditor initial={{ phone: client.phone, address: client.address, preference: client.contact_preference }} readOnly={readOnly} />
      </Collapsible>
      {OWNER_SECTIONS.map((sec) => (
        <Collapsible key={sec.id} title={sec.title} icon={sec.id === "foyer" ? House : UserRound}>
          <InfoList section={sec} row={client as unknown as Record<string, unknown>} />
        </Collapsible>
      ))}
      <div style={{ marginTop: 16, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <CorrectionRequest dogId={duo.id} readOnly={readOnly} />
        <span style={{ fontSize: 13, color: "var(--nl-muted)" }}>Une information n&apos;est pas juste ? Amandine la corrigera.</span>
      </div>
    </>
  );
}
