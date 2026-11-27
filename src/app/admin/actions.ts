"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin, PREVIEW_COOKIE } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parisToUtc, parisYmd } from "@/lib/domain/dates";
import { numberSessions } from "@/lib/domain/progress";
import { sendNotification } from "@/lib/notifications/send";
import { appointmentToConfirmEmail, invitationEmail, reportPublishedEmail } from "@/lib/notifications/templates";
import { env } from "@/lib/env";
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

  // Compte déjà relié ?
  const { data: existingProfile } = await admin.from("profiles").select("id").eq("client_id", clientId).maybeSingle();
  let via = "resend";
  let link: string | undefined;

  if (env.resendKey) {
    // Lien généré côté serveur par l'API admin, envoyé avec notre gabarit.
    const type = existingProfile ? "recovery" : "invite";
    const { data, error } = await admin.auth.admin.generateLink({ type, email: c.email, options: { redirectTo } });
    if (error || !data) return fail(`Invitation impossible : ${error?.message ?? "erreur inconnue"}`);
    const props = data.properties;
    link = `${origin}/auth/confirm?token_hash=${props.hashed_token}&type=${props.verification_type}&next=/connexion/definir-mot-de-passe`;
    await linkProfile(admin, data.user.id, clientId, c.first_name);
    const res = await sendNotification("email", {
      kind: "invitation",
      to: c.email,
      relatedId: clientId,
      email: invitationEmail({ firstName: c.first_name, dogName: dog?.name ?? "votre chien", url: link }),
    });
    if (res.status !== "sent") via = "skipped";
  } else {
    via = "supabase";
    if (existingProfile) {
      const { error } = await admin.auth.resetPasswordForEmail(c.email, { redirectTo });
      if (error) return fail(`Relance impossible : ${error.message}`);
    } else {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(c.email, { redirectTo, data: { display_name: c.first_name } });
      if (error || !data.user) return fail(error?.message.includes("already") ? "Un compte existe déjà avec cet e-mail." : `Invitation impossible : ${error?.message}`);
      await linkProfile(admin, data.user.id, clientId, c.first_name);
    }
    await admin.from("notification_log").insert({
      kind: "invitation",
      channel: "email",
      recipient: c.email,
      subject: "Invitation (e-mail par défaut de Supabase Auth)",
      related_id: clientId,
      status: "sent",
    });
  }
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
  const expected = `${c.first_name} ${c.last_name}`.trim().toLowerCase();
  if (confirmName.trim().toLowerCase() !== expected) return fail(`Pour confirmer, tapez exactement « ${c.first_name} ${c.last_name} ».`.replace(/\s+»/, " »"));
  const admin = createAdminClient();
  const { data: dogs } = await admin.from("dogs").select("id").eq("client_id", clientId);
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

export async function deleteRow(table: "duo_problems" | "homework" | "packages" | "templates" | "places" | "milestones" | "media" | "appointments", id: string, path?: string): Promise<R> {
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

export async function addPackage(dogId: string, preset: { title: string; sessions: number; cents: number }): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = z.object({ title: z.string().min(1).max(160), sessions: z.number().int().min(1).max(50), cents: z.number().int().min(0) }).safeParse(preset);
  if (!p.success) return fail("Forfait invalide.");
  const supabase = await createClient();
  const { error } = await supabase.from("packages").insert({ dog_id: dogId, title: p.data.title, sessions_count: p.data.sessions, amount_cents: p.data.cents, purchase_date: parisYmd() });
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
  if (d.notify && d.status === "to_confirm" && startsAt > new Date().toISOString()) {
    const { data: info } = await supabase.from("dogs").select("name, clients(id, first_name, email, client_preferences(notify_email))").eq("id", d.dog_id).single();
    const cl = info?.clients as unknown as { id: string; first_name: string; email: string | null; client_preferences: { notify_email: boolean } | null } | null;
    const { data: prof } = await supabase.from("profiles").select("id").eq("client_id", cl?.id ?? "").maybeSingle();
    if (cl && prof && cl.client_preferences?.notify_email !== false) {
      const r = await sendNotification("email", {
        kind: "appointment_to_confirm",
        to: cl.email,
        relatedId: a.id,
        dedupeKey: `to_confirm:${a.id}`,
        email: appointmentToConfirmEmail({ firstName: cl.first_name, dogName: info!.name, startsAt, place: place.label, url: `${appUrl()}/espace/rendez-vous` }),
      });
      emailStatus = r.status;
    }
  }
  revalidatePath("/admin", "layout");
  return { ok: true, id: a.id, email: emailStatus };
}

