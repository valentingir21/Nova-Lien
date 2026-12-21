import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyClient } from "@/lib/notifications/notify";
import { reportPublishedEmail } from "@/lib/notifications/templates";
import { appUrl } from "@/lib/url";

/**
 * Effets d'une publication de compte rendu (manuelle ou programmée) :
 * - les exercices remplacés par ceux du nouveau compte rendu sont clôturés ;
 * - le client reçoit la notification (cloche) et l'e-mail s'il l'accepte.
 * À appeler uniquement après une vérification de droits (admin ou cron).
 */
export async function afterReportPublished(reportId: string): Promise<string | undefined> {
  const db = createAdminClient();
  const { data: r } = await db
    .from("session_reports")
    .select("id, dog_id, session_number, session_total, status, dogs(name, client_id, clients(first_name))")
    .eq("id", reportId)
    .single();
  if (!r || r.status !== "published") return;
  const { data: fresh } = await db.from("duo_exercises").select("id, template_id, title").eq("report_id", r.id).eq("status", "active");
  for (const ex of fresh ?? []) {
    let q = db
      .from("duo_exercises")
      .update({ status: "done", closed_at: new Date().toISOString() })
      .eq("dog_id", r.dog_id)
      .eq("status", "active")
      .neq("id", ex.id)
      .or(`report_id.is.null,report_id.neq.${r.id}`);
    q = ex.template_id ? q.eq("template_id", ex.template_id) : q.eq("title", ex.title);
    await q;
  }
  const dog = r.dogs as unknown as { name: string; client_id: string; clients: { first_name: string } };
  const { data: prof } = await db.from("profiles").select("id").eq("client_id", dog.client_id).maybeSingle();
  if (!prof) return "pas de compte client";
  const label = r.session_number && r.session_total ? `${r.session_number}/${r.session_total}` : null;
  const url = `/espace-client/seances/${r.id}`;
  const res = await notifyClient({
    clientId: dog.client_id,
    dogId: r.dog_id,
    kind: "report_published",
    title: `Compte rendu ${label ? `de la séance ${label}` : "de séance"} disponible`,
    body: `Le carnet de ${dog.name} s'est enrichi, avec vos exercices jusqu'à la prochaine fois.`,
    url,
    section: "seances",
    dedupeKey: `report:${r.id}`,
    email: reportPublishedEmail({ firstName: dog.clients.first_name, dogName: dog.name, sessionLabel: label, url: `${appUrl()}${url}` }),
  });
  return res.status;
}

/** Cron : publie les comptes rendus programmés dont l'heure est passée. */
export async function publishScheduledReports(): Promise<string[]> {
  const db = createAdminClient();
  const { data: due } = await db.from("session_reports").select("id").eq("status", "draft").lte("scheduled_publish_at", new Date().toISOString()).not("scheduled_publish_at", "is", null);
  const done: string[] = [];
  for (const r of due ?? []) {
    const { error } = await db.from("session_reports").update({ status: "published", scheduled_publish_at: null }).eq("id", r.id).eq("status", "draft");
    if (error) continue;
    await afterReportPublished(r.id);
    done.push(r.id);
  }
  return done;
}
