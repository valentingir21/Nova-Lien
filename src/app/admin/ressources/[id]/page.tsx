import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { sanitizeBlocks } from "@/lib/content/blocks";
import { RESOURCE_CATEGORIES } from "@/lib/schemas/options";
import { ButtonLink, Card } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, SelectField, TextField, YesNoField } from "@/components/private/fields/AutosaveField";
import { ArticleEditor } from "@/components/private/admin/ArticleEditor";

export const metadata = { title: "Fiche" };

/** Rédaction d'une fiche lisible nativement sur téléphone (le PDF, s'il existe, reste téléchargeable). */
export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: r } = await supabase.from("resources").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const blocks = sanitizeBlocks(r.content);
  const paths = blocks.flatMap((b) => (b.type === "image" && b.path ? [b.path] : []));
  const { data: signed } = paths.length ? await supabase.storage.from("resources").createSignedUrls(paths, 3600) : { data: [] };
  const images = Object.fromEntries((signed ?? []).filter((x) => x.path && x.signedUrl).map((x) => [x.path as string, x.signedUrl as string]));
  return (
    <>
      <ButtonLink href="/admin/ressources" variant="ghost" size="sm">
        <ArrowLeft size={16} /> Ressources
      </ButtonLink>
      <h1 style={{ fontSize: "clamp(24px, 3vw, 32px)", margin: "10px 0 14px" }}>{r.title}</h1>
      <Card style={{ marginBottom: 14 }}>
        <AutosaveScope initialAt={r.updated_at}>
          <FieldGrid>
            <TextField target={{ table: "resources", id: r.id, field: "title" }} label="Titre" initial={r.title} />
            <TextField target={{ table: "resources", id: r.id, field: "category" }} label="Thème" initial={r.category} hint={RESOURCE_CATEGORIES.join(", ")} />
            <TextField target={{ table: "resources", id: r.id, field: "description" }} label="Description courte" initial={r.description} multiline rows={2} full />
            <SelectField target={{ table: "resources", id: r.id, field: "visibility" }} label="Visibilité" initial={r.visibility} allowEmpty={false} options={[{ value: "all", label: "Tous les clients" }, { value: "selected", label: "Seulement les duos choisis" }]} />
            <YesNoField target={{ table: "resources", id: r.id, field: "published" }} label="Publiée" labels={["Oui", "Masquée"]} initial={r.published} />
          </FieldGrid>
        </AutosaveScope>
        {r.storage_path && r.kind === "pdf" && <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginTop: 10 }}>Le PDF reste proposé en téléchargement à côté de la fiche rédigée.</p>}
      </Card>
      <ArticleEditor id={r.id} initial={blocks} images={images} maxMb={env.videoMaxMb} />
    </>
  );
}
