/** Génération d'événements d'agenda (.ics) et de liens Google Agenda. */

export type CalEvent = {
  uid: string;
  start: Date;
  durationMin: number;
  title: string;
  location?: string | null;
  description?: string | null;
};

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escapeIcs = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Replie les lignes à 75 octets (RFC 5545). */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch, "utf8") > 74) {
      out.push(cur);
      cur = " " + ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}

export function buildIcs(ev: CalEvent): string {
  const end = new Date(ev.start.getTime() + ev.durationMin * 60000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NOVA LIEN//Espace prive//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${ev.uid}@novalien.fr`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(ev.start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeIcs(ev.title)}`,
    ev.location ? `LOCATION:${escapeIcs(ev.location)}` : "",
    ev.description ? `DESCRIPTION:${escapeIcs(ev.description)}` : "",
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcs(ev.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(ev: CalEvent): string {
  const end = new Date(ev.start.getTime() + ev.durationMin * 60000);
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.title,
    dates: `${stamp(ev.start)}/${stamp(end)}`,
    ctz: "Europe/Paris",
  });
  if (ev.location) p.set("location", ev.location);
  if (ev.description) p.set("details", ev.description);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** Lien « nouvel événement » Outlook (outlook.live.com, comptes personnels et Microsoft 365). */
export function outlookUrl(ev: Omit<CalEvent, "uid"> & { uid?: string }): string {
  const end = new Date(ev.start.getTime() + ev.durationMin * 60000);
  const p = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: ev.title,
    startdt: ev.start.toISOString(),
    enddt: end.toISOString(),
  });
  if (ev.location) p.set("location", ev.location);
  if (ev.description) p.set("body", ev.description);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${p.toString()}`;
}

/** Flux d'abonnement (plusieurs événements) : agenda du téléphone d'Amandine. */
export function buildIcsFeed(events: CalEvent[], name: string): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NOVA LIEN//Agenda//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(name)}`,
    "X-WR-TIMEZONE:Europe/Paris",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const ev of events) {
    const end = new Date(ev.start.getTime() + ev.durationMin * 60000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}@novalien.fr`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(ev.start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escapeIcs(ev.title)}`,
      ...(ev.location ? [`LOCATION:${escapeIcs(ev.location)}`] : []),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
