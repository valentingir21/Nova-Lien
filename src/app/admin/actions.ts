"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin, PREVIEW_COOKIE } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fmtHour, fmtLong, parisToUtc, parisYmd } from "@/lib/domain/dates";
import { numberSessions } from "@/lib/domain/progress";
import { sendNotification } from "@/lib/notifications/send";
import { afterReportPublished } from "@/lib/admin/publish";
import { notifyClient } from "@/lib/notifications/notify";
import { appointmentToConfirmEmail, clientEventEmail, invitationEmail } from "@/lib/notifications/templates";
import { appUrl, requestOrigin } from "@/lib/url";

type R<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const uuid = z.string().uuid();
const fail = (error: string) => ({ ok: false as const, error });

async function guard() {
  try {
    return await assertAdmin();
  } catch {
    return null;
  }
}

/* =============================== Dossiers =============================== */

const newDossier = z.object({
  first_name: z.string().trim().min(1, "Prénom du propriétaire requis.").max(80),
  last_name: z.string().trim().max(80).default(""),
  email: z.string().trim().toLowerCase().email("E-mail invalide.").or(z.literal("")).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(300).optional(),
  bilan_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
  dog_name: z.string().trim().min(1, "Nom du chien requis.").max(60),
  dog_sex: z.enum(["male", "female", ""]).optional(),
  dog_breed: z.string().trim().max(120).optional(),
  dog_age: z.string().trim().max(60).optional(),
  existing_client_id: uuid.optional().or(z.literal("")),
});

/** Assistant de création : propriétaire + chien (sans accès client tant que non invité). */
export async function createDossier(input: z.input<typeof newDossier>): Promise<R<{ dogId: string }>> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = newDossier.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const supabase = await createClient();
  let clientId = d.existing_client_id || null;
  if (!clientId) {
    const { data: c, error } = await supabase
      .from("clients")
      .insert({
        first_name: d.first_name,
        last_name: d.last_name,
        email: d.email || null,
        phone: d.phone || null,
        address: d.address || null,
        bilan_date: d.bilan_date || null,
      })
      .select("id")
      .single();
    if (error || !c) return fail(error?.code === "23505" ? "Un dossier existe déjà avec cet e-mail." : "Le dossier n'a pas pu être créé.");
    clientId = c.id;
  }
  const { data: dog, error: e2 } = await supabase
    .from("dogs")
    .insert({ client_id: clientId, name: d.dog_name, sex: d.dog_sex || null, breed: d.dog_breed || null, age_text: d.dog_age || null })
    .select("id")
    .single();
  if (e2 || !dog) return fail("Le chien n'a pas pu être ajouté.");
  await supabase.from("duo_objectives").insert({ dog_id: dog.id });
  revalidatePath("/admin", "layout");
  return { ok: true, dogId: dog.id };
}

/** Met à jour la photo du chien (fichier déjà déposé dans dog-photos). */
export async function setDogPhoto(dogId: string, path: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(dogId).success || !path.startsWith(`${dogId}/`)) return fail("Requête invalide.");
  const supabase = await createClient();
  const { data: old } = await supabase.from("dogs").select("photo_path").eq("id", dogId).single();
  const { error } = await supabase.from("dogs").update({ photo_path: path }).eq("id", dogId);
  if (error) return fail("La photo n'a pas pu être enregistrée.");
  if (old?.photo_path && old.photo_path !== path) await supabase.storage.from("dog-photos").remove([old.photo_path]);
  revalidatePath(`/admin/dossiers/${dogId}`);
  return { ok: true };
}

/**
 * Invitation (ou relance) : crée le compte Auth si besoin, le relie au dossier,
 * puis envoie l'e-mail NOVA LIEN via Resend. Sans clé Resend, on bascule sur
 * l'e-mail d'invitation par défaut de Supabase Auth.
 */
