import Link from "next/link";
import { AlertTriangle, Inbox, BellRing, CalendarClock, Dog, HeartHandshake, HelpCircle, MailQuestion, MessageSquareHeart, NotebookPen, Plus, TrendingUp, Video } from "lucide-react";
import { reportsToWrite } from "@/lib/admin/counters";
import { packageProgress } from "@/lib/domain/progress";
import { GlobalSearch } from "@/components/private/admin/GlobalSearch";
import { CancelFromRequest, MarkDone, RequestDone } from "@/components/private/admin/DashboardTools";
import { exerciseInbox, type InboxDog, type InboxItem } from "@/lib/admin/exerciseInbox";
import { createClient } from "@/lib/supabase/server";
import { signedUrls } from "@/lib/storage";
import { addDays, fmtHour, fmtLong, fmtShort, parisToUtc, parisYmd } from "@/lib/domain/dates";
import { APPOINTMENT_STATUS, APPOINTMENT_TYPES, labelOf, STATUS_TONE } from "@/lib/schemas/options";
import { Badge, ButtonLink, Card, Notice, PageHeader } from "@/components/private/ui";
import { openReportForAppointment } from "./actions";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Tableau de bord" };

type DogJoin = { id: string; name: string; photo_path: string | null; clients: { first_name: string; last_name: string } };

