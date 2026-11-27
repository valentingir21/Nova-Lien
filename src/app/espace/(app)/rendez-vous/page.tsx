import Link from "next/link";
import { Backpack, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock, Download, Info, MapPin, Navigation } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, fmtHour, fmtLong, parisYmd, startOfWeek } from "@/lib/domain/dates";
import { numberSessions } from "@/lib/domain/progress";
import { googleCalendarUrl } from "@/lib/domain/ics";
import { APPOINTMENT_STATUS, APPOINTMENT_TYPES, EQUIPMENT, labelOf, STATUS_TONE } from "@/lib/schemas/options";
import { Badge, ButtonLink, Card, Collapsible, EmptyState, PageHeader } from "@/components/private/ui";
import { ConfirmButton } from "@/components/private/espace/ConfirmButton";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Rendez-vous" };

const monthFmt = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function RendezVousPage({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const [{ mois }, { duo, readOnly }] = await Promise.all([searchParams, getEspaceContext()]);
  const supabase = await createClient();
  const [{ data: appts }, { data: packages }, { data: settings }] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, package_id, starts_at, duration_min, type, status, place_label, place_address, gps_url, equipment, pre_instructions")
      .eq("dog_id", duo.id)
      .order("starts_at"),
    supabase.from("packages").select("id, sessions_count").eq("dog_id", duo.id),
    supabase.from("settings").select("cancellation_policy").eq("id", 1).maybeSingle(),
  ]);
  const list = appts ?? [];
  const nowIso = new Date().toISOString();
  const upcoming = list.filter((a) => a.starts_at >= nowIso && ["to_confirm", "confirmed"].includes(a.status));
  const past = list.filter((a) => !upcoming.includes(a)).reverse();
  const next = upcoming[0];
  const numbers = new Map<string, string>();
  for (const p of packages ?? []) for (const [id, n] of numberSessions(list, p.id)) numbers.set(id, `${n}/${p.sessions_count}`);

  // Calendrier du mois
  const today = parisYmd();
  const monthStart = /^\d{4}-\d{2}$/.test(mois ?? "") ? `${mois}-01` : `${today.slice(0, 7)}-01`;
  const [y, m] = monthStart.split("-").map(Number);
  const prevMonth = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const nextMonth = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  const gridStart = startOfWeek(monthStart);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const byDay = new Map<string, typeof list>();
  for (const a of list) {
    const d = parisYmd(a.starts_at);
    byDay.set(d, [...(byDay.get(d) ?? []), a]);
  }
  const weekdays = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

  return (
    <>
      <PageHeader eyebrow="Organisation" title="Rendez-vous" lead={`Les séances de ${duo.name}, passées et à venir.`} />

      {next ? (
        <Card tone="cream" pad="lg">
          <div className={s.apptHero}>
            <div className={s.dateTile}>
              <small>{new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "Europe/Paris" }).format(new Date(next.starts_at))}</small>
              <strong>{new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Europe/Paris" }).format(new Date(next.starts_at))}</strong>
              <span>{fmtHour(next.starts_at)}</span>
            </div>
            <div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <Badge tone={STATUS_TONE[next.status]} dot>
                  {labelOf(APPOINTMENT_STATUS, next.status)}
                </Badge>
                {numbers.get(next.id) && <Badge tone="neutral">Séance {numbers.get(next.id)}</Badge>}
              </div>
              <h2 style={{ fontSize: 22, marginTop: 10, textTransform: "none" }}>
                {labelOf(APPOINTMENT_TYPES, next.type)}, {fmtLong(next.starts_at)}
              </h2>
              <div className={s.apptLines}>
                <p className={s.apptLine}>
                  <Clock size={18} strokeWidth={1.5} /> {fmtHour(next.starts_at)}, environ {next.duration_min} minutes
                </p>
                {(next.place_label || next.place_address) && (
                  <p className={s.apptLine}>
                    <MapPin size={18} strokeWidth={1.5} />
                    <span>
                      {next.place_label}
                      {next.place_address ? <><br />{next.place_address}</> : null}
                    </span>
                  </p>
                )}
                {next.equipment.length > 0 && (
                  <p className={s.apptLine}>
                    <Backpack size={18} strokeWidth={1.5} /> À apporter : {next.equipment.map((e) => labelOf(EQUIPMENT, e).toLowerCase()).join(", ")}
                  </p>
                )}
                {next.pre_instructions && (
                  <p className={s.apptLine}>
                    <Info size={18} strokeWidth={1.5} /> {next.pre_instructions}
                  </p>
                )}
              </div>
              <div className={s.apptActions}>
                {next.status === "to_confirm" && <ConfirmButton appointmentId={next.id} readOnly={readOnly} />}
                {next.gps_url && (
                  <ButtonLink href={next.gps_url} variant="secondary" target="_blank" rel="noopener noreferrer">
                    <Navigation size={16} strokeWidth={1.6} /> Itinéraire
                  </ButtonLink>
                )}
                <ButtonLink href={`/api/espace/ics/${next.id}`} variant="secondary" download="">
                  <Download size={16} strokeWidth={1.6} /> Ajouter à mon agenda
                </ButtonLink>
                <ButtonLink
                  href={googleCalendarUrl({
                    uid: next.id,
                    start: new Date(next.starts_at),
                    durationMin: next.duration_min,
                    title: `NOVA LIEN : séance avec ${duo.name}`,
                    location: [next.place_label, next.place_address].filter(Boolean).join(", "),
                  })}
                  variant="ghost"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <CalendarPlus size={16} strokeWidth={1.6} /> Google Agenda
                </ButtonLink>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <EmptyState icon={CalendarDays} title="Aucun rendez-vous à venir" text="Amandine vous proposera votre prochaine séance ici. Vous serez prévenu(e) par e-mail." />
      )}

      {settings?.cancellation_policy && (
        <div style={{ marginTop: 12 }}>
          <Collapsible title="Conditions d'annulation" icon={Info}>
            <p className="nl-prose" style={{ fontSize: 14.5 }}>
              {settings.cancellation_policy}
            </p>
          </Collapsible>
        </div>
      )}

      <div className="nl-two" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.1fr)", gap: 12, marginTop: 24 }}>
        <Card>
          <div className={s.calNav}>
            <Link href={`?mois=${prevMonth}`} aria-label="Mois précédent" scroll={false} style={{ display: "inline-flex", padding: 8 }}>
              <ChevronLeft size={20} strokeWidth={1.6} />
            </Link>
            <p>{monthFmt.format(new Date(Date.UTC(y, m - 1, 1)))}</p>
            <Link href={`?mois=${nextMonth}`} aria-label="Mois suivant" scroll={false} style={{ display: "inline-flex", padding: 8 }}>
              <ChevronRight size={20} strokeWidth={1.6} />
            </Link>
          </div>
          <div className={s.cal} role="grid" aria-label="Calendrier">
            {weekdays.map((w) => (
              <div key={w} className={s.calHead}>
                {w}
              </div>
            ))}
            {days.map((d) => {
              const items = byDay.get(d) ?? [];
              const inMonth = d.slice(0, 7) === monthStart.slice(0, 7);
              const active = items.filter((a) => !["cancelled", "postponed"].includes(a.status));
              return (
                <div
                  key={d}
                  className={`${s.calDay} ${inMonth ? "" : s.calOut} ${d === today ? s.calToday : ""} ${active.length ? s.calHas : ""}`}
                  title={active.map((a) => `${fmtHour(a.starts_at)} ${labelOf(APPOINTMENT_TYPES, a.type)}`).join(", ") || undefined}
                >
                  {Number(d.slice(8))}
                  {active.length > 0 && <span className={`${s.calDot} ${active.some((a) => a.status === "to_confirm") ? s.calDotWarm : ""}`} />}
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 17, marginBottom: 6 }}>Toutes les séances</p>
          {list.length === 0 && <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>Aucune séance pour l&apos;instant.</p>}
          {[...upcoming, ...past].map((a) => (
            <div key={a.id} className={s.apptRow}>
              <div className={s.apptRowDate}>
                <strong>{new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Europe/Paris" }).format(new Date(a.starts_at))}</strong>
                <span>{new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "Europe/Paris" }).format(new Date(a.starts_at))}</span>
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 600, fontSize: 15 }}>
                  {labelOf(APPOINTMENT_TYPES, a.type)}
                  {numbers.get(a.id) ? ` · ${numbers.get(a.id)}` : ""}
                </p>
                <p style={{ fontSize: 13, color: "var(--nl-muted)" }}>
                  {fmtHour(a.starts_at)}
                  {a.place_label ? `, ${a.place_label}` : ""}
                </p>
              </div>
              <Badge tone={STATUS_TONE[a.status]}>{labelOf(APPOINTMENT_STATUS, a.status)}</Badge>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