export async function inviteClient(clientId: string, dogId: string): Promise<R<{ via: string; link?: string }>> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(clientId).success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { data: c } = await supabase.from("clients").select("id, first_name, email, activated_at").eq("id", clientId).single();
  if (!c?.email) return fail("Ajoutez d'abord une adresse e-mail dans la fiche.");
  const { data: dog } = await supabase.from("dogs").select("name").eq("id", dogId).maybeSingle();
  const admin = createAdminClient();
  const origin = await requestOrigin();
  const redirectTo = `${origin}/auth/confirm?next=/connexion/definir-mot-de-passe`;

  // Compte déjà relié ? (relance : lien de (re)définition du mot de passe)
  const { data: existingProfile } = await admin.from("profiles").select("id").eq("client_id", clientId).maybeSingle();
  const type = existingProfile ? "recovery" : "invite";
  const { data, error } = await admin.auth.admin.generateLink({ type, email: c.email, options: { redirectTo } });
  if (error || !data) {
    return fail(error?.message?.includes("already") ? "Un compte existe déjà avec cet e-mail sans être relié à ce dossier." : `Invitation impossible : ${error?.message ?? "erreur inconnue"}`);
  }
  const props = data.properties;
  const link = `${origin}/auth/confirm?token_hash=${props.hashed_token}&type=${props.verification_type}&next=/connexion/definir-mot-de-passe&invitation=1`;
  await linkProfile(admin, data.user.id, clientId, c.first_name);
  // Envoi par Resend avec notre gabarit ; sans clé valide : statut « skipped » et lien à copier.
  const res = await sendNotification("email", {
    kind: "invitation",
    to: c.email,
    relatedId: clientId,
    email: invitationEmail({ firstName: c.first_name, dogName: dog?.name ?? "votre chien", url: link }),
  });
  const via = res.status === "sent" ? "resend" : "skipped";
  await supabase.from("clients").update({ invited_at: new Date().toISOString() }).eq("id", clientId);
  revalidatePath("/admin", "layout");
  return { ok: true, via, link: via === "skipped" ? link : undefined };
}

async function linkProfile(admin: ReturnType<typeof createAdminClient>, userId: string, clientId: string, name: string) {
  await admin.from("profiles").upsert({ id: userId, role: "client", client_id: clientId, display_name: name }, { onConflict: "id" });
}

export async function archiveDossier(dogId: string, archived: boolean): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: dog, error } = await supabase
    .from("dogs")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", dogId)
    .select("client_id")
    .single();
  if (error || !dog) return fail("Action impossible.");
  // Si plus aucun chien actif, le dossier client est archivé aussi.
  const { count } = await supabase.from("dogs").select("id", { count: "exact", head: true }).eq("client_id", dog.client_id).is("archived_at", null);
  await supabase.from("clients").update({ archived_at: archived && !count ? new Date().toISOString() : null }).eq("id", dog.client_id);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/**
 * Suppression RGPD définitive d'un dossier client : base (cascade), fichiers
 * du Storage et compte Auth. Double confirmation : le nom doit être retapé.
 */
export async function deleteClientCompletely(clientId: string, confirmName: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: c } = await supabase.from("clients").select("id, first_name, last_name").eq("id", clientId).single();
  if (!c) return fail("Dossier introuvable.");
  const admin = createAdminClient();
  const { data: dogs } = await admin.from("dogs").select("id, name").eq("client_id", clientId);
  // Double confirmation : le nom du chien est retapé.
  const names = (dogs ?? []).map((d) => d.name.trim().toLowerCase());
  if (!names.includes(confirmName.trim().toLowerCase())) return fail("Pour confirmer, tapez exactement le nom du chien.");
  for (const d of dogs ?? []) {
    for (const bucket of ["dog-photos", "media"] as const) {
      const paths: string[] = [];
      const walk = async (prefix: string) => {
        const { data } = await admin.storage.from(bucket).list(prefix, { limit: 1000 });
        for (const f of data ?? []) {
          const p = `${prefix}/${f.name}`;
          if (f.id === null) await walk(p);
          else paths.push(p);
        }
      };
      await walk(d.id);
      if (paths.length) await admin.storage.from(bucket).remove(paths);
    }
  }
  const { data: profiles } = await admin.from("profiles").select("id").eq("client_id", clientId);
  const { error } = await admin.from("clients").delete().eq("id", clientId);
  if (error) return fail("La suppression a échoué.");
  for (const p of profiles ?? []) await admin.auth.admin.deleteUser(p.id);
  revalidatePath("/admin", "layout");
  redirect("/admin/dossiers?supprime=1");
}

/* =============================== Problématiques =============================== */

export async function addProblem(dogId: string): Promise<R<{ id: string }>> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { count } = await supabase.from("duo_problems").select("id", { count: "exact", head: true }).eq("dog_id", dogId);
  const { data, error } = await supabase.from("duo_problems").insert({ dog_id: dogId, problem: "", position: (count ?? 0) + 1 }).select("id").single();
  if (error || !data) return fail("Ligne non ajoutée.");
  revalidatePath(`/admin/dossiers/${dogId}`);
  return { ok: true, id: data.id };
}

export async function deleteRow(table: "duo_problems" | "packages" | "templates" | "places" | "milestones" | "media" | "appointments", id: string, path?: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(id).success) return fail("Requête invalide.");
  const supabase = await createClient();
  if (table === "media") {
    const { data } = await supabase.from("media").select("storage_path").eq("id", id).maybeSingle();
    if (data?.storage_path) await supabase.storage.from("media").remove([data.storage_path]);
  }
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) return fail("Suppression impossible.");
  if (path) revalidatePath(path);
  return { ok: true };
}

/* =============================== Forfaits =============================== */

