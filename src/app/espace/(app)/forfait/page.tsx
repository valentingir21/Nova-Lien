import { Wallet } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtNumeric } from "@/lib/domain/dates";
import { formatEuros, packageProgress } from "@/lib/domain/progress";
import { labelOf, PAYMENT_METHODS } from "@/lib/schemas/options";
import { Badge, Card, EmptyState, PageHeader } from "@/components/private/ui";
import { Ring } from "@/components/private/espace/Ring";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Mon forfait" };

export default async function ForfaitPage() {
  const { duo } = await getEspaceContext();
  const supabase = await createClient();
  const [{ data: packages }, { data: appts }, { data: settings }] = await Promise.all([
    supabase.from("packages").select("id, title, purchase_date, sessions_count, amount_cents, payment_method").eq("dog_id", duo.id).order("purchase_date", { ascending: false }),
    supabase.from("appointments").select("id, package_id, starts_at, status").eq("dog_id", duo.id),
    supabase.from("settings").select("vat_exempt, vat_mention").eq("id", 1).maybeSingle(),
  ]);
  const list = packages ?? [];
  const vat = settings?.vat_exempt ? settings.vat_mention : null;

  return (
    <>
      <PageHeader eyebrow="Accompagnement" title="Mon forfait" lead="Vos séances, en toute transparence." />
      {list.length === 0 ? (
        <EmptyState icon={Wallet} title="Aucun forfait pour l'instant" text="Votre forfait apparaîtra ici dès qu'il sera enregistré par Amandine." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {list.map((p, i) => {
            const prog = packageProgress(p, appts ?? []);
            return (
              <Card key={p.id} tone={i === 0 ? "white" : "cream"} pad="lg">
                <div className={s.pkgHero}>
                  <div className={s.ring}>
                    <Ring done={prog.done} total={prog.total} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <h2 style={{ fontSize: 20 }}>{p.title}</h2>
                      <Badge tone={prog.remaining > 0 ? "sage" : "neutral"}>{prog.remaining > 0 ? (i === 0 ? "En cours" : "Actif") : "Terminé"}</Badge>
                    </div>
                    <p style={{ color: "var(--nl-body)", marginTop: 6 }}>
                      {prog.done} séance{prog.done > 1 ? "s" : ""} réalisée{prog.done > 1 ? "s" : ""}, {prog.remaining} restante{prog.remaining > 1 ? "s" : ""}
                      {prog.planned > 0 ? ` (dont ${prog.planned} déjà planifiée${prog.planned > 1 ? "s" : ""})` : ""}.
                    </p>
                    <dl className={s.kv}>
                      <div>
                        <dt>Date d&apos;achat</dt>
                        <dd>{fmtNumeric(p.purchase_date + "T12:00:00Z")}</dd>
                      </div>
                      <div>
                        <dt>Séances achetées</dt>
                        <dd>{p.sessions_count}</dd>
                      </div>
                      <div>
                        <dt>Montant</dt>
                        <dd>{formatEuros(p.amount_cents)}</dd>
                      </div>
                      <div>
                        <dt>Mode de paiement</dt>
                        <dd>{labelOf(PAYMENT_METHODS, p.payment_method) || "Non précisé"}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </Card>
            );
          })}
          {vat && <p style={{ fontSize: 13, color: "var(--nl-muted)", marginTop: 4 }}>{vat}</p>}
        </div>
      )}
    </>
  );
}
