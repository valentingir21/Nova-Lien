import { MessageSquareQuote } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtShort } from "@/lib/domain/dates";
import { Badge, Card, EmptyState, PageHeader } from "@/components/private/ui";
import { TestimonialActions } from "@/components/private/admin/SmallActions";

export const metadata = { title: "Témoignages" };

export default async function TestimonialsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("testimonials").select("*").order("created_at", { ascending: false });
  const tone = { pending: "warm", published: "success", rejected: "neutral" } as const;
  const label = { pending: "À valider", published: "Publié sur le site", rejected: "Non publié" } as const;
  return (
    <>
      <PageHeader
        eyebrow="Contenus"
        title="Témoignages"
        lead="Les avis laissés par vos clients. Une fois validés, ils s'affichent sur la page d'accueil du site (la section n'apparaît que s'il y a au moins un avis publié)."
      />
      {(data ?? []).length === 0 && <EmptyState icon={MessageSquareQuote} title="Aucun avis pour l'instant" text="Vos clients peuvent laisser un avis depuis « Mon compte »." />}
      <div style={{ display: "grid", gap: 10 }}>
        {(data ?? []).map((t, i) => (
          <Card key={t.id} tone={i % 2 ? "cream" : "white"} pad="lg">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
              <p style={{ fontWeight: 650 }}>
                {t.author_name}
                {t.dog_name ? ` et ${t.dog_name}` : ""} <span style={{ fontWeight: 400, color: "var(--nl-muted)", fontSize: 13 }}>· {fmtShort(t.created_at)}</span>
              </p>
              <Badge tone={tone[t.status as keyof typeof tone]} dot>
                {label[t.status as keyof typeof label]}
              </Badge>
            </div>
            <p className="nl-prose" style={{ marginBottom: 14 }}>« {t.content} »</p>
            <TestimonialActions id={t.id} status={t.status} />
          </Card>
        ))}
      </div>
    </>
  );
}
