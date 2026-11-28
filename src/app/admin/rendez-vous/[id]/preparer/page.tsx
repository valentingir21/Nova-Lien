import { notFound } from "next/navigation";
import { ArrowLeft, Backpack, Footprints, Info, MapPin, MessageSquareHeart, Navigation, NotebookPen, Target } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrl } from "@/lib/storage";
import { addDays, fmtHour, fmtLong, fmtShort, parisYmd } from "@/lib/domain/dates";
import { evolutionSentence, loadEvolution } from "@/lib/domain/mentalLoad";
import { frequencyLabel } from "@/lib/domain/exercises";
import { APPOINTMENT_TYPES, EQUIPMENT, EXPECTATIONS, labelOf, labelsOf, PRIORITIES } from "@/lib/schemas/options";
import { Badge, ButtonLink, Card } from "@/components/private/ui";
import { DogAvatar } from "@/components/private/espace/DogAvatar";
import { openReportForAppointment } from "@/app/admin/actions";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Préparer ma séance" };

/** « Préparer ma séance » : l'essentiel sur un écran de téléphone, à lire dans la voiture avant de sonner. */
export default async function PrepPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: appt } = await supabase
    .from("appointments")
    .select("id, dog_id, starts_at, duration_min, type, status, place_label, place_address, gps_url, equipment, pre_instructions, dogs(id, name, photo_path, clients(first_name, last_name, phone))")
    .eq("id", id)
    .maybeSingle();
  if (!appt) notFound();
  const dog = appt.dogs as unknown as { id: string; name: string; photo_path: string | null; clients: { first_name: string; last_name: string; phone: string | null } };
  const today = parisYmd();
  const [photo, { data: problems }, { data: checkins }, { data: objectives }, { data: lastRep }, { data: fb }, { data: exs }, { data: logs }] = await Promise.all([
    signedUrl(supabase, "dog-photos", dog.photo_path),
    supabase.from("duo_problems").select("id, problem, mental_load").eq("dog_id", dog.id),
    supabase.from("problem_checkins").select("problem_id, value, created_at").eq("dog_id", dog.id),
    supabase.from("duo_objectives").select("priorities, top_expectation").eq("dog_id", dog.id).maybeSingle(),
    supabase.from("session_reports").select("id, goal, vigilance, session_date").eq("dog_id", dog.id).lt("session_date", appt.starts_at).order("session_date", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("client_feedback").select("rating, between_text, questions, submitted_at").eq("dog_id", dog.id).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("duo_exercises").select("id, title, frequency_type, frequency_target").eq("dog_id", dog.id).eq("status", "active"),
    supabase.from("exercise_logs").select("exercise_id, day, feeling").eq("dog_id", dog.id).gte("day", addDays(today, -14)),
  ]);
  const where = appt.place_address || appt.place_label;
  const maps = appt.gps_url || (where ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}` : null);
  const evo = loadEvolution((problems ?? []).filter((p) => p.problem.trim()), checkins ?? []).sort((x, y) => (y.latest ?? y.bilan ?? 0) - (x.latest ?? x.bilan ?? 0));
  const tel = dog.clients.phone?.replace(/[^\d+]/g, "");
  return (
    <div className={a.prep}>
      <ButtonLink href="/admin/rendez-vous" variant="ghost" size="sm">
        <ArrowLeft size={16} /> Agenda
      </ButtonLink>
      <header style={{ display: "flex", gap: 14, alignItems: "center", margin: "10px 0 14px" }}>
        <DogAvatar src={photo} name={dog.name} size={72} radius={999} />
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: 26 }}>
            {dog.name} et {dog.clients.first_name}
          </h1>
          <p style={{ color: "var(--nl-body)" }}>
            {labelOf(APPOINTMENT_TYPES, appt.type)}, {fmtLong(appt.starts_at)} à {fmtHour(appt.starts_at)}
          </p>
          <Badge tone={appt.status === "confirmed" ? "success" : "warm"} dot>
            {appt.status === "confirmed" ? "Confirmé par le client" : appt.status === "to_confirm" ? "Pas encore confirmé" : "Réalisé"}
          </Badge>
        </div>
      </header>
      <div style={{ display: "grid", gap: 10 }}>
        <Card tone="cream">
          <p className={a.vueTitle}>
            <MapPin size={14} style={{ verticalAlign: -2 }} /> Lieu
          </p>
          <p style={{ fontWeight: 650 }}>{appt.place_label ?? "Lieu non précisé"}</p>
          {appt.place_address && <p style={{ fontSize: 14.5 }}>{appt.place_address}</p>}
          <div className={a.contactRow} style={{ marginTop: 10 }}>
            {maps && (
              <ButtonLink href={maps} target="_blank" rel="noopener noreferrer" size="sm">
                <Navigation size={15} /> Itinéraire
              </ButtonLink>
            )}
            {tel && (
              <ButtonLink href={`tel:${tel}`} variant="secondary" size="sm">
                Appeler {dog.clients.first_name}
              </ButtonLink>
            )}
          </div>
        </Card>
        {(appt.equipment.length > 0 || appt.pre_instructions) && (
          <Card>
            <p className={a.vueTitle}>
              <Backpack size={14} style={{ verticalAlign: -2 }} /> Matériel et consignes
            </p>
            {appt.equipment.length > 0 && <p>{appt.equipment.map((e) => labelOf(EQUIPMENT, e)).join(", ")}</p>}
            {appt.pre_instructions && <p style={{ fontSize: 14.5, color: "var(--nl-body)", marginTop: 4 }}>{appt.pre_instructions}</p>}
          </Card>
        )}
        <Card>
          <p className={a.vueTitle}>
            <Target size={14} style={{ verticalAlign: -2 }} /> Problématiques et objectifs
          </p>
          {evo.slice(0, 4).map((e) => (
            <p key={e.id} style={{ fontSize: 14.5, padding: "4px 0" }}>
              {evolutionSentence(e)}
            </p>
          ))}
          {objectives?.top_expectation && (
            <p style={{ marginTop: 6, fontSize: 14.5 }}>
              <strong>Attente principale :</strong> {labelOf(EXPECTATIONS, objectives.top_expectation)}
            </p>
          )}
          {labelsOf(PRIORITIES, objectives?.priorities ?? []).length > 0 && (
            <p style={{ fontSize: 14.5 }}>
              <strong>Ce qui compte :</strong> {labelsOf(PRIORITIES, objectives?.priorities ?? []).join(", ")}
            </p>
          )}
          {lastRep && (
            <p style={{ fontSize: 14.5, marginTop: 6 }}>
              <strong>Séance précédente ({fmtShort(lastRep.session_date)}) :</strong> {lastRep.goal ?? "objectif non précisé"}
              {lastRep.vigilance ? ` Vigilance : ${lastRep.vigilance.slice(0, 160)}` : ""}
            </p>
          )}
        </Card>
        <Card tone="mist">
          <p className={a.vueTitle}>
            <Footprints size={14} style={{ verticalAlign: -2 }} /> Devoirs en cours (14 derniers jours)
          </p>
          {(exs ?? []).length === 0 && <p style={{ fontSize: 14.5 }}>Aucun exercice en cours.</p>}
          {(exs ?? []).map((e) => {
            const mine = (logs ?? []).filter((l) => l.exercise_id === e.id);
            const days = new Set(mine.map((l) => l.day)).size;
            const hard = mine.filter((l) => l.feeling === "hard").length;
            return (
              <p key={e.id} style={{ fontSize: 14.5, padding: "4px 0" }}>
                <strong>{e.title}</strong> ({frequencyLabel(e.frequency_type, e.frequency_target).toLowerCase()}) : {days} jour{days > 1 ? "s" : ""}
                {hard ? `, ${hard} « difficile »` : ""}
              </p>
            );
          })}
        </Card>
        <Card>
          <p className={a.vueTitle}>
            <MessageSquareHeart size={14} style={{ verticalAlign: -2 }} /> Dernier retour du client
          </p>
          {fb ? (
            <>
              {fb.rating && <Badge tone="sage">Ressenti {fb.rating}/10</Badge>}
              {fb.between_text && <p style={{ fontSize: 14.5, marginTop: 6 }}>« {fb.between_text} »</p>}
              {fb.questions && (
                <p style={{ fontSize: 14.5, marginTop: 6 }}>
                  <Info size={14} style={{ verticalAlign: -2 }} /> <strong>Ses questions :</strong> {fb.questions}
                </p>
              )}
            </>
          ) : (
            <p style={{ fontSize: 14.5, color: "var(--nl-muted)" }}>Pas encore de retour.</p>
          )}
        </Card>
        <form action={openReportForAppointment.bind(null, appt.id)}>
          <button type="submit" className={a.primaryAction} style={{ width: "100%", justifyContent: "center", minHeight: 52 }}>
            <NotebookPen size={17} /> Rédiger le compte rendu de cette séance
          </button>
        </form>
      </div>
    </div>
  );
}
