import { notFound } from "next/navigation";
import { getEspaceContext } from "@/lib/auth";
import { env } from "@/lib/env";
import { loadExercises } from "@/lib/espace/exercises";
import { addDays } from "@/lib/domain/dates";
import { TrainButton } from "@/components/private/exercises/TrainButton";

export const metadata = { title: "Je m'entraîne" };

/** Lien direct vers le mode guidé (depuis une notification par exemple). */
export default async function TrainPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { duo }] = await Promise.all([params, getEspaceContext()]);
  const data = await loadExercises(duo.id);
  const ex = data.exercises.find((e) => e.id === id && e.status === "active");
  if (!ex) notFound();
  const logs = data.logs.filter((l) => l.day >= addDays(data.today, -7)).map((l) => ({ exercise_id: l.exercise_id, day: l.day, slot: l.slot, feeling: l.feeling }));
  return (
    <TrainButton
      exercise={ex}
      dogId={duo.id}
      dogName={duo.name}
      today={data.today}
      household={data.household}
      logs={logs}
      maxVideoMb={env.videoMaxMb}
      autoOpen
      closeHref={`/espace-client/exercices/${ex.id}`}
    />
  );
}
