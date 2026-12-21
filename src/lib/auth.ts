import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export type Role = "admin" | "client";

export type Viewer = {
  userId: string;
  email: string;
  role: Role;
  clientId: string | null;
  displayName: string | null;
};

export const PREVIEW_COOKIE = "nl_preview_dog";
export const DUO_COOKIE = "nl_duo";

/**
 * Utilisateur courant, vérifié auprès de Supabase Auth (JWT validé).
 * Les e-mails listés dans ADMIN_EMAILS sont promus administratrices.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const userId = claims.sub;
  const email = String(claims.email ?? "").toLowerCase();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, client_id, display_name")
    .eq("id", userId)
    .maybeSingle();

  const shouldBeAdmin = email && env.adminEmails.includes(email);
  if (shouldBeAdmin && profile?.role !== "admin") {
    const admin = createAdminClient();
    await admin
      .from("profiles")
      .upsert({ id: userId, role: "admin", display_name: profile?.display_name ?? "Amandine" }, { onConflict: "id" });
    return { userId, email, role: "admin", clientId: profile?.client_id ?? null, displayName: profile?.display_name ?? "Amandine" };
  }

  if (!profile) return null;
  return {
    userId,
    email,
    role: profile.role as Role,
    clientId: profile.client_id,
    displayName: profile.display_name,
  };
});

/** Pour les pages admin : redirige si non autorisé. */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/connexion?next=/admin");
  if (viewer.role !== "admin") redirect("/espace-client");
  return viewer;
}

/** Pour les Server Actions admin : lève une erreur (ne se fie jamais au seul proxy). */
export async function assertAdmin(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "admin") throw new Error("Accès réservé à l'administratrice.");
  return viewer;
}

/** Pour les Server Actions client : seul un vrai client (pas un aperçu admin) peut écrire. */
export async function assertClient(): Promise<Viewer & { clientId: string }> {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "client" || !viewer.clientId) {
    throw new Error("Action réservée au client (l'aperçu est en lecture seule).");
  }
  return viewer as Viewer & { clientId: string };
}

export type DuoSummary = {
  id: string;
  name: string;
  photo_path: string | null;
  client_id: string;
};

export type EspaceContext = {
  viewer: Viewer;
  /** true quand Amandine consulte l'espace d'un client (« Voir comme le client »). */
  preview: boolean;
  readOnly: boolean;
  client: { id: string; first_name: string; last_name: string; email: string | null };
  duos: DuoSummary[];
  duo: DuoSummary;
};

/**
 * Contexte de l'espace client : client, duos, duo sélectionné.
 * Gère l'aperçu admin (cookie nl_preview_dog) en lecture seule.
 */
export const getEspaceContext = cache(async (): Promise<EspaceContext> => {
  const viewer = await getViewer();
  if (!viewer) redirect("/connexion?next=/espace-client");
  const supabase = await createClient();
  const jar = await cookies();

  let clientId: string | null = viewer.clientId;
  let preview = false;
  let previewDogId: string | null = null;

  if (viewer.role === "admin") {
    previewDogId = jar.get(PREVIEW_COOKIE)?.value ?? null;
    if (!previewDogId) redirect("/admin");
    const { data: dog } = await supabase.from("dogs").select("client_id").eq("id", previewDogId).maybeSingle();
    if (!dog) redirect("/admin");
    clientId = dog.client_id;
    preview = true;
  }
  if (!clientId) redirect("/connexion?erreur=compte");

  const [{ data: client }, { data: dogs }] = await Promise.all([
    supabase.from("clients").select("id, first_name, last_name, email").eq("id", clientId).maybeSingle(),
    supabase
      .from("dogs")
      .select("id, name, photo_path, client_id")
      .eq("client_id", clientId)
      .is("archived_at", null)
      .order("created_at"),
  ]);
  if (!client || !dogs || dogs.length === 0) redirect("/connexion?erreur=dossier");

  const wanted = previewDogId ?? jar.get(DUO_COOKIE)?.value;
  const duo = dogs.find((d) => d.id === wanted) ?? dogs[0];

  return { viewer, preview, readOnly: preview, client, duos: dogs, duo };
});
