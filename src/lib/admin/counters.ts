import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { addDays, parisToUtc, parisYmd } from "@/lib/domain/dates";
import { countToWrite } from "@/lib/domain/counters";

/**
 * Comptes rendus à rédiger : séances passées (60 derniers jours) sans compte
 * rendu, plus les brouillons. SOURCE UNIQUE pour la navigation et le tableau de bord.
 */
export async function reportsToWrite(supabase: ServerSupabase) {
  const today = parisYmd();
  const since = parisToUtc(addDays(today, -60)).toISOString();
  const [past, drafts] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, starts_at, type, status, dogs(id, name, photo_path, clients(first_name, last_name)), session_reports!session_reports_appointment_id_fkey(id)")
      .gte("starts_at", since)
      .lt("starts_at", new Date().toISOString())
      .in("status", ["done", "confirmed", "to_confirm"])
      .order("starts_at", { ascending: false }),
    supabase
      .from("session_reports")
      .select("id, session_number, session_total, session_date, updated_at, dogs(id, name, photo_path, clients(first_name, last_name))")
      .eq("status", "draft")
      .order("updated_at", { ascending: false }),
  ]);
  const { toWrite, count } = countToWrite(past.data ?? [], drafts.data ?? []);
  return { toWrite, drafts: drafts.data ?? [], count };
}