export async function addPackage(dogId: string, preset: { title: string; sessions: number; cents: number; catalogId?: string | null }): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = z.object({ title: z.string().min(1).max(160), sessions: z.number().int().min(1).max(50), cents: z.number().int().min(0), catalogId: uuid.nullable().optional() }).safeParse(preset);
  if (!p.success) return fail("Forfait invalide.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("packages")
    .insert({ dog_id: dogId, title: p.data.title, sessions_count: p.data.sessions, amount_cents: p.data.cents, purchase_date: parisYmd(), catalog_id: p.data.catalogId ?? null, payment_status: "pending" });
  if (error) return fail("Forfait non créé.");
  revalidatePath(`/admin/dossiers/${dogId}`);
  return { ok: true };
}

/* =============================== Rendez-vous =============================== */

const apptSchema = z.object({
  dog_id: uuid,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Heure invalide."),
  duration_min: z.coerce.number().int().min(15).max(480).default(60),
  type: z.enum(["bilan", "suivi", "exterieur", "rappel", "bilan_fin", "autre"]),
  place_id: uuid.or(z.literal("")).optional(),
  place_kind: z.enum(["client_home", "enclosed", "outdoor", "public", ""]).optional(),
  place_label: z.string().max(200).optional(),
  place_address: z.string().max(300).optional(),
  gps_url: z.string().url().max(1000).or(z.literal("")).optional(),
  package_id: uuid.or(z.literal("")).optional(),
  equipment: z.array(z.string().max(40)).max(20).default([]),
  pre_instructions: z.string().max(2000).optional(),
  status: z.enum(["to_confirm", "confirmed", "done"]).default("to_confirm"),
  notify: z.boolean().default(true),
});

export async function createAppointment(input: z.input<typeof apptSchema>): Promise<R<{ id: string; email?: string }>> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = apptSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const supabase = await createClient();
  let place = { kind: d.place_kind || null, label: d.place_label || null, address: d.place_address || null, gps: d.gps_url || null };
  if (d.place_id) {
    const { data: pl } = await supabase.from("places").select("name, kind, address, gps_url").eq("id", d.place_id).single();
    if (pl) place = { kind: pl.kind as typeof place.kind, label: pl.name, address: pl.address, gps: pl.gps_url };
  }
  if (place.kind === "client_home" && !place.label) place.label = "À votre domicile";
  const startsAt = parisToUtc(d.date, d.time).toISOString();
  const { data: a, error } = await supabase
    .from("appointments")
    .insert({
      dog_id: d.dog_id,
      starts_at: startsAt,
      duration_min: d.duration_min,
      type: d.type,
      status: d.status,
      place_id: d.place_id || null,
      place_kind: place.kind,
      place_label: place.label,
      place_address: place.address,
      gps_url: place.gps,
      package_id: d.package_id || null,
      equipment: d.equipment,
      pre_instructions: d.pre_instructions || null,
    })
    .select("id")
    .single();
  if (error || !a) return fail("Le rendez-vous n'a pas pu être créé.");

  let emailStatus: string | undefined;
  if (d.notify && startsAt > new Date().toISOString()) emailStatus = await notifyAppointment(a.id, "created");
  revalidatePath("/admin", "layout");
  return { ok: true, id: a.id, email: emailStatus };
}

/**
 * Prévient le client d'un rendez-vous créé, déplacé ou annulé : cloche + e-mail
 * (s'il l'accepte). Un rendez-vous créé ou déplacé doit être (re)confirmé.
 */
async function notifyAppointment(id: string, what: "created" | "moved" | "cancelled"): Promise<string | undefined> {
  const db = createAdminClient();
  const { data: a } = await db.from("appointments").select("id, starts_at, status, place_label, dog_id, dogs(name, client_id, clients(first_name))").eq("id", id).single();
  if (!a) return;
  const dog = a.dogs as unknown as { name: string; client_id: string; clients: { first_name: string } };
  const { data: prof } = await db.from("profiles").select("id").eq("client_id", dog.client_id).maybeSingle();
  if (!prof) return "pas de compte client";
  const when = `${fmtLong(a.starts_at)} à ${fmtHour(a.starts_at)}`;
  const title =
    what === "cancelled" ? "Un rendez-vous est annulé" : what === "moved" ? "Votre rendez-vous a été déplacé" : "Nouveau rendez-vous proposé";
  const body =
    what === "cancelled"
      ? `Le rendez-vous du ${when} est annulé.`
      : `${when}${a.place_label ? `, ${a.place_label}` : ""}.${a.status === "to_confirm" ? " Pouvez-vous confirmer votre présence ?" : ""}`;
  const res = await notifyClient({
    clientId: dog.client_id,
    dogId: a.dog_id,
    kind: `appointment_${what}`,
    title,
    body,
    url: "/espace-client/rendez-vous",
    section: "rendez-vous",
    dedupeKey: `appt:${what}:${a.id}:${a.starts_at}`,
    email:
      what === "created" && a.status === "to_confirm"
        ? appointmentToConfirmEmail({ firstName: dog.clients.first_name, dogName: dog.name, startsAt: a.starts_at, place: a.place_label, url: `${appUrl()}/espace-client/rendez-vous` })
        : clientEventEmail({ firstName: dog.clients.first_name, title, body, cta: "Voir mon agenda", url: `${appUrl()}/espace-client/rendez-vous` }),
  });
  return res.status;
}

