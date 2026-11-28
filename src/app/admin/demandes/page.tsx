import Link from "next/link";
import { Inbox } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtShort } from "@/lib/domain/dates";
import { Badge, Card, EmptyState, PageHeader } from "@/components/private/ui";
import a from "@/components/private/admin/admin.module.css";
import { CONTACT_STATUS } from "@/lib/admin/contact";

export const metadata = { title: "Demandes de contact" };

export default async function DemandesPage({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireAdmin();
  const { statut = "actives" } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("contact_requests").select("id, full_name, dog_name, dog_breed, address, services, status, created_at, email_status").order("created_at", { ascending: false }).limit(200);
  if (statut === "actives") q = q.in("status", ["new", "in_progress"]);
  else if (statut !== "toutes") q = q.eq("status", statut);
  const { data } = await q;
  return (
    <>
      <PageHeader eyebrow="Site public" title="Demandes de contact" lead="Chaque message du formulaire du site arrive ici, même si l'e-mail n'a pas pu partir." />
      <div className={a.tabs}>
        {[
          ["actives", "À traiter"],
          ["converted", "Dossier créé"],
          ["closed", "Sans suite"],
          ["toutes", "Toutes"],
        ].map(([v, l]) => (
          <Link key={v} href={`?statut=${v}`} className={`${a.tabLink} ${statut === v ? a.tabOn : ""}`}>
            {l}
          </Link>
        ))}
      </div>
      {(data ?? []).length === 0 ? (
        <EmptyState icon={Inbox} title="Aucune demande ici" text="Les nouvelles demandes du formulaire de contact apparaîtront dans cette liste." />
      ) : (
        <Card>
          {(data ?? []).map((c) => {
            const st = CONTACT_STATUS[c.status as keyof typeof CONTACT_STATUS] ?? CONTACT_STATUS.new;
            return (
              <Link key={c.id} href={`/admin/demandes/${c.id}`} className={a.row}>
                <span className={a.avatar}>
                  <Inbox size={20} strokeWidth={1.4} />
                </span>
                <span className={a.rowMain}>
                  <span className={a.rowTitle} style={{ display: "block" }}>
                    {c.full_name}
                    {c.dog_name ? ` · ${c.dog_name}` : ""}
                  </span>
                  <span className={a.rowSub} style={{ display: "block" }}>
                    {fmtShort(c.created_at)}
                    {c.address ? ` · ${c.address}` : ""}
                    {c.email_status && c.email_status !== "sent" ? " · e-mail non parti" : ""}
                  </span>
                </span>
                <Badge tone={st.t} dot>
                  {st.l}
                </Badge>
              </Link>
            );
          })}
        </Card>
      )}
    </>
  );
}