export async function updateAppointmentWhen(id: string, date: string, time: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return fail("Date invalide.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ starts_at: parisToUtc(date, time).toISOString(), reminder_sent_at: null })
    .eq("id", id);
  if (error) return fail("Modification impossible.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function setAppointmentStatus(id: string, status: "to_confirm" | "confirmed" | "done" | "cancelled" | "postponed"): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ status, confirmed_at: status === "confirmed" ? new Date().toISOString() : undefined })
    .eq("id", id);
  if (error) return fail("Modification impossible.");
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

export async function addHomework(reportId: string, templateId?: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: rep } = await supabase.from("session_reports").select("dog_id, session_date, next_appointment_id").eq("id", reportId).single();
  if (!rep) return fail("Compte rendu introuvable.");
  const { count } = await supabase.from("homework").select("id", { count: "exact", head: true }).eq("report_id", reportId);
  let tpl: { title: string; body: string | null; resource_id: string | null; level: string | null; frequency: string | null; duration: string | null } | null = null;
  if (templateId) {
    const { data } = await supabase.from("templates").select("title, body, resource_id, level, frequency, duration").eq("id", templateId).single();
    tpl = data;
  }
  let end: string | null = null;
  if (rep.next_appointment_id) {
    const { data: n } = await supabase.from("appointments").select("starts_at").eq("id", rep.next_appointment_id).maybeSingle();
    if (n) end = parisYmd(n.starts_at);
  }
  const { error } = await supabase.from("homework").insert({
    report_id: reportId,
    dog_id: rep.dog_id,
    title: tpl?.title ?? "Nouvel exercice",
    description: tpl?.body ?? null,
    resource_id: tpl?.resource_id ?? null,
    level: tpl?.level ?? null,
    frequency: tpl?.frequency ?? null,
    duration: tpl?.duration ?? null,
    start_date: parisYmd(rep.session_date),
    end_date: end,
    position: (count ?? 0) + 1,
  });
  if (error) return fail("Exercice non ajouté.");
  revalidatePath(`/admin/comptes-rendus/${reportId}`);
  return { ok: true };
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
    const cl = (r.dogs as unknown as { name: string; clients: { id: string; first_name: string; email: string | null; client_preferences: { notify_email: boolean } | null } }) ?? null;
    const { data: prof } = await supabase.from("profiles").select("id").eq("client_id", cl?.clients.id ?? "").maybeSingle();
    if (cl && prof && cl.clients.client_preferences?.notify_email !== false) {
      const res = await sendNotification("email", {
        kind: "report_published",
        to: cl.clients.email,
        relatedId: r.id,
        dedupeKey: `report:${r.id}`,
        email: reportPublishedEmail({
          firstName: cl.clients.first_name,
          dogName: cl.name,
          sessionLabel: r.session_number && r.session_total ? `${r.session_number}/${r.session_total}` : null,
          url: `${appUrl()}/espace/seances/${r.id}`,
        }),
      });
      email = res.status;
    }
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
  revalidatePath("/admin/ressources");
  return { ok: true };
}

export async function createTemplate(kind: "exercise" | "phrase", section?: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { error } = await supabase.from("templates").insert({ kind, section: section ?? null, title: kind === "exercise" ? "Nouvel exercice" : "Nouvelle phrase type" });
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
  redirect("/espace");
}