/** Reporter un rendez-vous : nouvelle date, statut « à confirmer », le client est prévenu. */
export async function updateAppointmentWhen(id: string, date: string, time: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return fail("Date invalide.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ starts_at: parisToUtc(date, time).toISOString(), reminder_sent_at: null, status: "to_confirm", confirmed_at: null })
    .eq("id", id);
  if (error) return fail("Modification impossible.");
  await notifyAppointment(id, "moved");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function setAppointmentStatus(id: string, status: "to_confirm" | "confirmed" | "done" | "cancelled" | "postponed"): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: before } = await supabase.from("appointments").select("status, starts_at").eq("id", id).single();
  const { error } = await supabase
    .from("appointments")
    .update({ status, confirmed_at: status === "confirmed" ? new Date().toISOString() : undefined })
    .eq("id", id);
  if (error) return fail("Modification impossible.");
  if (status === "cancelled" && before?.status !== "cancelled" && before && before.starts_at > new Date().toISOString()) await notifyAppointment(id, "cancelled");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/* =============================== Comptes rendus =============================== */

/** Ouvre (ou crée) le compte rendu d'un rendez-vous, avec en-tête prérempli. */
export async function openReportForAppointment(appointmentId: string) {
  if (!(await guard())) redirect("/connexion");
  const supabase = await createClient();
  const { data: existing } = await supabase.from("session_reports").select("id").eq("appointment_id", appointmentId).maybeSingle();
  if (existing) redirect(`/admin/comptes-rendus/${existing.id}`);
  const { data: a } = await supabase.from("appointments").select("id, dog_id, package_id, starts_at, place_label, status").eq("id", appointmentId).single();
  if (!a) redirect("/admin/comptes-rendus");
  let number: number | null = null;
  let total: number | null = null;
  if (a.package_id) {
    const [{ data: appts }, { data: pkg }] = await Promise.all([
      supabase.from("appointments").select("id, package_id, starts_at, status").eq("dog_id", a.dog_id),
      supabase.from("packages").select("sessions_count").eq("id", a.package_id).single(),
    ]);
    number = numberSessions(appts ?? [], a.package_id).get(a.id) ?? null;
    total = pkg?.sessions_count ?? null;
  }
  const { data: next } = await supabase
    .from("appointments")
    .select("id")
    .eq("dog_id", a.dog_id)
    .gt("starts_at", a.starts_at)
    .in("status", ["to_confirm", "confirmed"])
    .order("starts_at")
    .limit(1)
    .maybeSingle();
  const { data: why } = await supabase.from("resources").select("id").eq("is_troubleshooting", true).eq("published", true).limit(1).maybeSingle();
  const { data: dog } = await supabase.from("dogs").select("name, clients(first_name)").eq("id", a.dog_id).single();
  const owner = (dog?.clients as unknown as { first_name: string } | null)?.first_name;
  const { data: r, error } = await supabase
    .from("session_reports")
    .insert({
      dog_id: a.dog_id,
      appointment_id: a.id,
      session_number: number,
      session_total: total,
      session_date: a.starts_at,
      place_label: a.place_label,
      attendees: [owner, dog?.name].filter(Boolean).join(", "),
      next_appointment_id: next?.id ?? null,
      troubleshooting_resource_id: why?.id ?? null,
    })
    .select("id")
    .single();
  if (error || !r) redirect(`/admin/dossiers/${a.dog_id}?onglet=comptes-rendus`);
  if (a.status !== "done" && a.starts_at <= new Date().toISOString()) await supabase.from("appointments").update({ status: "done" }).eq("id", a.id);
  redirect(`/admin/comptes-rendus/${r.id}`);
}

/** Compte rendu libre (sans rendez-vous). */
export async function createBlankReport(dogId: string) {
  if (!(await guard())) redirect("/connexion");
  const supabase = await createClient();
  const { data: r } = await supabase.from("session_reports").insert({ dog_id: dogId }).select("id").single();
  redirect(r ? `/admin/comptes-rendus/${r.id}` : `/admin/dossiers/${dogId}`);
}

export async function addWinMilestone(reportId: string, title: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const t = title.trim().slice(0, 200);
  if (!t) return fail("Titre requis.");
  const supabase = await createClient();
  const { data: rep } = await supabase.from("session_reports").select("dog_id, session_date").eq("id", reportId).single();
  if (!rep) return fail("Compte rendu introuvable.");
  const { error } = await supabase.from("milestones").insert({ dog_id: rep.dog_id, report_id: reportId, title: t, day: parisYmd(rep.session_date), kind: "win" });
  if (error) return fail("Victoire non ajoutée.");
  revalidatePath(`/admin/comptes-rendus/${reportId}`);
  return { ok: true };
}

/** Publication / dépublication. À la publication : e-mail au client si activé. */
/**
 * Sections clés encore vides, relues en base au moment de publier (les champs sont
 * enregistrés au fil de la saisie : la liste calculée à l'ouverture de la page peut être périmée).
 */
export async function reportMissing(reportId: string): Promise<string[]> {
  if (!(await guard())) return [];
  const supabase = await createClient();
  const [{ data: r }, { count }] = await Promise.all([
    supabase.from("session_reports").select("goal, worked_details, worked_themes").eq("id", reportId).maybeSingle(),
    supabase.from("duo_exercises").select("id", { count: "exact", head: true }).eq("report_id", reportId),
  ]);
  if (!r) return [];
  return [!r.goal?.trim() && "l'objectif de la séance", !(r.worked_details?.trim() || r.worked_themes?.length) && "ce qu'on a travaillé", !count && "la prochaine étape (aucun devoir)"].filter(Boolean) as string[];
}

export async function setReportStatus(reportId: string, status: "draft" | "published"): Promise<R<{ email?: string }>> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: r, error } = await supabase
    .from("session_reports")
    .update({ status })
    .eq("id", reportId)
    .select("id, dog_id, session_number, session_total, dogs(name, clients(id, first_name, email, client_preferences(notify_email)))")
    .single();
  if (error || !r) return fail("Action impossible.");
  let email: string | undefined;
  if (status === "published") {
    // Une publication manuelle remplace une éventuelle publication programmée.
    await supabase.from("session_reports").update({ scheduled_publish_at: null }).eq("id", r.id);
    email = await afterReportPublished(r.id);
  }
  revalidatePath("/admin", "layout");
  return { ok: true, email };
}

