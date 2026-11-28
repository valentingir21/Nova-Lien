/**
 * Supprime tout ce que les tests e2e ont pu créer : tout ce qui porte le
 * préfixe « e2e- » (comptes Auth, dossiers et leurs fichiers, journaux,
 * demandes de contact). Appelé à la fin des tests e2e et par `seed:purge`.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function cleanupE2E(db: SupabaseClient<any>) {
  const { data: clients } = await db.from("clients").select("id").ilike("email", "e2e-%");
  const clientIds = (clients ?? []).map((c: { id: string }) => c.id);
  if (clientIds.length) {
    const { data: dogs } = await db.from("dogs").select("id").in("client_id", clientIds);
    for (const d of dogs ?? []) {
      for (const bucket of ["dog-photos", "media"]) {
        const { data: files } = await db.storage.from(bucket).list(d.id, { limit: 1000 });
        const paths = (files ?? []).filter((f: { id: string | null }) => f.id).map((f: { name: string }) => `${d.id}/${f.name}`);
        if (paths.length) await db.storage.from(bucket).remove(paths);
      }
    }
    await db.from("notification_log").delete().in("recipient", clientIds.map((c) => `client:${c}`));
    await db.from("clients").delete().in("id", clientIds);
  }
  await db.from("notification_log").delete().ilike("recipient", "e2e-%");
  // Notifications de la cloche créées par les tests sur les comptes de démo (réponses « Test e2e : … »).
  await db.from("client_notifications").delete().ilike("body", "Test e2e%");
  await db.from("contact_requests").delete().ilike("email", "e2e-%");
  let page = 1;
  for (;;) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 200 });
    const users = data?.users ?? [];
    for (const u of users) if (u.email?.startsWith("e2e-")) await db.auth.admin.deleteUser(u.id);
    if (users.length < 200) break;
    page++;
  }
  return { clients: clientIds.length };
}
