import Link from "next/link";
import { Wallet } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtNumeric } from "@/lib/domain/dates";
import { formatEuros, packageProgress } from "@/lib/domain/progress";
import { Badge, Card, EmptyState, PageHeader } from "@/components/private/ui";
import { Ring } from "@/components/private/espace/Ring";
import { WhatNext } from "@/components/private/espace/WhatNext";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Mon forfait" };

export default async function ForfaitPage() {
  const { duo, client, readOnly } = await getEspaceContext();
  const supabase = await createClient();
  const [{ data: packages }, { data: appts }, { data: settings }, { data: reports }, { data: renewal }] = await Promise.all([
    supabase.from("packages").select("id, title, purchase_date, sessions_count, amount_cents, payment_method, payment_status").eq("dog_id", duo.id).order("purchase_date", { ascending: false }),
    supabase.from("appointments").select("id, package_id, starts_at, status, type").eq("dog_id", duo.id).order("starts_at"),
    supabase.from("settings").select("vat_exempt, vat_mention").eq("id", 1).maybeSingle(),
    supabase.from("session_reports").select("id, appointment_id").eq("dog_id", duo.id).eq("status", "published"),
    supabase.from("client_requests").select("id").eq("client_id", client.id).eq("kind", "renewal").eq("status", "new").limit(1),
  ]);
  const reportOf = new Map((reports ?? []).filter((r) => r.appointment_id).map((r) => [r.appointment_id as string, r.id]));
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
                        <dt>Règlement</dt>
                        <dd>
                          <Badge tone={p.payment_status === "paid" ? "success" : "warm"} dot>
                            {p.payment_status === "paid" ? "Réglé" : "À régler"}
                          </Badge>
                        </dd>
                      </div>
                    </dl>
                    {(() => {
                      const done = (appts ?? []).filter((a) => a.package_id === p.id && a.status === "done");
                      return done.length > 0 ? (
                        <ul className={s.sessionList} aria-label="Séances réalisées">
                          {done.map((a, n) => {
                            const rep = reportOf.get(a.id);
                            const label = (
                              <>
                                <span>
                                  <strong>Séance {n + 1}</strong> · {fmtNumeric(a.starts_at)}
                                </span>
                                <span style={{ fontSize: 13, color: rep ? "var(--nl-sage-deep)" : "var(--nl-muted)", fontWeight: 600 }}>{rep ? "Compte rendu" : "En préparation"}</span>
                              </>
                            );
                            return <li key={a.id}>{rep ? <Link href={`/espace-client/seances/${rep}`}>{label}</Link> : <span>{label}</span>}</li>;
                          })}
                        </ul>
                      ) : null;
                    })()}
                  </div>
                </div>
              </Card>
            );
          })}
          {list[0] && packageProgress(list[0], appts ?? []).remaining === 1 && (
            <WhatNext dogId={duo.id} dogName={duo.name} already={(renewal ?? []).length > 0} readOnly={readOnly} />
          )}
          {vat && <p style={{ fontSize: 13, color: "var(--nl-muted)", marginTop: 4 }}>{vat}</p>}
        </div>
      )}
    </>
  );
}
