import { redirect } from "next/navigation";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dogPhotoUrl } from "@/lib/espace/data";
import { Onboarding } from "./Onboarding";

export const metadata = { title: "Bienvenue" };

export default async function BienvenuePage() {
  const ctx = await getEspaceContext();
  if (ctx.preview) redirect("/espace-client");
  const supabase = await createClient();
  const { data: prefs } = await supabase.from("client_preferences").select("onboarded_at").eq("client_id", ctx.client.id).maybeSingle();
  if (prefs?.onboarded_at) redirect("/espace-client");
  const photo = await dogPhotoUrl(ctx.duo.photo_path);
  return <Onboarding firstName={ctx.client.first_name} dogName={ctx.duo.name} photo={photo} />;
}
