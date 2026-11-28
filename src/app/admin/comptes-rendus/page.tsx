import Link from "next/link";
import { BookOpenText } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtShort } from "@/lib/domain/dates";
import { Badge, Card, EmptyState, PageHeader } from "@/components/private/ui";
import a from "@/components/private/admin/admin.module.css";
import { NewReportPicker } from "@/components/private/admin/ReportTools";
import { reportsToWrite } from "@/lib/admin/counters";
import { APPOINTMENT_TYPES, labelOf } from "@/lib/schemas/options";

export const metadata = { title: "Comptes rendus" };

export default async function ReportsList({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireAdmin();
  const { statut = "tous" } = await searchParams;
  const supabase = await createClient();
  let q = supabase
    .from("session_reports")
    .select("id, status, session_number, session_total, session_date, published_at, dogs(id, name, clients(first_name, last_name)), client_feedback(submitted_at, read_by_admin_at)")
    .order("session_date", { ascending: false })
    .limit(100);
  if (statut === "brouillons") q = q.eq("status", "draft");
  if (statut === "publies") q = q.eq("status", "published");
  const [{ data }, rtw, { data: dogs }] = await Promise.all([q, reportsToWrite(supabase), supabase.from("dogs").select("id, name, clients(first_name, last_name)").is("archived_at", null).order("name")]);
  const sessions = rtw.toWrite.map((x) => {
    const d = x.dogs as unknown as { id: string; name: string } | null;
    return { id: x.id, dogId: d?.id ?? "", label: `${labelOf(APPOINTMENT_TYPES, x.type)} du ${fmtShort(x.starts_at)}` };
  });
  return (
    <>
      <PageHeader eyebrow="Suivi" title="Comptes rendus" lead="Rédigez un compte rendu ici, ou depuis le tableau de bord et le dossier du duo." />
      <Card style={{ marginBottom: 14 }}>
        <p style={{ fontWeight: 650, marginBottom: 8 }}>Nouveau compte rendu</p>
        <NewReportPicker
          duos={(dogs ?? []).map((d) => {
            const c = d.clients as unknown as { first_name: string; last_name: string } | null;
            return { id: d.id, label: `${d.name} · ${c ? `${c.first_name} ${c.last_name}`.trim() : ""}` };
          })}
          sessions={sessions}
        />
      </Card>
      <div className={a.tabs}>
        {[
          ["tous", "Tous"],
          ["brouillons", "Brouillons"],
          ["publies", "Publiés"],
        ].map(([v, l]) => (
          <Link key={v} href={`?statut=${v}`} className={`${a.tabLink} ${statut === v ? a.tabOn : ""}`}>
            {l}
          </Link>
        ))}
      </div>
      {(data ?? []).length === 0 ? (
        <EmptyState icon={BookOpenText} title="Aucun compte rendu" />
      ) : (
        <Card>
          {(data ?? []).map((r) => {
            const dog = r.dogs as unknown as { id: string; name: string; clients: { first_name: string; last_name: string } };
            const fb = r.client_feedback as unknown as { submitted_at: string | null; read_by_admin_at: string | null } | null;
            return (
              <Link key={r.id} href={`/admin/comptes-rendus/${r.id}`} className={a.row}>
                <span className={a.rowMain}>
                  <span className={a.rowTitle} style={{ display: "block" }}>
                    {dog.name} · {dog.clients.first_name} {dog.clients.last_name}
                  </span>
                  <span className={a.rowSub} style={{ display: "block" }}>
                    {r.session_number ? `Séance ${r.session_number}/${r.session_total ?? "?"} · ` : ""}
                    {fmtShort(r.session_date)}
                  </span>
                </span>
                {fb?.submitted_at && !fb.read_by_admin_at && <Badge tone="warm">Nouveau retour</Badge>}
                <Badge tone={r.status === "published" ? "success" : "warm"} dot>
                  {r.status === "published" ? "Publié" : "Brouillon"}
                </Badge>
              </Link>
            );
          })}
        </Card>
      )}
    </>
  );
}
