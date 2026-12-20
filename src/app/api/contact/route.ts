import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { CONTACT_EMAIL, EMAIL_FROM } from "@/lib/site";
import { HONEYPOT_FIELD, rateLimited, spamVerdict } from "@/lib/contact/antispam";
import { confirmationEmail, requestEmail, type ContactRequest } from "@/lib/contact/emails";

// Longueurs : on tronque plutôt que de refuser (le formulaire n'impose pas de maximum).
const text = (min: number, max: number) => z.string().trim().min(min).transform((v) => v.slice(0, max));

const schema = z.object({
  fullName: text(2, 160),
  phone: text(0, 40),
  email: z.string().trim().email().max(200),
  address: text(2, 300),
  dogName: text(1, 80),
  dogBreed: text(1, 120),
  dogAge: text(1, 60),
  dogSex: z.enum(["male", "female"]),
  dogNeutered: z.boolean(),
  servicesInterest: z.array(z.string().max(40)).min(1).transform((v) => v.slice(0, 10)),
  description: text(30, 5000),
  availability: z
    .array(z.object({ date: text(1, 80), timeOfDay: z.string().max(20), timeRange: z.string().trim().max(40).optional() }))
    .min(5)
    .transform((v) => v.slice(0, 20).map((x) => ({ date: x.date, timeOfDay: x.timeOfDay, ...(x.timeRange ? { timeRange: x.timeRange } : {}) }))),
  rgpdConsent: z.literal(true),
});

const DB_TIMEOUT_MS = 5_000;

/** Enregistre la demande (admin > Demandes). Jamais bloquant : null si la base est injoignable. */
async function saveRequest(r: ContactRequest): Promise<string | null> {
  const insert = (async () => {
    const { data, error } = await createAdminClient()
      .from("contact_requests")
      .insert({
        full_name: r.fullName,
        email: r.email,
        phone: r.phone,
        address: r.address,
        dog_name: r.dogName,
        dog_breed: r.dogBreed,
        dog_age: r.dogAge,
        dog_sex: r.dogSex,
        dog_neutered: r.dogNeutered,
        services: r.servicesInterest,
        message: r.description,
        availability: r.availability,
        consent_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id as string;
  })();
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("délai dépassé")), DB_TIMEOUT_MS));
  try {
    return await Promise.race([insert, timeout]);
  } catch (e) {
    console.error("[contact] enregistrement en base impossible :", e instanceof Error ? e.message : e);
    return null;
  }
}

async function setEmailStatus(id: string | null, status: "sent" | "failed") {
  if (!id) return;
  try {
    await createAdminClient().from("contact_requests").update({ email_status: status }).eq("id", id);
  } catch {
    /* base injoignable : sans conséquence pour le visiteur */
  }
}

/**
 * Formulaire de contact du site.
 * 1. Anti-spam (champ piège, délai minimal, fréquence par IP).
 * 2. Enregistrement en base si elle répond (jamais bloquant).
 * 3. Demande complète envoyée à Amandine : c'est elle qui fait foi. Si cet e-mail
 *    échoue, le visiteur voit une erreur (même si la demande est en base).
 * 4. Confirmation au visiteur, « Répondre à » Amandine (un échec ne bloque pas).
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const now = Date.now();
  const verdict = spamVerdict({ honeypot: body?.[HONEYPOT_FIELD], startedAt: body?.startedAt, now });
  if (verdict !== "ok") {
    console.info(`[contact] demande ignorée (anti-spam : ${verdict})`);
    return NextResponse.json({ ok: true });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "inconnue";
  if (rateLimited(ip, now)) {
    return NextResponse.json({ error: "Trop de demandes envoyées. Réessayez dans quelques minutes." }, { status: 429 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation error", details: parsed.error.flatten() }, { status: 422 });
  }
  const r: ContactRequest = parsed.data;

  const savedId = await saveRequest(r);

  const key = env.resendKey;
  if (!key) {
    console.error("[contact] RESEND_API_KEY absente ou factice : e-mail à Amandine impossible");
    await setEmailStatus(savedId, "failed");
    return NextResponse.json({ error: "L'envoi de la demande a échoué" }, { status: 502 });
  }

  const resend = new Resend(key);
  const toAmandine = requestEmail(r);
  const toVisitor = confirmationEmail(r);
  const [amandine, visitor] = await Promise.allSettled([
    resend.emails.send({ from: EMAIL_FROM, to: CONTACT_EMAIL, replyTo: r.email, ...toAmandine }),
    resend.emails.send({ from: EMAIL_FROM, to: r.email, replyTo: CONTACT_EMAIL, ...toVisitor }),
  ]);

  const amandineOk = amandine.status === "fulfilled" && !amandine.value.error;
  if (!amandineOk) {
    const reason = amandine.status === "rejected" ? String(amandine.reason) : amandine.value.error?.message;
    console.error("[contact] e-mail à Amandine non envoyé :", reason);
  }
  if (visitor.status === "rejected" || visitor.value.error) {
    console.warn("[contact] confirmation au visiteur non envoyée :", visitor.status === "rejected" ? String(visitor.reason) : visitor.value.error?.message);
  }

  await setEmailStatus(savedId, amandineOk ? "sent" : "failed");
  if (!amandineOk) return NextResponse.json({ error: "L'envoi de la demande a échoué" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
