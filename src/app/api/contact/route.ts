import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { AMANDINE_INBOX, EMAIL_FROM, EMAIL_FROM_AMANDINE, PHONE_DISPLAY, SITE_DOMAIN, SITE_URL } from "@/lib/site";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const schema = z.object({
  fullName: z.string().min(2),
  phone: z.string(),
  email: z.string().email(),
  address: z.string().min(2),
  dogName: z.string().min(1),
  dogBreed: z.string().min(1),
  dogAge: z.string().min(1),
  dogSex: z.enum(["male", "female"]),
  dogNeutered: z.boolean(),
  servicesInterest: z.array(z.string()).min(1),
  description: z.string().min(30),
  availability: z.array(z.object({ date: z.string().min(1), timeOfDay: z.string() })).min(5),
  rgpdConsent: z.literal(true),
});

const serviceLabels: Record<string, string> = {
  chiot: "Éducation chiot",
  "pre-adoption": "Pré-adoption",
  reeducation: "Rééducation comportementale",
  "renforcement-lien": "Renforcement du lien",
  autre: "Autre",
};

const timeLabels: Record<string, string> = {
  morning: "Matin",
  afternoon: "Après-midi",
  evening: "Soir",
};

/**
 * Formulaire de contact du site. La demande est TOUJOURS enregistrée en base
 * (admin > Demandes), puis les e-mails partent si Resend est configuré. Le
 * visiteur ne voit « Message envoyé » que si la demande est réellement sauvée
 * ou transmise : un premier contact ne se perd plus jamais.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }

  const raw = parsed.data;

  // 1. Enregistrement en base (lecture réservée à l'administratrice, écriture par cette route seulement)
  let savedId: string | null = null;
  try {
    const db = createAdminClient();
    const { data, error } = await db
      .from("contact_requests")
      .insert({
        full_name: raw.fullName.slice(0, 160),
        email: raw.email.slice(0, 200),
        phone: raw.phone.slice(0, 40),
        address: raw.address.slice(0, 300),
        dog_name: raw.dogName.slice(0, 80),
        dog_breed: raw.dogBreed.slice(0, 120),
        dog_age: raw.dogAge.slice(0, 60),
        dog_sex: raw.dogSex,
        dog_neutered: raw.dogNeutered,
        services: raw.servicesInterest.slice(0, 10),
        message: raw.description.slice(0, 5000),
        availability: raw.availability.slice(0, 20),
        consent_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) console.error("[contact] enregistrement impossible :", error.message);
    savedId = data?.id ?? null;
  } catch (e) {
    console.error("[contact] base indisponible :", e instanceof Error ? e.message : e);
  }
  // Échappement HTML de toutes les saisies avant injection dans les e-mails.
  const d = {
    ...raw,
    fullName: esc(raw.fullName),
    phone: esc(raw.phone),
    email: esc(raw.email),
    address: esc(raw.address),
    dogName: esc(raw.dogName),
    dogBreed: esc(raw.dogBreed),
    dogAge: esc(raw.dogAge),
    description: esc(raw.description),
    availability: raw.availability.map((a) => ({ date: esc(a.date), timeOfDay: a.timeOfDay })),
    servicesInterest: raw.servicesInterest.map(esc),
  };

  const availabilityRows = d.availability
    .map((a) => `<li>${a.date} · ${timeLabels[a.timeOfDay] ?? a.timeOfDay}</li>`)
    .join("");

  const servicesRows = d.servicesInterest
    .map((s) => `<li>${serviceLabels[s] ?? s}</li>`)
    .join("");

  const toAmandine = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"/></head>
<body style="font-family: sans-serif; color: #1c2018; max-width: 640px; margin: 0 auto; padding: 24px;">
  <div style="background:#8f9e63; color:#fbfaf4; padding:16px 24px; border-radius:12px; margin-bottom:24px;">
    <strong style="font-size:18px;">Nouvelle demande de contact · Nova Lien</strong>
  </div>

  <h2 style="font-size:16px; margin-bottom:4px;">Coordonnées</h2>
  <table style="width:100%; border-collapse:collapse; margin-bottom:24px;">
    <tr><td style="padding:6px 0; color:#7a7f6b; width:140px;">Nom</td><td><strong>${d.fullName}</strong></td></tr>
    <tr><td style="padding:6px 0; color:#7a7f6b;">Téléphone</td><td>${d.phone}</td></tr>
    <tr><td style="padding:6px 0; color:#7a7f6b;">Email</td><td>${d.email}</td></tr>
    <tr><td style="padding:6px 0; color:#7a7f6b;">Commune</td><td>${d.address}</td></tr>
  </table>

  <h2 style="font-size:16px; margin-bottom:4px;">Le chien</h2>
  <table style="width:100%; border-collapse:collapse; margin-bottom:24px;">
    <tr><td style="padding:6px 0; color:#7a7f6b; width:140px;">Nom</td><td>${d.dogName}</td></tr>
    <tr><td style="padding:6px 0; color:#7a7f6b;">Race</td><td>${d.dogBreed}</td></tr>
    <tr><td style="padding:6px 0; color:#7a7f6b;">Âge</td><td>${d.dogAge}</td></tr>
    <tr><td style="padding:6px 0; color:#7a7f6b;">Sexe</td><td>${d.dogSex === "male" ? "Mâle" : "Femelle"}</td></tr>
    <tr><td style="padding:6px 0; color:#7a7f6b;">Stérilisé(e)</td><td>${d.dogNeutered ? "Oui" : "Non"}</td></tr>
  </table>

  <h2 style="font-size:16px; margin-bottom:4px;">Services demandés</h2>
  <ul style="margin:0 0 24px; padding-left:20px;">${servicesRows}</ul>

  <h2 style="font-size:16px; margin-bottom:4px;">Description</h2>
  <p style="background:#f1ecdc; padding:16px; border-radius:8px; margin-bottom:24px; line-height:1.6;">${d.description.replace(/\n/g, "<br/>")}</p>

  <h2 style="font-size:16px; margin-bottom:4px;">Disponibilités</h2>
  <ul style="margin:0 0 24px; padding-left:20px;">${availabilityRows}</ul>

  <p style="font-size:12px; color:#7a7f6b;">Envoyé via le formulaire ${SITE_DOMAIN}</p>
</body>
</html>`;

  const toClient = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"/></head>
<body style="font-family: sans-serif; color: #1c2018; max-width: 640px; margin: 0 auto; padding: 24px;">
  <div style="background:#8f9e63; color:#fbfaf4; padding:24px; border-radius:16px; margin-bottom:32px; text-align:center;">
    <div style="font-size:36px; margin-bottom:8px;">🐾</div>
    <strong style="font-size:20px;">Merci, ${d.fullName} !</strong>
    <p style="margin:8px 0 0; opacity:0.9; font-size:15px;">Votre message a bien été reçu.</p>
  </div>

  <p style="font-size:16px; line-height:1.65; margin-bottom:16px;">
    Je vous recontacterai dans les meilleurs délais, généralement <strong>sous 48h</strong>,
    pour convenir d'un premier échange.
  </p>
  <p style="font-size:16px; line-height:1.65; margin-bottom:32px;">
    En attendant, n'hésitez pas à consulter mes <a href="${SITE_URL}/faq" style="color:#6b7a44;">questions fréquentes</a>
    ou à me contacter directement au <strong>${PHONE_DISPLAY}</strong>.
  </p>

  <p style="font-size:14px; color:#7a7f6b; border-top:1px solid #e8e4d4; padding-top:16px;">
    Amandine Pinto · Éducatrice canin comportementaliste<br/>
    Nova Lien · Dijon &amp; alentours
  </p>
</body>
</html>`;

  // 2. E-mails (Amandine + accusé de réception) si Resend est configuré
  const key = process.env.RESEND_API_KEY ?? "";
  let emailStatus: "sent" | "skipped" | "failed" = "skipped";
  if (key && !/^re_x+$/i.test(key) && key.length >= 20) {
    try {
      const resend = new Resend(key);
      const results = await Promise.all([
        resend.emails.send({
          from: EMAIL_FROM,
          to: AMANDINE_INBOX,
          replyTo: raw.email,
          subject: `Nouvelle demande de ${raw.fullName} (${raw.address})`,
          html: toAmandine,
        }),
        resend.emails.send({
          from: EMAIL_FROM_AMANDINE,
          to: raw.email,
          subject: "Votre demande a bien été reçue · Nova Lien",
          html: toClient,
        }),
      ]);
      emailStatus = results.some((r) => r.error) ? "failed" : "sent";
    } catch (err) {
      console.error("Resend error:", err);
      emailStatus = "failed";
    }
  }
  if (savedId) await createAdminClient().from("contact_requests").update({ email_status: emailStatus }).eq("id", savedId);

  if (!savedId && emailStatus !== "sent") {
    return NextResponse.json({ error: "La demande n'a pas pu être enregistrée" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
