import { Plus } from "lucide-react";
import { ButtonLink, Notice, PageHeader } from "@/components/private/ui";
import { DuoSearch } from "@/components/private/admin/DuoSearch";
import { searchDuos } from "./search";

export const metadata = { title: "Dossiers" };

export default async function DossiersPage({ searchParams }: { searchParams: Promise<{ q?: string; supprime?: string }> }) {
  const { q, supprime } = await searchParams;
  const first = await searchDuos(q ?? "", "active", 0);
  return (
    <>
      <PageHeader
        eyebrow="Accompagnements"
        title="Dossiers clients"
        actions={
          <ButtonLink href="/admin/dossiers/nouveau">
            <Plus size={16} strokeWidth={1.8} /> Nouveau dossier
          </ButtonLink>
        }
      />
      {supprime && (
        <div style={{ marginBottom: 14 }}>
          <Notice>Le dossier a été définitivement supprimé (données, fichiers et compte).</Notice>
        </div>
      )}
      <DuoSearch initial={first.rows} initialTotal={first.total} initialQ={q} />
    </>
  );
}