export default async function AdminHome() {
  const supabase = await createClient();
  const today = parisYmd();
  const dayStart = parisToUtc(today).toISOString();
  const weekEnd = parisToUtc(addDays(today, 8)).toISOString();

  const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString();
  const [{ data: requests }, { count: newContacts }, { data: stale }, { data: lateInvites }, { data: activePkgs }, { data: bilans }] = await Promise.all([
    supabase.from("client_requests").select("id, kind, body, availability, created_at, appointment_id, dog_id, dogs(id, name), clients(first_name, last_name), appointments(starts_at)").eq("status", "new").order("created_at"),
    supabase.from("contact_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("appointments").select("id, starts_at, type, dogs(id, name, clients(first_name))").in("status", ["confirmed", "to_confirm"]).lt("starts_at", parisToUtc(today).toISOString()).gte("starts_at", parisToUtc(addDays(today, -60)).toISOString()).order("starts_at"),
    supabase.from("clients").select("id, first_name, last_name, invited_at, dogs(id, name)").is("activated_at", null).not("invited_at", "is", null).lt("invited_at", threeDaysAgo).is("archived_at", null),
    supabase.from("packages").select("id, title, sessions_count, dog_id, dogs(id, name, archived_at, clients(first_name))"),
    supabase.from("appointments").select("id, starts_at, dogs(id, name, breed, age_text, clients(first_name, housing, household), duo_problems(id))").eq("type", "bilan").eq("status", "done").gte("starts_at", parisToUtc(addDays(today, -90)).toISOString()),
  ]);
  const pkgIds = (activePkgs ?? []).map((p) => p.id);
  const { data: pkgAppts } = pkgIds.length ? await supabase.from("appointments").select("id, package_id, starts_at, status").in("package_id", pkgIds) : { data: [] };
  const ending = (activePkgs ?? []).filter((p) => {
    const d = p.dogs as unknown as { archived_at: string | null } | null;
    return d && !d.archived_at && packageProgress(p, pkgAppts ?? []).remaining === 1;
  });
  const emptyBilans = (bilans ?? []).filter((b) => {
    const d = b.dogs as unknown as { breed: string | null; age_text: string | null; clients: { housing: string | null; household: string | null }; duo_problems: { id: string }[] } | null;
    return d && !d.breed && !d.age_text && !d.clients?.household && !(d.duo_problems ?? []).length;
  });
  const REQ: Record<string, string> = { correction: "Signale une correction", cancellation: "Ne pourra pas venir", renewal: "« Et après ? »", checkin: "A réévalué sa charge mentale", contact_update: "A mis à jour ses coordonnées" };

  const [week, rtw, feedback, pendingInvites, skipped, inbox] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, starts_at, type, status, place_label, dogs(id, name, photo_path, clients(first_name, last_name))")
      .gte("starts_at", dayStart)
      .lt("starts_at", weekEnd)
      .not("status", "in", "(cancelled,postponed)")
      .order("starts_at"),
    reportsToWrite(supabase),
    supabase
      .from("client_feedback")
      .select("id, rating, submitted_at, report_id, dogs(id, name, photo_path, clients(first_name, last_name))")
      .not("submitted_at", "is", null)
      .is("read_by_admin_at", null)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("clients")
      .select("id, first_name, last_name, invited_at, email, dogs(id, name)")
      .is("activated_at", null)
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("notification_log")
      .select("id", { count: "exact", head: true })
      .eq("status", "skipped")
      .gte("created_at", parisToUtc(addDays(today, -7)).toISOString()),
    exerciseInbox(supabase),
  ]);

  const weekList = week.data ?? [];
  const todayList = weekList.filter((x) => parisYmd(x.starts_at) === today);
  const toWrite = rtw.toWrite;
  const drafts = { data: rtw.drafts };
  const toConfirm = weekList.filter((x) => x.status === "to_confirm");
  const allDogs = [...weekList, ...toWrite, ...(drafts.data ?? []), ...(feedback.data ?? [])].map((x) => (x.dogs as unknown as DogJoin | null)?.photo_path);
  const inboxDogs = [...inbox.blocked, ...inbox.levelRequests, ...inbox.videos].map((i) => i.dog.photo_path).concat(inbox.inactive.map((d) => d.photo_path));
  const photos = await signedUrls(supabase, "dog-photos", [...allDogs, ...inboxDogs]);

  const Avatar = ({ dog }: { dog: DogJoin | null }) => (
    <span className={a.avatar}>
      {dog?.photo_path && photos.get(dog.photo_path) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photos.get(dog.photo_path)!} alt="" />
      ) : (
        <Dog size={20} strokeWidth={1.4} />
      )}
    </span>
  );
  const who = (dog: DogJoin | null) => (dog ? `${dog.name} · ${dog.clients.first_name} ${dog.clients.last_name}`.trim() : "");
  const hello = new Date().getHours() < 12 ? "Bonjour" : new Date().getHours() < 18 ? "Bon après-midi" : "Bonsoir";

  return (
    <>
      <PageHeader
        eyebrow={fmtLong(new Date())}
        title={`${hello} Amandine`}
        lead={todayList.length ? `${todayList.length} séance${todayList.length > 1 ? "s" : ""} aujourd'hui.` : "Pas de séance aujourd'hui."}
        actions={
          <>
            <ButtonLink href="/admin/dossiers/nouveau" variant="secondary">
              <Plus size={16} strokeWidth={1.8} /> Nouveau dossier
            </ButtonLink>
            <ButtonLink href="/admin/rendez-vous?nouveau=1">
              <CalendarClock size={16} strokeWidth={1.8} /> Nouveau rendez-vous
            </ButtonLink>
          </>
        }
      />

      {(skipped.count ?? 0) > 0 && (
        <div style={{ marginBottom: 14 }}>
          <Notice tone="warn" icon={AlertTriangle}>
            <strong>{skipped.count} e-mail{(skipped.count ?? 0) > 1 ? "s" : ""} non envoyé{(skipped.count ?? 0) > 1 ? "s" : ""} cette semaine</strong> : la clé Resend
            n&apos;est pas encore configurée. Les e-mails sont journalisés dans <Link href="/admin/reglages#notifications">Réglages</Link>.
          </Notice>
        </div>
      )}

      <div className={a.kpis}>
        {[
          { v: todayList.length, l: "Séances aujourd'hui", i: CalendarClock, tone: "white" as const },
          { v: rtw.count, l: "Comptes rendus à rédiger", i: NotebookPen, tone: "cream" as const },
          { v: feedback.data?.length ?? 0, l: "Retours non lus", i: MessageSquareHeart, tone: "white" as const },
          { v: toConfirm.length, l: "À confirmer par le client", i: BellRing, tone: "cream" as const },
        ].map((k) => (
          <Card key={k.l} tone={k.tone} className={a.kpi}>
            <k.i size={22} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
            <span className={a.kpiValue}>{k.v}</span>
            <span className={a.kpiLabel}>{k.l}</span>
          </Card>
        ))}
      </div>

      <GlobalSearch inline />

      {todayList.length > 0 && (
        <Card style={{ marginBottom: 12 }}>
          <div className={a.listTitle}>
            <h2>La journée</h2>
          </div>
          <div className={a.dayline}>
            {todayList.map((x) => {
              const dog = x.dogs as unknown as DogJoin | null;
              return (
                <div key={x.id} className={a.daylineItem}>
                  <span className={a.daylineTime}>{fmtHour(x.starts_at)}</span>
                  <span style={{ minWidth: 0 }}>
                    <strong>{who(dog)}</strong>
                    <span style={{ display: "block", fontSize: 13.5, color: "var(--nl-muted)" }}>
                      {labelOf(APPOINTMENT_TYPES, x.type)}
                      {x.place_label ? ` · ${x.place_label}` : ""}
                    </span>
                  </span>
                  <ButtonLink href={`/admin/rendez-vous/${x.id}/preparer`} size="sm">
                    Préparer ma séance
                  </ButtonLink>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {((requests ?? []).length > 0 || (newContacts ?? 0) > 0) && (
        <Card id="a-traiter" style={{ marginBottom: 12 }}>
          <div className={a.listTitle}>
            <h2>À traiter</h2>
            {(requests ?? []).length > 0 && <Badge tone="sage">{(requests ?? []).length}</Badge>}
          </div>
          {(newContacts ?? 0) > 0 && (
            <Link href="/admin/demandes" className={a.row}>
              <span className={a.avatar}>
                <Inbox size={20} strokeWidth={1.4} />
              </span>
              <span className={a.rowMain}>
                <span className={a.rowTitle} style={{ display: "block" }}>
                  {newContacts} nouvelle{(newContacts ?? 0) > 1 ? "s" : ""} demande{(newContacts ?? 0) > 1 ? "s" : ""} de contact
                </span>
                <span className={a.rowSub} style={{ display: "block" }}>
                  Depuis le formulaire du site
                </span>
              </span>
            </Link>
          )}
          {(requests ?? []).map((r) => {
            const dog = r.dogs as unknown as { id: string; name: string } | null;
            const cl = r.clients as unknown as { first_name: string; last_name: string } | null;
            const ap = r.appointments as unknown as { starts_at: string } | null;
            return (
              <div key={r.id} className={a.row} style={{ flexWrap: "wrap" }}>
                <span className={a.rowMain} style={{ flex: "1 1 220px" }}>
                  <span className={a.rowTitle} style={{ display: "block" }}>
                    {dog ? <Link href={`/admin/dossiers/${dog.id}`}>{dog.name}</Link> : null} {cl ? `· ${cl.first_name}` : ""} : {REQ[r.kind] ?? r.kind}
                    {ap ? ` (${fmtLong(ap.starts_at)} à ${fmtHour(ap.starts_at)})` : ""}
                  </span>
                  <span className={a.rowSub} style={{ display: "block" }}>
                    {fmtShort(r.created_at)}
                    {r.body ? ` · « ${r.body.slice(0, 120)}${r.body.length > 120 ? "…" : ""} »` : ""}
                    {r.availability ? ` · Disponibilités : ${r.availability}` : ""}
                  </span>
                </span>
                <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {r.kind === "cancellation" && dog && (
                    <>
                      <ButtonLink href={`/admin/rendez-vous?vue=semaine&date=${ap ? parisYmd(ap.starts_at) : today}`} variant="secondary" size="sm">
                        Reporter
                      </ButtonLink>
                      <CancelFromRequest id={r.id} />
                    </>
                  )}
                  <RequestDone id={r.id} />
                </span>
              </div>
            );
          })}
        </Card>
      )}

      {(stale ?? []).length + (lateInvites ?? []).length + ending.length + emptyBilans.length > 0 && (
        <Card tone="cream" style={{ marginBottom: 12 }}>
          <div className={a.listTitle}>
            <h2>Petites relances</h2>
          </div>
          {(stale ?? []).map((x) => {
            const dog = x.dogs as unknown as { id: string; name: string; clients: { first_name: string } };
            return (
              <div key={x.id} className={a.row} style={{ flexWrap: "wrap" }}>
                <span className={a.rowMain} style={{ flex: "1 1 220px" }}>
                  <span className={a.rowTitle} style={{ display: "block" }}>
                    {dog.name} · {labelOf(APPOINTMENT_TYPES, x.type)} du {fmtShort(x.starts_at)}
                  </span>
                  <span className={a.rowSub} style={{ display: "block" }}>
                    Rendez-vous passé, pas encore marqué comme réalisé.
                  </span>
                </span>
                <MarkDone id={x.id} />
              </div>
            );
          })}
          {(lateInvites ?? []).map((c) => {
            const dog = (c.dogs as unknown as { id: string; name: string }[])[0];
            return (
              <Link key={c.id} href={dog ? `/admin/dossiers/${dog.id}` : "/admin/dossiers"} className={a.row}>
                <span className={a.rowMain}>
                  <span className={a.rowTitle} style={{ display: "block" }}>
                    {c.first_name} {c.last_name}
                    {dog ? ` · ${dog.name}` : ""}
                  </span>
                  <span className={a.rowSub} style={{ display: "block" }}>
                    Invitation envoyée le {fmtShort(c.invited_at!)}, pas encore activée. Renvoyer l&apos;invitation ?
                  </span>
                </span>
              </Link>
            );
          })}
          {ending.map((p) => {
            const dog = p.dogs as unknown as { id: string; name: string; clients: { first_name: string } };
            return (
              <Link key={p.id} href={`/admin/dossiers/${dog.id}?onglet=forfaits`} className={a.row}>
                <span className={a.rowMain}>
                  <span className={a.rowTitle} style={{ display: "block" }}>
                    {dog.name} · {dog.clients.first_name}
                  </span>
                  <span className={a.rowSub} style={{ display: "block" }}>
                    Plus qu&apos;une séance dans « {p.title} ». Proposer un renouvellement ?
                  </span>
                </span>
              </Link>
            );
          })}
          {emptyBilans.map((b) => {
            const dog = b.dogs as unknown as { id: string; name: string };
            return (
              <Link key={b.id} href={`/admin/dossiers/${dog.id}?onglet=fiche`} className={a.row}>
                <span className={a.rowMain}>
                  <span className={a.rowTitle} style={{ display: "block" }}>
                    {dog.name} : bilan du {fmtShort(b.starts_at)}
                  </span>
                  <span className={a.rowSub} style={{ display: "block" }}>
                    La fiche du duo est encore presque vide. La compléter ?
                  </span>
                </span>
              </Link>
            );
          })}
        </Card>
      )}

      <h2 style={{ fontSize: 18, margin: "4px 0 10px" }}>Entre les séances</h2>
      <div className={a.cols} style={{ marginBottom: 12 }}>
        <div style={{ display: "grid", gap: 12 }}>
          <InboxCard title="Blocages signalés" icon={HelpCircle} items={inbox.blocked} empty="Aucun blocage en attente." tab="exercices#echanges" photos={photos} />
          <InboxCard title="Demandes de passage de niveau" icon={TrendingUp} items={inbox.levelRequests} empty="Aucune demande en attente." tab="exercices#echanges" photos={photos} />
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          <InboxCard title="Nouvelles vidéos clients" icon={Video} items={inbox.videos.slice(0, 6)} empty="Pas de nouvelle vidéo cette semaine." tab="exercices" photos={photos} />
          <InactiveCard dogs={inbox.inactive} photos={photos} />
        </div>
      </div>

      <div className={a.cols}>
        <div style={{ display: "grid", gap: 12 }}>
          <Card>
            <div className={a.listTitle}>
              <h2>Cette semaine</h2>
              <Link href="/admin/rendez-vous" style={{ fontSize: 14, color: "var(--nl-sage-deep)", fontWeight: 600 }}>
                Calendrier
              </Link>
            </div>
            {weekList.length === 0 && <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>Aucune séance prévue dans les 7 prochains jours.</p>}
            {weekList.map((x) => {
              const dog = x.dogs as unknown as DogJoin | null;
              return (
                <Link key={x.id} href={`/admin/dossiers/${dog?.id}?onglet=rendez-vous`} className={a.row}>
                  <span className={a.time}>
                    {parisYmd(x.starts_at) === today ? fmtHour(x.starts_at) : fmtShort(x.starts_at)}
                  </span>
                  <Avatar dog={dog} />
                  <span className={a.rowMain}>
                    <span className={a.rowTitle} style={{ display: "block" }}>{who(dog)}</span>
                    <span className={a.rowSub} style={{ display: "block" }}>
                      {labelOf(APPOINTMENT_TYPES, x.type)}
                      {parisYmd(x.starts_at) !== today ? ` · ${fmtHour(x.starts_at)}` : ""}
                      {x.place_label ? ` · ${x.place_label}` : ""}
                    </span>
                  </span>
                  <Badge tone={STATUS_TONE[x.status]}>{labelOf(APPOINTMENT_STATUS, x.status)}</Badge>
                </Link>
              );
            })}
          </Card>

          <Card>
            <div className={a.listTitle}>
              <h2>À rédiger</h2>
            </div>
            {toWrite.length === 0 && (drafts.data ?? []).length === 0 && <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>Tout est à jour, bravo.</p>}
            {toWrite.map((x) => {
              const dog = x.dogs as unknown as DogJoin | null;
              return (
                <form key={x.id} action={openReportForAppointment.bind(null, x.id)} className={a.row}>
                  <Avatar dog={dog} />
                  <span className={a.rowMain}>
                    <span className={a.rowTitle} style={{ display: "block" }}>{who(dog)}</span>
                    <span className={a.rowSub} style={{ display: "block" }}>
                      {labelOf(APPOINTMENT_TYPES, x.type)} du {fmtShort(x.starts_at)}, pas encore de compte rendu
                    </span>
                  </span>
                  <button type="submit" className="nl-btn-inline">
                    Rédiger
                  </button>
                </form>
              );
            })}
            {(drafts.data ?? []).map((r) => {
              const dog = r.dogs as unknown as DogJoin | null;
              return (
                <Link key={r.id} href={`/admin/comptes-rendus/${r.id}`} className={a.row}>
                  <Avatar dog={dog} />
                  <span className={a.rowMain}>
                    <span className={a.rowTitle} style={{ display: "block" }}>{who(dog)}</span>
                    <span className={a.rowSub} style={{ display: "block" }}>
                      Brouillon{r.session_number ? ` séance ${r.session_number}/${r.session_total ?? "?"}` : ""} du {fmtShort(r.session_date)}
                    </span>
                  </span>
                  <Badge tone="warm">Brouillon</Badge>
                </Link>
              );
            })}
          </Card>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          <Card tone="cream">
            <div className={a.listTitle}>
              <h2>Retours clients non lus</h2>
            </div>
            {(feedback.data ?? []).length === 0 && <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>Aucun nouveau retour.</p>}
            {(feedback.data ?? []).map((f) => {
              const dog = f.dogs as unknown as DogJoin | null;
              return (
                <Link key={f.id} href={`/admin/comptes-rendus/${f.report_id}#retour`} className={a.row}>
                  <Avatar dog={dog} />
                  <span className={a.rowMain}>
                    <span className={a.rowTitle} style={{ display: "block" }}>{who(dog)}</span>
                    <span className={a.rowSub} style={{ display: "block" }}>
                      Envoyé le {fmtShort(f.submitted_at!)}
                      {f.rating ? ` · ressenti ${f.rating}/10` : ""}
                    </span>
                  </span>
                </Link>
              );
            })}
          </Card>

          <Card>
            <div className={a.listTitle}>
              <h2>Invitations</h2>
            </div>
            {(pendingInvites.data ?? []).length === 0 && <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>Tous les clients ont activé leur espace.</p>}
            {(pendingInvites.data ?? []).map((c) => {
              const dog = (c.dogs as unknown as { id: string; name: string }[])[0];
              return (
                <Link key={c.id} href={dog ? `/admin/dossiers/${dog.id}` : "/admin/dossiers"} className={a.row}>
                  <span className={a.avatar}>
                    <MailQuestion size={20} strokeWidth={1.4} />
                  </span>
                  <span className={a.rowMain}>
                    <span className={a.rowTitle} style={{ display: "block" }}>
                      {c.first_name} {c.last_name}
                      {dog ? ` · ${dog.name}` : ""}
                    </span>
                    <span className={a.rowSub} style={{ display: "block" }}>
                      {c.invited_at ? `Invitation envoyée le ${fmtShort(c.invited_at)}` : c.email ? "Pas encore invité" : "E-mail manquant"}
                    </span>
                  </span>
                  <Badge tone={c.invited_at ? "warm" : "neutral"}>{c.invited_at ? "Envoyée" : "À inviter"}</Badge>
                </Link>
              );
            })}
          </Card>
        </div>
      </div>
    </>
  );
}

function DogAvatar({ dog, photos }: { dog: InboxDog; photos: Map<string, string> }) {
  const url = dog.photo_path ? photos.get(dog.photo_path) : null;
  return (
    <span className={a.avatar}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" /> : <Dog size={20} strokeWidth={1.4} />}
    </span>
  );
}

function InboxCard({ title, icon: Icon, items, empty, tab, photos }: { title: string; icon: typeof Dog; items: InboxItem[]; empty: string; tab: string; photos: Map<string, string> }) {
  return (
    <Card>
      <div className={a.listTitle}>
        <h2 style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Icon size={18} strokeWidth={1.6} style={{ color: "var(--nl-sage-deep)" }} /> {title}
        </h2>
        {items.length > 0 && <Badge tone="sage">{items.length}</Badge>}
      </div>
      {items.length === 0 && <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>{empty}</p>}
      {items.map((it) => (
        <Link key={it.id} href={`/admin/dossiers/${it.dog.id}?onglet=${tab}`} className={a.row}>
          <DogAvatar dog={it.dog} photos={photos} />
          <span className={a.rowMain}>
            <span className={a.rowTitle} style={{ display: "block" }}>
              {it.dog.name} · {it.exercise}
            </span>
            <span className={a.rowSub} style={{ display: "block" }}>
              {fmtShort(it.at)}
              {it.text ? ` · « ${it.text.slice(0, 70)}${it.text.length > 70 ? "…" : ""} »` : ""}
            </span>
          </span>
        </Link>
      ))}
    </Card>
  );
}

function InactiveCard({ dogs, photos }: { dogs: InboxDog[]; photos: Map<string, string> }) {
  return (
    <Card tone="cream">
      <div className={a.listTitle}>
        <h2 style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <HeartHandshake size={18} strokeWidth={1.6} style={{ color: "var(--nl-sage-deep)" }} /> Sans entraînement depuis 7 jours
        </h2>
      </div>
      {dogs.length === 0 ? (
        <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>Tous les duos actifs se sont entraînés cette semaine.</p>
      ) : (
        <p style={{ color: "var(--nl-body)", fontSize: 14, marginBottom: 6 }}>Hors pauses déclarées. Peut-être un petit message ?</p>
      )}
      {dogs.map((d) => (
        <Link key={d.id} href={`/admin/dossiers/${d.id}?onglet=exercices`} className={a.row}>
          <DogAvatar dog={d} photos={photos} />
          <span className={a.rowMain}>
            <span className={a.rowTitle} style={{ display: "block" }}>
              {d.name} · {d.client}
            </span>
          </span>
        </Link>
      ))}
    </Card>
  );
}
