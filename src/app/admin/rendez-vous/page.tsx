import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, fmtDayLabel, fmtHour, parisToUtc, parisYmd, startOfWeek } from "@/lib/domain/dates";
import { APPOINTMENT_TYPES, labelOf } from "@/lib/schemas/options";
import { ButtonLink, Card, Collapsible, PageHeader } from "@/components/private/ui";
import { AppointmentForm, type DogOpt } from "@/components/private/admin/AppointmentForm";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Rendez-vous" };

export default async function AdminCalendar({ searchParams }: { searchParams: Promise<{ semaine?: string; nouveau?: string }> }) {
  await requireAdmin();
  const { semaine, nouveau } = await searchParams;
  const today = parisYmd();
  const monday = startOfWeek(/^\d{4}-\d{2}-\d{2}$/.test(semaine ?? "") ? semaine! : today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const supabase = await createClient();
  const [{ data: appts }, { data: dogs }, { data: places }] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, starts_at, type, status, place_label, dogs(id, name, clients(first_name))")
      .gte("starts_at", parisToUtc(monday).toISOString())
      .lt("starts_at", parisToUtc(addDays(monday, 7)).toISOString())
      .order("starts_at"),
    supabase
      .from("dogs")
      .select("id, name, clients(first_name, last_name), packages(id, title, purchase_date)")
      .is("archived_at", null)
      .order("name"),
    supabase.from("places").select("id, name, kind").is("archived_at", null).order("name"),
  ]);
  const dogOpts: DogOpt[] = (dogs ?? []).map((d) => {
    const c = d.clients as unknown as { first_name: string; last_name: string };
    const pk = ((d.packages as unknown as { id: string; title: string; purchase_date: string }[]) ?? []).sort((x, y) => y.purchase_date.localeCompare(x.purchase_date));
    return { id: d.id, label: `${d.name} · ${c.first_name} ${c.last_name}`.trim(), packages: pk.map((p) => ({ id: p.id, title: p.title })) };
  });
  const monthLabel = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <>
      <PageHeader
        eyebrow="Planning"
        title="Rendez-vous"
        lead={`Semaine du ${monthLabel.format(new Date(monday + "T12:00:00Z"))} au ${monthLabel.format(new Date(addDays(monday, 6) + "T12:00:00Z"))}`}
        actions={
          <>
            <ButtonLink href={`?semaine=${addDays(monday, -7)}`} variant="secondary" size="sm" aria-label="Semaine précédente">
              <ChevronLeft size={16} />
            </ButtonLink>
            <ButtonLink href="?" variant="secondary" size="sm">
              Aujourd&apos;hui
            </ButtonLink>
            <ButtonLink href={`?semaine=${addDays(monday, 7)}`} variant="secondary" size="sm" aria-label="Semaine suivante">
              <ChevronRight size={16} />
            </ButtonLink>
          </>
        }
      />
      <div style={{ marginBottom: 14 }}>
        <Collapsible title="Nouveau rendez-vous" icon={Plus} defaultOpen={!!nouveau}>
          {dogOpts.length ? <AppointmentForm dogs={dogOpts} places={places ?? []} defaultDate={today} /> : <p>Créez d&apos;abord un dossier.</p>}
        </Collapsible>
      </div>
      <div className={a.weekGrid}>
        {days.map((d) => {
          const l = fmtDayLabel(d);
          const list = (appts ?? []).filter((x) => parisYmd(x.starts_at) === d);
          return (
            <div key={d} className={`${a.weekCol} ${d === today ? a.weekColToday : ""}`}>
              <p className={a.weekHead}>
                {l.weekday} {l.day}
              </p>
              {list.map((x) => {
                const dog = x.dogs as unknown as { id: string; name: string; clients: { first_name: string } };
                const cls = x.status === "to_confirm" ? a.eventWarm : ["cancelled", "postponed"].includes(x.status) ? a.eventMuted : "";
                return (
                  <Link key={x.id} href={`/admin/dossiers/${dog.id}?onglet=rendez-vous`} className={`${a.event} ${cls}`}>
                    <strong>{fmtHour(x.starts_at)}</strong> {dog.name}
                    <br />
                    <span style={{ color: "var(--nl-muted)" }}>
                      {dog.clients.first_name} · {labelOf(APPOINTMENT_TYPES, x.type)}
                    </span>
                    {x.place_label && (
                      <>
                        <br />
                        <span style={{ color: "var(--nl-muted)" }}>{x.place_label}</span>
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
      <Card tone="cream" style={{ marginTop: 14 }}>
        <p style={{ fontSize: 13.5, color: "var(--nl-body)" }}>
          <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "#d6a64f", marginRight: 6 }} />À confirmer par le client
          <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--nl-sage)", margin: "0 6px 0 16px" }} />
          Confirmé ou réalisé
        </p>
      </Card>
    </>
  );
}