/** Suppression d'un compte rendu, uniquement s'il est encore en brouillon. */
export async function deleteDraftReport(reportId: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("session_reports").delete().eq("id", reportId).eq("status", "draft").select("id");
  if (error || !data?.length) return fail("Seul un brouillon peut être supprimé.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function markFeedbackRead(feedbackId: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  await supabase.from("client_feedback").update({ read_by_admin_at: new Date().toISOString() }).eq("id", feedbackId).is("read_by_admin_at", null);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/* =============================== Médias =============================== */

const mediaSchema = z.object({
  dog_id: uuid,
  report_id: uuid.nullable().optional(),
  kind: z.enum(["image", "video", "link"]),
  storage_path: z.string().max(300).nullable().optional(),
  external_url: z.string().url().max(1000).nullable().optional(),
  caption: z.string().max(500).nullable().optional(),
  visible_to_client: z.boolean().default(true),
});

export async function addMedia(input: z.input<typeof mediaSchema>): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = mediaSchema.safeParse(input);
  if (!p.success) return fail("Média invalide.");
  if (!p.data.storage_path && !p.data.external_url) return fail("Fichier ou lien requis.");
  const supabase = await createClient();
  const { error } = await supabase.from("media").insert({ ...p.data, report_id: p.data.report_id ?? null });
  if (error) return fail("Le média n'a pas pu être ajouté.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/* =============================== Ressources / modèles / lieux =============================== */

const resSchema = z.object({
  title: z.string().trim().min(1, "Titre requis.").max(200),
  kind: z.enum(["pdf", "video", "image", "link"]),
  storage_path: z.string().max(300).nullable().optional(),
  external_url: z.string().url("Lien invalide.").max(1000).nullable().optional(),
  category: z.string().max(80).nullable().optional(),
  description: z.string().max(2000).nullable().optional(),
});

export async function createResource(input: z.input<typeof resSchema>): Promise<R<{ id: string }>> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = resSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  if (!p.data.storage_path && !p.data.external_url) return fail("Ajoutez un fichier ou un lien.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("resources").insert(p.data).select("id").single();
  if (error || !data) return fail("Ressource non créée.");
  revalidatePath("/admin/ressources");
  return { ok: true, id: data.id };
}

export async function deleteResource(id: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data } = await supabase.from("resources").delete().eq("id", id).select("storage_path").maybeSingle();
  if (data?.storage_path) await supabase.storage.from("resources").remove([data.storage_path]);
  revalidatePath("/admin/ressources");
  return { ok: true };
}

export async function toggleAssignment(resourceId: string, dogId: string, on: boolean): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("resource_assignments").upsert({ resource_id: resourceId, dog_id: dogId }, { ignoreDuplicates: true })
    : await supabase.from("resource_assignments").delete().eq("resource_id", resourceId).eq("dog_id", dogId);
  if (error) return fail("Action impossible.");
  if (on) {
    const db = createAdminClient();
    const [{ data: res }, { data: dog }] = await Promise.all([
      db.from("resources").select("title, published").eq("id", resourceId).single(),
      db.from("dogs").select("client_id").eq("id", dogId).single(),
    ]);
    if (res?.published && dog)
      await notifyClient({
        clientId: dog.client_id,
        dogId,
        kind: "resource_shared",
        title: "Nouvelle ressource partagée",
        body: `Amandine vous a partagé « ${res.title} ».`,
        url: `/espace-client/ressources?fiche=${resourceId}`,
        section: "ressources",
        dedupeKey: `resource:${resourceId}:${dogId}`,
      });
  }
  revalidatePath("/admin/ressources");
  return { ok: true };
}

export async function createTemplate(kind: "phrase", section?: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { error } = await supabase.from("templates").insert({ kind, section: section ?? null, title: "Nouvelle phrase type" });
  if (error) return fail("Modèle non créé.");
  revalidatePath("/admin/modeles");
  return { ok: true };
}

export async function createPlace(): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { error } = await supabase.from("places").insert({ name: "Nouveau lieu", kind: "public" });
  if (error) return fail("Lieu non créé.");
  revalidatePath("/admin/lieux");
  return { ok: true };
}

