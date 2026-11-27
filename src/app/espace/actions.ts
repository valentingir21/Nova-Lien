"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertClient, DUO_COOKIE, getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parisYmd, addDays } from "@/lib/domain/dates";
import { autoMilestones } from "@/lib/domain/progress";
import { adminInbox, sendNotification } from "@/lib/notifications/send";
import { adminAppointmentConfirmedEmail, adminFeedbackEmail, adminTestimonialEmail } from "@/lib/notifications/templates";
import { RGPD_VERSION } from "@/lib/schemas/options";
import { appUrl } from "@/lib/url";

type Result = { ok: true } | { ok: false; error: string };
const uuid = z.string().uuid();

/** Change le duo affiché (client avec plusieurs chiens). */
export async function selectDuo(dogId: string) {
  const viewer = await getViewer();
  if (!viewer || !uuid.safeParse(dogId).success) return;
  const supabase = await createClient();
  const { data } = await supabase.from("dogs").select("id").eq("id", dogId).maybeSingle();
  if (!data) return;
  (await cookies()).set(DUO_COOKIE, dogId, { path: "/", httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/espace", "layout");
}

/** Coche / décoche un devoir pour un jour donné (aujourd'hui par défaut). */
export async function toggleCheck(input: { homeworkId: string; dogId: string; day?: string; checked: boolean }): Promise<Result> {
  let viewer;
  try {
    viewer = await assertClient();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const p = z
    .object({ homeworkId: uuid, dogId: uuid, day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), checked: z.boolean() })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "Requête invalide." };
  const today = parisYmd();
  const day = p.data.day ?? today;
  if (day > today) return { ok: false, error: "On ne peut pas cocher un jour à venir." };
  if (day < addDays(today, -30)) return { ok: false, error: "Ce jour est trop ancien pour être modifié." };

  const supabase = await createClient();
  if (p.data.checked) {
    const { error } = await supabase
      .from("homework_checks")
      .upsert({ homework_id: p.data.homeworkId, dog_id: p.data.dogId, day, checked_by: viewer.userId }, { onConflict: "homework_id,day", ignoreDuplicates: true });
    if (error) return { ok: false, error: "La coche n'a pas pu être enregistrée." };
    await createAutoMilestones(p.data.dogId);
  } else {
    const { error } = await supabase.from("homework_checks").delete().eq("homework_id", p.data.homeworkId).eq("day", day);
    if (error) return { ok: false, error: "La coche n'a pas pu être retirée." };
  }
  revalidatePath("/espace", "layout");
  return { ok: true };
}

/** Jalons automatiques (premier exercice, première semaine, mi-parcours). */
async function createAutoMilestones(dogId: string) {
  // Écriture par le client secret APRÈS vérification de propriété via la RLS.
  const supabase = await createClient();
  const { data: owned } = await supabase.from("dogs").select("id").eq("id", dogId).maybeSingle();
  if (!owned) return;
  const db = createAdminClient();
  const [{ data: checks }, { data: packages }, { data: appts }] = await Promise.all([
    db.from("homework_checks").select("day").eq("dog_id", dogId),
    db.from("packages").select("id, title, sessions_count").eq("dog_id", dogId),
    db.from("appointments").select("id, package_id, starts_at, status").eq("dog_id", dogId),
  ]);
  const list = autoMilestones({
    practicedDays: (checks ?? []).map((c) => c.day),
    packages: packages ?? [],
    appts: appts ?? [],
    today: parisYmd(),
  });
  if (list.length === 0) return;
  await db.from("milestones").upsert(
    list.map((m) => ({ dog_id: dogId, day: m.day, title: m.title, description: m.description, kind: "auto", auto_key: m.key })),
    { onConflict: "dog_id,auto_key", ignoreDuplicates: true },
  );
}

/** Le client confirme un rendez-vous ; Amandine est prévenue. */
export async function confirmAppointment(appointmentId: string): Promise<Result> {
  let viewer;
  try {
    viewer = await assertClient();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (!uuid.safeParse(appointmentId).success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_appointment", { appointment: appointmentId });
  if (error) return { ok: false, error: "Ce rendez-vous ne peut pas être confirmé." };

  const { data: a } = await supabase.from("appointments").select("starts_at, dog_id, dogs(name, clients(first_name, last_name))").eq("id", appointmentId).single();
  if (a) {
    const dog = a.dogs as unknown as { name: string; clients: { first_name: string; last_name: string } };
    await sendNotification("email", {
      kind: "appointment_confirmed_admin",
      to: await adminInbox(),
      relatedId: appointmentId,
      dedupeKey: `confirmed:${appointmentId}`,
      email: adminAppointmentConfirmedEmail({
        clientName: `${dog.clients.first_name} ${dog.clients.last_name}`.trim(),
        dogName: dog.name,
        startsAt: a.starts_at,
        url: `${appUrl()}/admin/dossiers/${a.dog_id}?onglet=rendez-vous`,
      }),
    });
  }
  void viewer;
  revalidatePath("/espace", "layout");
  return { ok: true };
}

/** Crée (si besoin) le retour de séance et renvoie son identifiant. */
export async function ensureFeedback(reportId: string, dogId: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await assertClient();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (!uuid.safeParse(reportId).success || !uuid.safeParse(dogId).success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("client_feedback").select("id").eq("report_id", reportId).maybeSingle();
  if (existing) return { ok: true, id: existing.id };
  const { data, error } = await supabase.from("client_feedback").insert({ report_id: reportId, dog_id: dogId }).select("id").single();
  if (error || !data) return { ok: false, error: "Le retour n'a pas pu être créé." };
  return { ok: true, id: data.id };
}

/** Envoie le retour à Amandine (les champs sont déjà enregistrés automatiquement). */
export async function submitFeedback(feedbackId: string): Promise<Result> {
  try {
    await assertClient();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (!uuid.safeParse(feedbackId).success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { data: fb, error } = await supabase
    .from("client_feedback")
    .update({ submitted_at: new Date().toISOString() })
    .eq("id", feedbackId)
    .select("id, rating, report_id, dog_id, dogs(name, clients(first_name, last_name))")
    .single();
  if (error || !fb) return { ok: false, error: "Le retour n'a pas pu être envoyé." };
  const dog = fb.dogs as unknown as { name: string; clients: { first_name: string; last_name: string } };
  await sendNotification("email", {
    kind: "feedback_admin",
    to: await adminInbox(),
    relatedId: fb.id,
    email: adminFeedbackEmail({
      clientName: `${dog.clients.first_name} ${dog.clients.last_name}`.trim(),
      dogName: dog.name,
      rating: fb.rating,
      url: `${appUrl()}/admin/comptes-rendus/${fb.report_id}`,
    }),
  });
  revalidatePath("/espace", "layout");
  return { ok: true };
}

/** Première connexion : consentement RGPD (obligatoire) et préférences. */
export async function completeOnboarding(_: unknown, form: FormData): Promise<{ error?: string } | undefined> {
  let viewer;
  try {
    viewer = await assertClient();
  } catch {
    return { error: "Cette étape est réservée au titulaire du compte." };
  }
  if (form.get("consent") !== "on") return { error: "Merci de cocher la case d'acceptation pour continuer." };
  const notifyEmail = form.get("notify_email") === "on";
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("client_preferences").upsert(
    {
      client_id: viewer.clientId,
      notify_email: notifyEmail,
      notify_sms: false,
      rgpd_consent_at: now,
      rgpd_consent_version: RGPD_VERSION,
      onboarded_at: now,
    },
    { onConflict: "client_id" },
  );
  if (error) return { error: "Vos choix n'ont pas pu être enregistrés. Réessayez." };
  // Statut « Actif » côté admin.
  await createAdminClient().from("clients").update({ activated_at: now }).eq("id", viewer.clientId).is("activated_at", null);
  redirect("/espace?bienvenue=1");
}

/** Avis / témoignage déposé par le client (publié après validation d'Amandine). */
export async function submitTestimonial(_: unknown, form: FormData): Promise<{ error?: string; ok?: boolean } | undefined> {
  let viewer;
  try {
    viewer = await assertClient();
  } catch {
    return { error: "Action réservée au client." };
  }
  const p = z
    .object({
      content: z.string().trim().min(20, "Quelques mots de plus ? (20 caractères minimum)").max(1500),
      author_name: z.string().trim().min(2, "Indiquez un prénom.").max(80),
      dog_id: uuid.nullable(),
    })
    .safeParse({ content: form.get("content"), author_name: form.get("author_name"), dog_id: form.get("dog_id") || null });
  if (!p.success) return { error: p.error.issues[0].message };
  const supabase = await createClient();
  let dogName: string | null = null;
  if (p.data.dog_id) {
    const { data } = await supabase.from("dogs").select("name").eq("id", p.data.dog_id).maybeSingle();
    dogName = data?.name ?? null;
  }
  const { error } = await supabase.from("testimonials").insert({
    client_id: viewer.clientId,
    dog_id: p.data.dog_id,
    author_name: p.data.author_name,
    dog_name: dogName,
    content: p.data.content,
  });
  if (error) return { error: "Votre avis n'a pas pu être envoyé." };
  await sendNotification("email", {
    kind: "testimonial_admin",
    to: await adminInbox(),
    email: adminTestimonialEmail({ clientName: p.data.author_name, url: `${appUrl()}/admin/temoignages` }),
  });
  revalidatePath("/espace/compte");
  return { ok: true };
}

/** Enregistre une photo / vidéo déposée dans le retour de séance. */
export async function addFeedbackMedia(input: { feedbackId: string; dogId: string; path: string; kind: "image" | "video" }): Promise<Result> {
  let viewer;
  try {
    viewer = await assertClient();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const p = z
    .object({ feedbackId: uuid, dogId: uuid, path: z.string().max(300), kind: z.enum(["image", "video"]) })
    .safeParse(input);
  if (!p.success || !p.data.path.startsWith(`${p.data.dogId}/feedback/`)) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { error } = await supabase.from("media").insert({
    dog_id: p.data.dogId,
    feedback_id: p.data.feedbackId,
    kind: p.data.kind,
    storage_path: p.data.path,
    uploaded_by: viewer.userId,
  });
  if (error) return { ok: false, error: "Le fichier n'a pas pu être ajouté." };
  revalidatePath("/espace/seances", "layout");
  return { ok: true };
}

export async function removeFeedbackMedia(mediaId: string): Promise<Result> {
  try {
    await assertClient();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (!uuid.safeParse(mediaId).success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { data } = await supabase.from("media").delete().eq("id", mediaId).select("storage_path").maybeSingle();
  if (data?.storage_path) await supabase.storage.from("media").remove([data.storage_path]);
  revalidatePath("/espace/seances", "layout");
  return { ok: true };
}

/** Changement de mot de passe depuis « Mon compte ». */
export async function changePassword(_: unknown, form: FormData): Promise<{ error?: string; info?: string } | undefined> {
  try {
    await assertClient();
  } catch {
    return { error: "Action réservée au titulaire du compte." };
  }
  const pwd = String(form.get("password") ?? "");
  if (pwd.length < 10 || !/[a-zA-Z]/.test(pwd) || !/\d/.test(pwd)) return { error: "10 caractères minimum, avec au moins une lettre et un chiffre." };
  if (pwd !== String(form.get("confirm") ?? "")) return { error: "Les deux mots de passe ne correspondent pas." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: pwd });
  if (error) return { error: error.code === "same_password" ? "Choisissez un mot de passe différent de l'actuel." : "Le mot de passe n'a pas pu être modifié." };
  return { info: "Votre mot de passe a bien été modifié." };
}

/** Demande de suppression du dossier (traitée par Amandine, double confirmation côté admin). */
export async function requestDeletion(): Promise<Result> {
  let viewer;
  try {
    viewer = await assertClient();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const supabase = await createClient();
  const { data: c } = await supabase.from("clients").select("first_name, last_name").eq("id", viewer.clientId).single();
  const name = `${c?.first_name ?? ""} ${c?.last_name ?? ""}`.trim();
  const safe = name.replace(/[&<>"']/g, "");
  await sendNotification("email", {
    kind: "deletion_request_admin",
    to: await adminInbox(),
    relatedId: viewer.clientId,
    email: {
      subject: `Demande de suppression de données : ${name}`,
      html: `<p>${safe} demande la suppression de son dossier et de ses données depuis son espace.</p><p>Dossier : ${appUrl()}/admin/dossiers?q=${encodeURIComponent(name)}</p><p>Rappel : la demande doit être traitée dans un délai d'un mois (RGPD).</p>`,
      text: `${name} demande la suppression de son dossier. ${appUrl()}/admin/dossiers`,
    },
  });
  return { ok: true };
}
