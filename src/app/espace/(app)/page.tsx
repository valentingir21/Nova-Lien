import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Dog,
  FolderHeart,
  Footprints,
  NotebookPen,
  PawPrint,
  Repeat,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { dogPhotoUrl, loadHome } from "@/lib/espace/data";
import { loadExercises } from "@/lib/espace/exercises";
import { addDays, fmtHour, fmtLong, fmtShort } from "@/lib/domain/dates";
import { encouragementFor, summarySentence, summaryWeekStart, weekSummary } from "@/lib/domain/exercises";
import { ButtonLink, Card, EmptyState, Gauge, IconBubble, Notice } from "@/components/private/ui";
import { ConfirmButton } from "@/components/private/espace/ConfirmButton";
import { TodayChecklist } from "@/components/private/exercises/Checklist";
import { WeekCard } from "@/components/private/exercises/WeekCard";
import s from "@/components/private/espace/espace.module.css";

export const metadata = { title: "Accueil" };

export default async function EspaceHome({ searchParams }: { searchParams: Promise<{ bienvenue?: string }> }) {
  const [{ bienvenue }, ctx] = await Promise.all([searchParams, getEspaceContext()]);
  const { duo, client, readOnly } = ctx;
  const [photo, home, ex] = await Promise.all([dogPhotoUrl(duo.photo_path), loadHome(duo.id), loadExercises(duo.id, { light: true })]);
  const win = home.milestones[0];
  const current = ex.exercises.filter((e) => e.status === "active");
  const logsLite = ex.logs.filter((l) => l.day >= addDays(home.today, -7)).map((l) => ({ exercise_id: l.exercise_id, day: l.day, slot: l.slot, feeling: l.feeling }));
  const weekStart = summaryWeekStart(home.today);
  const summary = weekStart ? weekSummary(ex.logs, ex.milestones.filter((m) => m.kind === "level").map((m) => m.day), weekStart) : null;

  return (
    <>
      {bienvenue && (
        <div style={{ marginBottom: 18 }}>
          <Notice icon={Sparkles}>
            <strong>Bienvenue dans votre espace !</strong> Retrouvez ici, après chaque séance, votre compte rendu et vos exercices à cocher. Bonne découverte.
          </Notice>
        </div>
      )}

      {/* Héros : la photo du chien est centrale */}
      <section className={s.hero} aria-label="Bienvenue">
        <div className={`${s.heroPhoto} ${photo ? "" : s.heroPhotoEmpty}`}>
          {photo ? (
            <Image src={photo} alt={`Photo de ${duo.name}`} fill sizes="(max-width: 560px) 100vw, 168px" priority />
          ) : (
            <Dog size={56} strokeWidth={1.2} aria-hidden="true" />
          )}
        </div>
        <div>
          <p className={s.heroHello}>Bienvenue, {client.first_name} !</p>
          <h1 className={s.heroTitle}>L&apos;espace de {duo.name} 🐾</h1>
          <p className={s.heroLead}>Votre accompagnement en quelques clics.</p>
          <div className={s.heroChips}>
            {home.streak.current > 0 && (
              <span className={s.chip}>
                <PawPrint size={14} strokeWidth={1.8} /> {`${home.streak.current} jour${home.streak.current > 1 ? "s" : ""} d'affilée`}
              </span>
            )}
            {home.progress && (
              <span className={s.chip}>
                <Wallet size={14} strokeWidth={1.8} /> Forfait {home.progress.done}/{home.progress.total}
              </span>
            )}
            {current.length > 0 && (
              <span className={s.chip}>
                <Repeat size={14} strokeWidth={1.8} /> {current.length} exercice{current.length > 1 ? "s" : ""} en cours
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Deux cartes clés (maquette) */}
      <div className={s.keyGrid}>
        <Card tone="cream" className={s.keyCard} href={home.next ? "/espace/rendez-vous" : undefined}>
          <span style={{ color: "var(--nl-sage-deep)" }}>
            <CalendarDays size={22} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <p className={s.keyTitle}>Prochain rendez-vous</p>
          {home.next ? (
            <>
              <p className={s.keyValue}>{fmtShort(home.next.starts_at)}</p>
              <p className={s.keyMeta}>
                {fmtHour(home.next.starts_at)} · {home.next.status === "to_confirm" ? "À confirmer" : "Confirmé"}
                {home.nextLabel ? ` · Séance ${home.nextLabel}` : ""}
              </p>
            </>
          ) : (
            <p className={s.keyMeta}>Aucun rendez-vous prévu pour l&apos;instant.</p>
          )}
        </Card>
        <Card tone="cream" className={s.keyCard} href={home.lastReport ? `/espace/seances/${home.lastReport.id}` : "/espace/seances"}>
          <span style={{ color: "var(--nl-sage-deep)" }}>
            <BookOpen size={22} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <p className={s.keyTitle}>Dernier compte rendu</p>
          {home.lastReport ? (
            <>
              <p className={s.keyValue}>
                {home.lastReport.session_number && home.lastReport.session_total
                  ? `Séance ${home.lastReport.session_number}/${home.lastReport.session_total}`
                  : fmtShort(home.lastReport.session_date)}
              </p>
              <p className={s.keyMeta}>Disponible à consulter</p>
            </>
          ) : (
            <p className={s.keyMeta}>Il apparaîtra ici après votre première séance.</p>
          )}
        </Card>
      </div>

      {home.next?.status === "to_confirm" && (
        <Card style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
          <div>
            <p style={{ fontWeight: 650 }}>Pouvez-vous confirmer votre présence ?</p>
            <p style={{ fontSize: 14, color: "var(--nl-muted)", marginTop: 2 }}>
              {fmtLong(home.next.starts_at)} à {fmtHour(home.next.starts_at)}
              {home.next.place_label ? `, ${home.next.place_label}` : ""}
            </p>
          </div>
          <ConfirmButton appointmentId={home.next.id} readOnly={readOnly} />
        </Card>
      )}

      {/* Exercices du moment */}
      <div className={s.blockHead}>
        <h2 className={s.blockTitle}>Mes exercices du moment</h2>
        {current.length > 0 && (
          <Link href="/espace/exercices" className={s.blockLink}>
            Tout voir <ArrowRight size={15} strokeWidth={1.8} />
          </Link>
        )}
      </div>
      <div className={s.twoCols}>
        <div className={s.hwList}>
          {current.length === 0 ? (
            <EmptyState
              icon={PawPrint}
              title="Pas d'exercice en cours"
              text={`Après votre prochaine séance, vos exercices avec ${duo.name} apparaîtront ici, à cocher jour après jour.`}
            />
          ) : (
            <TodayChecklist
              dogId={duo.id}
              dogName={duo.name}
              today={home.today}
              exercises={current}
              logs={logsLite}
              plans={ex.plans}
              pauses={ex.pauses}
              household={ex.household}
              encouragement={encouragementFor(home.today, duo.name)}
              compact
            />
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Récapitulatif de la semaine */}
          <WeekCard dogId={duo.id} dogName={duo.name} today={home.today} practicedDays={home.practiced} pausedDays={home.pausedDays} />

          {summary && summary.moments > 0 && (
            <Card tone="mist" href="/espace/exercices">
              <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 16 }}>
                {weekStart === addDays(home.today, -6) ? "Le bilan de votre semaine" : "Le bilan de la semaine passée"}
              </p>
              <p style={{ fontSize: 14, color: "var(--nl-body)", marginTop: 4 }}>{summarySentence(summary, duo.name)}. Bravo pour votre régularité.</p>
            </Card>
          )}

          {/* Progression du forfait */}
          {home.progress && home.current && (
            <Card href="/espace/forfait">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 16 }}>Mon forfait</p>
                <span style={{ fontSize: 13.5, color: "var(--nl-muted)" }}>
                  {home.progress.done}/{home.progress.total} séances
                </span>
              </div>
              <div style={{ margin: "12px 0 8px" }}>
                <Gauge value={home.progress.ratio} label="Progression du forfait" />
              </div>
              <p style={{ fontSize: 13.5, color: "var(--nl-muted)" }}>
                {home.progress.remaining > 0
                  ? `Encore ${home.progress.remaining} séance${home.progress.remaining > 1 ? "s" : ""} ensemble.`
                  : "Forfait terminé, bravo pour tout ce chemin parcouru."}
              </p>
            </Card>
          )}

          {/* Dernière petite victoire */}
          {win && (
            <Card tone="sage" href="/espace/objectifs#progression">
              <div className={s.win}>
                <span className={s.winIcon}>
                  <Sparkles size={24} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.85 }}>
                    Dernière petite victoire
                  </p>
                  <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 17, marginTop: 2 }}>{win.title}</p>
                  <p style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>{fmtShort(win.day + "T12:00:00Z")}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      {home.feedbackPending && home.lastReport && (
        <Card tone="mist" style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <IconBubble icon={NotebookPen} tone="white" />
            <div>
              <p style={{ fontWeight: 650 }}>Comment s&apos;est passée la semaine ?</p>
              <p style={{ fontSize: 14, color: "var(--nl-muted)" }}>Votre retour aide Amandine à préparer la prochaine séance.</p>
            </div>
          </div>
          <ButtonLink href={`/espace/seances/${home.lastReport.id}#mon-retour`} variant="secondary" size="sm">
            Remplir mon retour
          </ButtonLink>
        </Card>
      )}

      {/* Votre espace (maquette) */}
      <div className={s.blockHead}>
        <h2 className={s.blockTitle}>Votre espace</h2>
      </div>
      <nav className={s.spaceGrid} aria-label="Rubriques">
        {[
          { href: "/espace/exercices", icon: Footprints, t: "Mes exercices", d: "Le programme du jour" },
          { href: "/espace/duo", icon: Dog, t: "Mon duo", d: "Notre histoire et notre profil" },
          { href: "/espace/rendez-vous", icon: CalendarDays, t: "Rendez-vous", d: "Dates et organisation" },
          { href: "/espace/seances", icon: NotebookPen, t: "Mes séances", d: "Comptes rendus et retours" },
          { href: "/espace/objectifs", icon: Target, t: "Nos objectifs", d: "Notre progression" },
          { href: "/espace/forfait", icon: Wallet, t: "Mon forfait", d: "Séances et paiements" },
          { href: "/espace/ressources", icon: FolderHeart, t: "Mes ressources", d: "Fiches et exercices" },
        ].map((x) => (
          <Card key={x.href} href={x.href} className={s.spaceCard}>
            <span style={{ color: "var(--nl-sage-deep)" }}>
              <x.icon size={22} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className={s.spaceTitle}>{x.t}</span>
            <span className={s.spaceSub}>{x.d}</span>
          </Card>
        ))}
      </nav>
    </>
  );
}