/* =============================== Témoignages =============================== */

export async function setTestimonialStatus(id: string, status: "published" | "rejected" | "pending"): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  if (status === "published") {
    // Un témoignage d'un dossier de démonstration ne peut jamais être publié sur le site.
    const { data: t } = await supabase.from("testimonials").select("clients(is_demo)").eq("id", id).maybeSingle();
    if ((t?.clients as { is_demo: boolean } | null)?.is_demo) return fail("Témoignage d'un dossier de démonstration : il ne peut pas être publié.");
  }
  const { error } = await supabase
    .from("testimonials")
    .update({ status, published_at: status === "published" ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) return fail("Action impossible.");
  revalidatePath("/admin/temoignages");
  revalidatePath("/", "layout");
  return { ok: true };
}

/* =============================== Aperçu client =============================== */

export async function startPreview(dogId: string) {
  if (!(await guard())) redirect("/connexion");
  if (!uuid.safeParse(dogId).success) redirect("/admin");
  (await cookies()).set(PREVIEW_COOKIE, dogId, { path: "/", httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 2 });
  redirect("/espace-client");
}

/* =============================== Mode discret =============================== */

/** Mode discret : masque tout ce qui est privé dans l'admin (client à côté de l'écran). */
export async function setDiscreet(on: boolean) {
  if (!(await guard())) return;
  const jar = await cookies();
  if (on) jar.set("nl_discreet", "1", { path: "/admin", httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 12 });
  else jar.delete({ name: "nl_discreet", path: "/admin" });
  revalidatePath("/admin", "layout");
}

/* =============================== Compte rendu : confort de rédaction =============================== */

/** « Reprendre du compte rendu précédent » : devoirs (à ajuster), matériel et lieu. */
export async function copyFromPreviousReport(reportId: string): Promise<R<{ copied: number }>> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(reportId).success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { data: r } = await supabase.from("session_reports").select("id, dog_id, session_date, equipment, place_label, next_appointment_id").eq("id", reportId).single();
  if (!r) return fail("Compte rendu introuvable.");
  const { data: prev } = await supabase
    .from("session_reports")
    .select("id, equipment, place_label")
    .eq("dog_id", r.dog_id)
    .neq("id", r.id)
    .lt("session_date", r.session_date)
    .order("session_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!prev) return fail("Pas de compte rendu précédent pour ce duo.");
  const { data: exs } = await supabase
    .from("duo_exercises")
    .select("template_id, title, instructions, category, frequency_type, frequency_target, frequency_label, duration_minutes, duration_label, current_level, level_label, resource_id, position")
    .eq("report_id", prev.id)
    .order("position");
  const { data: already } = await supabase.from("duo_exercises").select("title").eq("report_id", r.id);
  const have = new Set((already ?? []).map((x) => x.title));
  const toCopy = (exs ?? []).filter((x) => !have.has(x.title));
  let end: string | null = null;
  if (r.next_appointment_id) {
    const { data: n } = await supabase.from("appointments").select("starts_at").eq("id", r.next_appointment_id).maybeSingle();
    if (n) end = parisYmd(n.starts_at);
  }
  if (toCopy.length) {
    const { error } = await supabase
      .from("duo_exercises")
      .insert(toCopy.map((x, i) => ({ ...x, dog_id: r.dog_id, report_id: r.id, start_date: parisYmd(r.session_date), end_date: end, position: (already?.length ?? 0) + i + 1 })));
    if (error) return fail("Les devoirs n'ont pas pu être repris.");
  }
  await supabase
    .from("session_reports")
    .update({ equipment: r.equipment || prev.equipment, place_label: r.place_label || prev.place_label })
    .eq("id", r.id);
  revalidatePath(`/admin/comptes-rendus/${r.id}`);
  return { ok: true, copied: toCopy.length };
}

