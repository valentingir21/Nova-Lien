import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, fmtHour, fmtLong, parisHm, parisToUtc, parisYmd, startOfWeek } from "@/lib/domain/dates";
import { agendaWarnings } from "@/lib/domain/agenda";
import { APPOINTMENT_TYPES, labelOf } from "@/lib/schemas/options";
import { ButtonLink, Card, Collapsible, Notice, PageHeader } from "@/components/private/ui";
import { AppointmentForm, type DogOpt } from "@/components/private/admin/AppointmentForm";
import { AdminAgenda, type AgendaItem } from "@/components/private/admin/AdminAgenda";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Agenda" };

type View = "jour" | "semaine" | "mois";

export default async function AdminCalendar({ searchParams }: { searchParams: Promise<{ date?: string; semaine?: string; vue?: string; nouveau?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const view: View = sp.vue === "jour" || sp.vue === "mois" ? sp.vue : "semaine";
  const today = parisYmd();
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? sp.semaine ?? "") ? (sp.date ?? sp.semaine)! : today;
  let days: string[];
  let prev: string;
  let next: string;
  if (view === "jour") {
    days = [anchor];
    prev = addDays(anchor, -1);
    next = addDays(anchor, 1);
  } else if (view === "mois") {
    const first = `${anchor.slice(0, 7)}-01`;
    const start = startOfWeek(first);
    days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
    const [y, m] = first.split("-").map(Number);
    prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
    next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  } else {
    const monday = startOfWeek(anchor);
    days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    prev = addDays(monday, -7);
    next = addDays(monday, 7);
  }
  const supabase = await createClient();
  const [{ data: appts }, { data: dogs }, { data: places }] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, starts_at, duration_min, type, status, place_label, place_address, gps_url, dogs(id, name, clients(first_name))")
      .gte("starts_at", parisToUtc(days[0]).toISOString())
      .lt("starts_at", parisToUtc(addDays(days[days.length - 1], 1)).toISOString())
      .order("starts_at"),
    supabase.from("dogs").select("id, name, clients(first_name, last_name), packages(id, title, purchase_date)").is("archived_at", null).order("name"),
    supabase.from("places").select("id, name, kind").is("archived_at", null).order("name"),
  ]);
  const dogOpts: DogOpt[] = (dogs ?? []).map((d) => {
    const c = d.clients as unknown as { first_name: string; last_name: string };
    const pk = ((d.packages as unknown as { id: string; title: string; purchase_date: string }[]) ?? []).sort((x, y) => y.purchase_date.localeCompare(x.purchase_date));
    return { id: d.id, label: `${d.name} · ${c.first_name} ${c.last_name}`.trim(), packages: pk.map((p) => ({ id: p.id, title: p.title })) };
  });
  const items: AgendaItem[] = (appts ?? []).map((x) => {
    const dog = x.dogs as unknown as { id: string; name: string; clients: { first_name: string } };
    const where = x.place_address || x.place_label;
    return {
      id: x.id,
      dogId: dog.id,
      day: parisYmd(x.starts_at),
      hm: parisHm(x.starts_at),
      duration: x.duration_min,
      status: x.status,
      type: x.type,
      title: `${dog.name} et ${dog.clients.first_name}`,
      sub: labelOf(APPOINTMENT_TYPES, x.type),
      place: x.place_label,
      mapsUrl: x.gps_url || (where ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}` : null),
    };
  });
  const warnings = agendaWarnings((appts ?? []).map((x) => ({ id: x.id, starts_at: x.starts_at, duration_min: x.duration_min, status: x.status, place: x.place_address || x.place_label })));
  const byId = new Map((appts ?? []).map((x) => [x.id, x]));
  const label =
    view === "jour"
      ? fmtLong(anchor + "T12:00:00Z")
      : view === "mois"
        ? new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(anchor.slice(0, 7) + "-15T12:00:00Z"))
        : `Semaine du ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(days[0] + "T12:00:00Z"))}`;
  const q = (date: string, v: View = view) => `?vue=${v}&date=${date}`;

  return (
    <>
      <PageHeader
        eyebrow="Planning"
        title="Agenda"
        lead={label}
        actions={
          <>
            <ButtonLink href={q(prev)} variant="secondary" size="sm" aria-label="Période précédente">
              <ChevronLeft size={16} />
            </ButtonLink>
            <ButtonLink href={q(today)} variant="secondary" size="sm">
              Aujourd&apos;hui
            </ButtonLink>
            <ButtonLink href={q(next)} variant="secondary" size="sm" aria-label="Période suivante">
              <ChevronRight size={16} />
            </ButtonLink>
          </>
        }
      />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <nav className={`${a.viewSwitch} nl-desktop-only`} aria-label="Vue">
          {(["jour", "semaine", "mois"] as View[]).map((v) => (
            <Link key={v} href={q(anchor, v)} className={view === v ? a.viewOn : undefined} aria-current={view === v ? "page" : undefined}>
              {v[0].toUpperCase() + v.slice(1)}
            </Link>
          ))}
        </nav>
        <Link href="/admin/reglages#agenda" style={{ fontSize: 13.5, color: "var(--nl-sage-deep)", fontWeight: 600, alignSelf: "center" }}>
          Voir mes rendez-vous dans l&apos;agenda de mon téléphone
        </Link>
      </div>
      {warnings.length > 0 && (
        <div className={a.warnList}>
          {warnings.map((w) => {
            const x1 = byId.get(w.a)!;
            const x2 = byId.get(w.b)!;
            return (
              <Notice key={`${w.a}-${w.b}`} tone="warn" icon={AlertTriangle}>
                {w.kind === "overlap"
                  ? `Chevauchement le ${fmtLong(x1.starts_at)} : ${fmtHour(x1.starts_at)} et ${fmtHour(x2.starts_at)}.`
                  : `Le ${fmtLong(x1.starts_at)}, seulement ${w.minutes} minutes entre ${x1.place_label ?? "un lieu"} et ${x2.place_label ?? "un autre lieu"}.`}
              </Notice>
            );
          })}
        </div>
      )}
      <div style={{ marginBottom: 14 }}>
        <Collapsible title="Nouveau rendez-vous" icon={Plus} defaultOpen={!!sp.nouveau}>
          {dogOpts.length ? <AppointmentForm dogs={dogOpts} places={places ?? []} defaultDate={today} /> : <p>Créez d&apos;abord un dossier.</p>}
        </Collapsible>
      </div>
      <AdminAgenda view={view} days={days} today={today} items={items} warnings={warnings} />
      <Card tone="cream" style={{ marginTop: 14 }}>
        <p style={{ fontSize: 13.5, color: "var(--nl-body)" }}>
          <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "#d6a64f", marginRight: 6 }} />À confirmer par le client
          <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--nl-sage)", margin: "0 6px 0 16px" }} />
          Confirmé ou réalisé · Sur ordinateur, glissez un rendez-vous pour le déplacer.
        </p>
      </Card>
    </>
  );
}
