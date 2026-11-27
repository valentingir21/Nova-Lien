import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrls } from "@/lib/storage";
import { env } from "@/lib/env";
import { parisToUtc, parisYmd, addDays } from "@/lib/domain/dates";
import { PageHeader } from "@/components/private/ui";
import { QuickAdd } from "./QuickAdd";

export const metadata = { title: "Ajout rapide" };

export default async function QuickAddPage() {
  await requireAdmin();
  const supabase = await createClient();
  const today = parisYmd();
  const [{ data: dogs }, { data: todayReports }, { data: todayAppts }] = await Promise.all([
    supabase.from("dogs").select("id, name, photo_path, clients(first_name)").is("archived_at", null).order("updated_at", { ascending: false }).limit(200),
    supabase.from("session_reports").select("id, dog_id").gte("session_date", parisToUtc(today).toISOString()).lt("session_date", parisToUtc(addDays(today, 1)).toISOString()),
    supabase.from("appointments").select("dog_id").gte("starts_at", parisToUtc(today).toISOString()).lt("starts_at", parisToUtc(addDays(today, 1)).toISOString()),
  ]);
  const photos = await signedUrls(supabase, "dog-photos", (dogs ?? []).map((d) => d.photo_path));
  const todayDogs = new Set((todayAppts ?? []).map((a) => a.dog_id));
  const list = (dogs ?? [])
    .map((d) => ({
      id: d.id,
      name: d.name,
      owner: (d.clients as unknown as { first_name: string }).first_name,
      photo: d.photo_path ? photos.get(d.photo_path) ?? null : null,
      todayReport: (todayReports ?? []).find((r) => r.dog_id === d.id)?.id ?? null,
    }))
    .sort((x, y) => Number(todayDogs.has(y.id)) - Number(todayDogs.has(x.id)));
  return (
    <>
      <PageHeader eyebrow="Sur le terrain" title="Ajout rapide" lead="Une photo ou une vidéo pendant la séance, rangée au bon endroit en trois gestes. Les duos vus aujourd'hui sont en premier." />
      <QuickAdd dogs={list} maxMb={env.videoMaxMb} />
    </>
  );
}