/** Publication programmée (« Publier demain à 9 h ») : le client n'est pas notifié en pleine soirée. */
export async function scheduleReport(reportId: string, at: string | null): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(reportId).success) return fail("Requête invalide.");
  let iso: string | null = null;
  if (at) {
    const m = at.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/);
    if (!m) return fail("Date invalide.");
    iso = parisToUtc(m[1], m[2]).toISOString();
    if (iso <= new Date().toISOString()) return fail("Choisissez une date à venir.");
  }
  const supabase = await createClient();
  const { error } = await supabase.from("session_reports").update({ scheduled_publish_at: iso }).eq("id", reportId).eq("status", "draft");
  if (error) return fail("Programmation impossible.");
  revalidatePath(`/admin/comptes-rendus/${reportId}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Nouvelle URL d'abonnement agenda (l'ancienne cesse de fonctionner). */
export async function regenerateIcsToken(): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const { randomBytes } = await import("node:crypto");
  const supabase = await createClient();
  const { error } = await supabase.from("admin_secrets").upsert({ key: "ics_token", value: randomBytes(24).toString("hex"), updated_at: new Date().toISOString() });
  if (error) return fail("Régénération impossible.");
  revalidatePath("/admin/reglages");
  return { ok: true };
}

/* =============================== Demandes de contact =============================== */

/** « Créer le dossier » depuis une demande de contact : coordonnées, chien et message préremplis. */
export async function convertContactRequest(id: string) {
  if (!(await guard())) redirect("/connexion");
  if (!uuid.safeParse(id).success) redirect("/admin/demandes");
  const supabase = await createClient();
  const { data: c } = await supabase.from("contact_requests").select("*").eq("id", id).single();
  if (!c) redirect("/admin/demandes");
  if (c.dog_id) redirect(`/admin/dossiers/${c.dog_id}`);
  const [first, ...rest] = c.full_name.trim().split(/\s+/);
  const created = await createDossier({
    first_name: first || c.full_name,
    last_name: rest.join(" "),
    email: c.email ?? "",
    phone: c.phone ?? "",
    address: c.address ?? "",
    dog_name: c.dog_name || "Chien",
    dog_sex: c.dog_sex === "male" || c.dog_sex === "female" ? c.dog_sex : "",
    dog_breed: c.dog_breed ?? "",
    dog_age: c.dog_age ?? "",
  });
  if (!created.ok) redirect(`/admin/demandes/${id}?erreur=${encodeURIComponent(created.error)}`);
  const { data: dog } = await supabase.from("dogs").select("client_id").eq("id", created.dogId).single();
  await Promise.all([
    supabase.from("dogs").update({ sterilized: c.dog_neutered }).eq("id", created.dogId),
    supabase.from("clients").update({ discovery_source: c.source }).eq("id", dog!.client_id),
    // Le message reste une note de travail d'Amandine (jamais affichée au client).
    supabase.from("private_notes").upsert({
      dog_id: created.dogId,
      free_text: `Demande de contact du ${new Date(c.created_at).toLocaleDateString("fr-FR")}${c.services.length ? ` (${c.services.join(", ")})` : ""} :\n${c.message ?? ""}`,
    }),
    supabase.from("contact_requests").update({ status: "converted", client_id: dog!.client_id, dog_id: created.dogId, last_contact_at: new Date().toISOString() }).eq("id", id),
  ]);
  redirect(`/admin/dossiers/${created.dogId}?onglet=fiche`);
}

/* =============================== Catalogue des prestations =============================== */

export async function addCatalogItem(kind: "bilan" | "seance" | "forfait"): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { count } = await supabase.from("service_catalog").select("id", { count: "exact", head: true });
  const { error } = await supabase.from("service_catalog").insert({ kind, title: kind === "forfait" ? "Nouveau forfait" : "Nouvelle prestation", sessions_count: 1, price_cents: 0, position: (count ?? 0) + 1 });
  if (error) return fail("Prestation non ajoutée.");
  revalidatePath("/admin/reglages");
  revalidatePath("/services");
  return { ok: true };
}

/** Rafraîchit la page publique Services & tarifs après une modification du catalogue. */
export async function refreshPublicPrices(): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  revalidatePath("/services");
  return { ok: true };
}

/* =============================== Fil « À traiter » =============================== */

/** Marque une demande du client comme traitée (avec une issue facultative). */
export async function markRequestDone(id: string, outcome?: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(id).success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { error } = await supabase.from("client_requests").update({ status: "done", handled_at: new Date().toISOString(), outcome: outcome?.slice(0, 200) ?? null }).eq("id", id);
  if (error) return fail("Action impossible.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** « Je ne pourrai pas venir » : Amandine annule le rendez-vous (le client est prévenu). */
export async function cancelFromRequest(requestId: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: req } = await supabase.from("client_requests").select("appointment_id").eq("id", requestId).single();
  if (!req?.appointment_id) return fail("Rendez-vous introuvable.");
  const r = await setAppointmentStatus(req.appointment_id, "cancelled");
  if (!r.ok) return r;
  return markRequestDone(requestId, "Rendez-vous annulé");
}

/** Relance : marquer comme réalisé un rendez-vous passé resté « confirmé ». */
export async function markAppointmentDone(id: string): Promise<R> {
  return setAppointmentStatus(id, "done");
}

/* =============================== Recherche globale =============================== */

export type SearchHit = { href: string; title: string; sub: string; kind: "duo" | "compte rendu" | "demande" };

/** Recherche globale (Cmd/Ctrl + K) : clients, chiens, téléphones, comptes rendus, demandes de contact. */
export async function globalSearch(q: string): Promise<SearchHit[]> {
  if (!(await guard())) return [];
  const term = q.trim().slice(0, 80);
  if (term.length < 2) return [];
  const supabase = await createClient();
  const like = `%${term.replace(/[%_,()]/g, " ")}%`;
  const [{ data: duos }, { data: reports }, { data: contacts }] = await Promise.all([
    supabase.rpc("search_duos", { q: term, filter: "all", lim: 8, off: 0 }),
    supabase.from("session_reports").select("id, session_number, session_total, session_date, goal, dogs!inner(name)").or(`goal.ilike.${like},worked_details.ilike.${like}`).limit(5),
    supabase.from("contact_requests").select("id, full_name, dog_name, created_at").or(`full_name.ilike.${like},dog_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`).limit(4),
  ]);
  const { data: byDog } = await supabase.from("session_reports").select("id, session_number, session_total, session_date, goal, dogs!inner(name)").ilike("dogs.name", like).order("session_date", { ascending: false }).limit(4);
  const seen = new Set<string>();
  const reportHits = [...(byDog ?? []), ...(reports ?? [])].filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
  return [
    ...((duos ?? []) as { dog_id: string; dog_name: string; client_first_name: string; client_last_name: string; phone: string | null }[]).map((d) => ({
      href: `/admin/dossiers/${d.dog_id}`,
      title: `${d.dog_name} · ${d.client_first_name} ${d.client_last_name}`.trim(),
      sub: d.phone ?? "Dossier",
      kind: "duo" as const,
    })),
    ...reportHits.slice(0, 6).map((r) => ({
      href: `/admin/comptes-rendus/${r.id}`,
      title: `${(r.dogs as unknown as { name: string }).name} : séance ${r.session_number ?? ""}${r.session_total ? `/${r.session_total}` : ""}`.trim(),
      sub: r.goal ? r.goal.slice(0, 80) : new Date(r.session_date).toLocaleDateString("fr-FR"),
      kind: "compte rendu" as const,
    })),
    ...(contacts ?? []).map((c) => ({ href: `/admin/demandes/${c.id}`, title: `${c.full_name}${c.dog_name ? ` · ${c.dog_name}` : ""}`, sub: "Demande de contact", kind: "demande" as const })),
  ];
}

/* =============================== Fiches rédigées en ligne =============================== */

/** Nouvelle fiche à rédiger directement (sans PDF). */
export async function createArticle() {
  if (!(await guard())) redirect("/connexion");
  const supabase = await createClient();
  const { data } = await supabase
    .from("resources")
    .insert({ title: "Nouvelle fiche", kind: "article", visibility: "all", published: false, content: [{ type: "h2", text: "Pourquoi cette fiche" }, { type: "p", text: "" }] })
    .select("id")
    .single();
  redirect(data ? `/admin/ressources/${data.id}` : "/admin/ressources");
}

/** Enregistre le contenu d'une fiche (blocs nettoyés côté serveur). */
export async function saveArticle(id: string, raw: unknown): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(id).success) return fail("Requête invalide.");
  const { sanitizeBlocks } = await import("@/lib/content/blocks");
  const content = sanitizeBlocks(raw);
  const supabase = await createClient();
  const { error } = await supabase.from("resources").update({ content: content as unknown as import("@/lib/supabase/database.types").Json }).eq("id", id);
  if (error) return fail("La fiche n'a pas pu être enregistrée.");
  revalidatePath(`/admin/ressources/${id}`);
  revalidatePath("/espace-client/ressources");
  return { ok: true };
}
