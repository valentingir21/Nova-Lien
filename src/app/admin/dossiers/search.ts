"use server";

import { assertAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrls } from "@/lib/storage";

export type DuoRow = {
  dog_id: string;
  dog_name: string;
  photo: string | null;
  client_name: string;
  phone: string | null;
  status: "active" | "invited" | "not_invited" | "archived";
  next_appointment: string | null;
  package_total: number | null;
  package_used: number | null;
};

/** Recherche paginée des duos (index trigram + RPC search_duos). */
export async function searchDuos(q: string, filter: string, offset: number): Promise<{ rows: DuoRow[]; total: number }> {
  await assertAdmin();
  const supabase = await createClient();
  const { data } = await supabase.rpc("search_duos", {
    q: q.slice(0, 100),
    filter: ["active", "archived", "pending", "all"].includes(filter) ? filter : "active",
    lim: 24,
    off: Math.max(0, offset),
  });
  const list = data ?? [];
  const photos = await signedUrls(supabase, "dog-photos", list.map((r) => r.photo_path));
  return {
    total: Number(list[0]?.total_count ?? 0),
    rows: list.map((r) => ({
      dog_id: r.dog_id,
      dog_name: r.dog_name,
      photo: r.photo_path ? photos.get(r.photo_path) ?? null : null,
      client_name: `${r.client_first_name} ${r.client_last_name}`.trim(),
      phone: r.phone,
      status: r.archived_at ? "archived" : r.activated_at ? "active" : r.invited_at ? "invited" : "not_invited",
      next_appointment: r.next_appointment,
      package_total: r.package_total,
      package_used: r.package_used,
    })),
  };
}
