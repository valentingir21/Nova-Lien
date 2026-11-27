"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, Dog, Search, Users } from "lucide-react";
import { searchDuos, type DuoRow } from "@/app/admin/dossiers/search";
import { Badge, Button, EmptyState, Gauge, Skeleton } from "@/components/private/ui";
import { fmtShort, fmtHour } from "@/lib/domain/dates";
import f from "@/components/private/fields/fields.module.css";
import p from "@/components/private/espace/pages.module.css";
import u from "@/components/private/ui/ui.module.css";
import a from "./admin.module.css";

const FILTERS = [
  { v: "active", l: "Actifs" },
  { v: "pending", l: "En attente d'invitation" },
  { v: "archived", l: "Archivés" },
  { v: "all", l: "Tous" },
];
const STATUS = {
  active: { l: "Actif", t: "success" as const },
  invited: { l: "Invitation envoyée", t: "warm" as const },
  not_invited: { l: "Pas encore invité", t: "neutral" as const },
  archived: { l: "Archivé", t: "neutral" as const },
};

export function DuoSearch({ initial, initialTotal, initialQ = "" }: { initial: DuoRow[]; initialTotal: number; initialQ?: string }) {
  const [q, setQ] = useState(initialQ);
  const [filter, setFilter] = useState("active");
  const [rows, setRows] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [pending, start] = useTransition();
  const first = useRef(true);

  useEffect(() => {
    if (first.current && !initialQ) {
      first.current = false;
      return;
    }
    first.current = false;
    const t = setTimeout(() => {
      start(async () => {
        const res = await searchDuos(q, filter, 0);
        setRows(res.rows);
        setTotal(res.total);
      });
    }, 220);
    return () => clearTimeout(t);
  }, [q, filter, initialQ]);

  return (
    <>
      <div className={a.toolbar}>
        <div className={p.search} style={{ flex: "1 1 320px", marginBottom: 0 }}>
          <Search size={18} strokeWidth={1.6} />
          <input className={f.input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom du client, du chien, téléphone…" aria-label="Rechercher un dossier" autoFocus />
        </div>
        <div className={p.filters} style={{ marginBottom: 0 }}>
          {FILTERS.map((x) => (
            <button key={x.v} type="button" className={`${p.filter} ${filter === x.v ? p.filterOn : ""}`} onClick={() => setFilter(x.v)} aria-pressed={filter === x.v}>
              {x.l}
            </button>
          ))}
        </div>
      </div>
      <p style={{ fontSize: 13.5, color: "var(--nl-muted)", marginBottom: 12 }} aria-live="polite">
        {pending ? "Recherche…" : `${total} dossier${total > 1 ? "s" : ""}`}
      </p>
      {pending && rows.length === 0 ? (
        <div className={a.duoGrid}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} h={150} r={20} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Users} title="Aucun dossier trouvé" text="Vérifiez l'orthographe ou changez de filtre." />
      ) : (
        <div className={a.duoGrid} style={{ opacity: pending ? 0.6 : 1, transition: "opacity .2s" }}>
          {rows.map((r, i) => (
            <Link key={r.dog_id} href={`/admin/dossiers/${r.dog_id}`} className={`${u.card} ${u.cardLink} ${i % 3 === 1 ? u.cardCream : ""} ${a.duoCard}`}>
              <div className={a.duoTop}>
                <span className={a.duoPhoto}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.photo ? <img src={r.photo} alt="" /> : <Dog size={26} strokeWidth={1.3} />}
                </span>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 18 }}>{r.dog_name}</p>
                  <p style={{ fontSize: 14, color: "var(--nl-body)" }}>{r.client_name}</p>
                  {r.phone && <p style={{ fontSize: 12.5, color: "var(--nl-muted)" }}>{r.phone}</p>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Badge tone={STATUS[r.status].t} dot>
                  {STATUS[r.status].l}
                </Badge>
                {r.next_appointment && (
                  <Badge tone="sage">
                    <CalendarDays size={12} strokeWidth={2} /> {fmtShort(r.next_appointment)} {fmtHour(r.next_appointment)}
                  </Badge>
                )}
              </div>
              {r.package_total ? (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--nl-muted)", marginBottom: 6 }}>
                    <span>Forfait</span>
                    <span>
                      {r.package_used ?? 0}/{r.package_total}
                    </span>
                  </div>
                  <Gauge value={(r.package_used ?? 0) / r.package_total} onCream={i % 3 === 1} />
                </div>
              ) : (
                <p style={{ fontSize: 12.5, color: "var(--nl-muted)" }}>Pas de forfait</p>
              )}
            </Link>
          ))}
        </div>
      )}
      {rows.length < total && (
        <div style={{ textAlign: "center", marginTop: 16 }}>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await searchDuos(q, filter, rows.length);
                setRows((xs) => [...xs, ...res.rows]);
              })
            }
          >
            Charger plus
          </Button>
        </div>
      )}
    </>
  );
}
