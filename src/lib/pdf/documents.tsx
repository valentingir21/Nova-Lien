import "server-only";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { fmtHour, fmtLongYear, fmtNumeric } from "@/lib/domain/dates";
import { displayValue, readValue, DOG_SECTIONS, OWNER_SECTIONS } from "@/lib/schemas/duoSections";
import { EXPECTATIONS, FEELINGS, PRIORITIES, COMMITMENT, STRESS_LEVELS, WORKED_THEMES, labelOf, labelsOf } from "@/lib/schemas/options";
import type { ReportView } from "@/lib/espace/report";
import { SITE_DOMAIN } from "@/lib/site";

const c = { ink: "#1c2018", body: "#4a4f3f", muted: "#7a7f6b", sage: "#8f9e63", sageDeep: "#6b7a44", cream: "#f1ecdc", creamSoft: "#f7f2e3", border: "#e8e4d4", lock: "#efe9f5" };

const s = StyleSheet.create({
  page: { padding: 40, paddingBottom: 56, backgroundColor: "#fbfaf4", fontSize: 10.5, color: c.ink, fontFamily: "Helvetica", lineHeight: 1.5 },
  brand: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  brandName: { fontFamily: "Helvetica-Bold", fontSize: 11, letterSpacing: 1.5, color: c.sageDeep },
  brandMeta: { fontSize: 9, color: c.muted },
  h1: { fontFamily: "Helvetica-Bold", fontSize: 20, marginBottom: 4 },
  lead: { fontSize: 10.5, color: c.body, marginBottom: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 },
  chip: { backgroundColor: c.cream, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 8, fontSize: 9.5 },
  section: { backgroundColor: "#ffffff", border: `1pt solid ${c.border}`, borderRadius: 10, padding: 12, marginBottom: 10 },
  sectionTitle: { fontFamily: "Helvetica-Bold", fontSize: 12, color: c.sageDeep, marginBottom: 6 },
  p: { color: c.body },
  label: { fontSize: 9, color: c.muted, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "50%", paddingRight: 8, marginBottom: 4 },
  hw: { backgroundColor: c.creamSoft, borderRadius: 8, padding: 8, marginTop: 6 },
  hwTitle: { fontFamily: "Helvetica-Bold", fontSize: 11 },
  lock: { backgroundColor: c.lock, borderRadius: 10, padding: 12, marginBottom: 10 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 8.5, color: c.muted },
});

function Brand({ right }: { right: string }) {
  return (
    <View style={s.brand}>
      <Text style={s.brandName}>NOVA LIEN</Text>
      <Text style={s.brandMeta}>{right}</Text>
    </View>
  );
}
function Footer() {
  return (
    <View style={s.footer} fixed>
      <Text>Amandine Pinto · Éducatrice canin comportementaliste · {SITE_DOMAIN}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}
function Sec({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section} wrap={false}>
      <Text style={s.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

/** PDF d'un compte rendu (jamais de notes privées, sauf version admin explicite). */
export async function reportPdf(view: ReportView, dogName: string, privateNote?: string | null): Promise<Buffer> {
  const r = view.report;
  const doc = (
    <Document title={`Compte rendu ${dogName} ${fmtNumeric(r.session_date)}`} author="NOVA LIEN">
      <Page size="A4" style={s.page}>
        <Brand right="Carnet de suivi" />
        <Text style={s.h1}>
          {r.session_number ? `Séance ${r.session_number}${r.session_total ? `/${r.session_total}` : ""}` : "Séance"} avec {dogName}
        </Text>
        <Text style={s.lead}>
          {fmtLongYear(r.session_date)} à {fmtHour(r.session_date)}
          {r.place_label ? ` · ${r.place_label}` : ""}
          {r.attendees ? ` · ${r.attendees}` : ""}
        </Text>
        {(r.mood_energy || r.stress_level || r.context) && (
          <Sec title={`L'état de ${dogName} ce jour-là`}>
            {r.mood_energy ? <Text style={s.p}>Humeur et énergie à l&apos;arrivée : {r.mood_energy}/10</Text> : null}
            {r.stress_level ? <Text style={s.p}>Niveau de stress observé : {labelOf(STRESS_LEVELS, r.stress_level)}</Text> : null}
            {r.context ? <Text style={s.p}>{r.context}</Text> : null}
          </Sec>
        )}
        {r.goal ? (
          <Sec title="L'objectif de la séance">
            <Text style={s.p}>{r.goal}</Text>
          </Sec>
        ) : null}
        {r.worked_themes.length > 0 || r.worked_details ? (
          <Sec title="Ce qu'on a travaillé">
            {r.worked_themes.length > 0 && <Text style={s.p}>Thèmes : {labelsOf(WORKED_THEMES, r.worked_themes).join(", ")}</Text>}
            {r.worked_details ? <Text style={s.p}>{r.worked_details}</Text> : null}
          </Sec>
        ) : null}
        {r.wins ? (
          <Sec title="Ce qui a bien marché">
            <Text style={s.p}>{r.wins}</Text>
          </Sec>
        ) : null}
        {r.vigilance ? (
          <Sec title="Points de vigilance">
            <Text style={s.p}>{r.vigilance}</Text>
          </Sec>
        ) : null}
        {r.observations ? (
          <Sec title="Observations d'Amandine">
            <Text style={s.p}>{r.observations}</Text>
          </Sec>
        ) : null}
        <View style={s.section}>
          <Text style={s.sectionTitle}>La prochaine étape</Text>
          {view.homework.length === 0 && <Text style={s.p}>Pas d&apos;exercice particulier cette fois-ci.</Text>}
          {view.homework.map((h) => {
            const res = h.resources as unknown as { title: string } | null;
            const done = view.checks.filter((x) => x.homework_id === h.id).length;
            return (
              <View key={h.id} style={s.hw} wrap={false}>
                <Text style={s.hwTitle}>{h.title}</Text>
                {h.description ? <Text style={s.p}>{h.description}</Text> : null}
                <Text style={s.label}>
                  {[h.level, h.frequency, h.duration].filter(Boolean).join(" · ")}
                  {h.end_date ? ` · jusqu'au ${fmtNumeric(h.end_date + "T12:00:00Z")}` : ""}
                  {` · ${done} jour${done > 1 ? "s" : ""} pratiqué${done > 1 ? "s" : ""}`}
                </Text>
                {res ? <Text style={s.label}>Fiche : {res.title}</Text> : null}
              </View>
            );
          })}
          {r.equipment ? <Text style={[s.p, { marginTop: 6 }]}>Matériel : {r.equipment}</Text> : null}
          {view.troubleshooting ? <Text style={s.p}>Et si ça bloque : fiche « {view.troubleshooting.title} »</Text> : null}
          {view.next ? (
            <Text style={s.p}>
              Prochain rendez-vous : {fmtLongYear(view.next.starts_at)} à {fmtHour(view.next.starts_at)}
              {view.next.place_label ? `, ${view.next.place_label}` : ""}
            </Text>
          ) : null}
        </View>
        {view.feedback?.submitted_at ? (
          <Sec title="Le retour du propriétaire">
            {view.feedback.rating ? <Text style={s.p}>Ressenti : {view.feedback.rating}/10</Text> : null}
            {view.feedback.between_text ? <Text style={s.p}>{view.feedback.between_text}</Text> : null}
            {view.feedback.exercises_done ? <Text style={s.p}>Exercices réalisés : {view.feedback.exercises_done}</Text> : null}
            {view.feedback.difficulties ? <Text style={s.p}>Difficultés : {view.feedback.difficulties}</Text> : null}
            {view.feedback.questions ? <Text style={s.p}>Questions : {view.feedback.questions}</Text> : null}
          </Sec>
        ) : null}
        {privateNote ? (
          <View style={s.lock} wrap={false}>
            <Text style={[s.sectionTitle, { color: "#5d4f73" }]}>Notes privées (document interne, ne pas transmettre)</Text>
            <Text style={s.p}>{privateNote}</Text>
          </View>
        ) : null}
        <Footer />
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}

type Row = Record<string, unknown>;
const OBS_LABELS: Record<string, string> = {
  dog_attitude: "Attitude du chien",
  human_attitude: "Attitude de l'humain",
  human_personality: "Personnalité de l'humain",
  expectations: "Attentes de l'humain",
  emotional_state: "État émotionnel",
  priorities: "Priorités",
  hypotheses: "Hypothèses",
  attention_points: "Points d'attention",
  feeling: "Ressenti sur le duo",
};

/** PDF de la fiche du duo. version « admin » : inclut les notes privées. */
export async function duoPdf(input: {
  dog: Row;
  client: Row;
  problems: Row[];
  objectives: Row | null;
  privateNotes?: Row | null;
  admin: boolean;
}): Promise<Buffer> {
  const { dog, client, problems, objectives, privateNotes, admin } = input;
  const info = (sec: (typeof DOG_SECTIONS)[number], row: Row) => {
    const items = sec.fields.map((f) => ({ f, v: displayValue(f, readValue(row, f.key)) })).filter((x) => x.v !== null);
    if (!items.length) return null;
    return (
      <Sec key={sec.id} title={sec.title}>
        <View style={s.grid}>
          {items.map(({ f, v }) => (
            <View key={f.key} style={f.kind === "textarea" ? { width: "100%", marginBottom: 4 } : s.cell}>
              <Text style={s.label}>{f.label}</Text>
              <Text style={s.p}>{v}</Text>
            </View>
          ))}
        </View>
      </Sec>
    );
  };
  const o = objectives ?? {};
  const list = (vals: unknown, opts: typeof FEELINGS, other: unknown) =>
    [...labelsOf(opts, (vals as string[]) ?? []), ...(other ? [String(other)] : [])].join(", ");
  const obs = (privateNotes?.observations ?? {}) as Record<string, string | null>;
  const doc = (
    <Document title={`Fiche du duo ${String(dog.name)}`} author="NOVA LIEN">
      <Page size="A4" style={s.page}>
        <Brand right={admin ? "Fiche du duo · version complète" : "Fiche du duo"} />
        <Text style={s.h1}>
          {String(dog.name)} et {String(client.first_name)} {String(client.last_name ?? "")}
        </Text>
        <Text style={s.lead}>Document généré le {fmtNumeric(new Date())}</Text>
        {OWNER_SECTIONS.map((sec) => info(sec, client))}
        {DOG_SECTIONS.map((sec) => info(sec, dog))}
        {problems.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Les problématiques</Text>
            {dog.vet_check_needed === true && <Text style={s.p}>Passage chez le vétérinaire conseillé avant de commencer.</Text>}
            {problems.map((p) => (
              <View key={String(p.id)} style={s.hw} wrap={false}>
                <Text style={s.hwTitle}>{String(p.problem || "Sans titre")}</Text>
                {p.since ? <Text style={s.p}>Depuis : {String(p.since)}</Text> : null}
                {p.situations ? <Text style={s.p}>Situations : {String(p.situations)}</Text> : null}
                {p.actions_taken ? <Text style={s.p}>Déjà essayé : {String(p.actions_taken)}</Text> : null}
                {p.human_attitude ? <Text style={s.p}>Attitude de l&apos;humain : {String(p.human_attitude)}</Text> : null}
                {p.mental_load ? <Text style={s.p}>Charge mentale : {String(p.mental_load)}/10</Text> : null}
              </View>
            ))}
          </View>
        )}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Les objectifs</Text>
          {o.love_text ? <Text style={s.p}>Ce que j&apos;aime chez mon chien : {String(o.love_text)}</Text> : null}
          {o.three_words ? <Text style={s.p}>Trois mots : {String(o.three_words)}</Text> : null}
          {list(o.feelings, FEELINGS, o.feelings_other) ? <Text style={s.p}>Face à la difficulté : {list(o.feelings, FEELINGS, o.feelings_other)}</Text> : null}
          {list(o.priorities, PRIORITIES, o.priorities_other) ? <Text style={s.p}>Ce qui compte le plus : {list(o.priorities, PRIORITIES, o.priorities_other)}</Text> : null}
          {o.burden ? <Text style={s.p}>Ce qui pèse : {String(o.burden)}</Text> : null}
          {o.worries ? <Text style={s.p}>Ce qui inquiète : {String(o.worries)}</Text> : null}
          {list(o.expectations, EXPECTATIONS, o.expectations_other) ? <Text style={s.p}>Attentes : {list(o.expectations, EXPECTATIONS, o.expectations_other)}</Text> : null}
          {o.top_expectation ? <Text style={s.p}>Le plus important : {labelOf(EXPECTATIONS, String(o.top_expectation))}</Text> : null}
          {list(o.commitment, COMMITMENT, null) ? <Text style={s.p}>Engagement : {list(o.commitment, COMMITMENT, null)}</Text> : null}
        </View>
        {admin && privateNotes ? (
          <View style={s.lock}>
            <Text style={[s.sectionTitle, { color: "#5d4f73" }]}>Notes privées (document interne)</Text>
            {Object.entries(obs)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <Text key={k} style={s.p}>
                  {OBS_LABELS[k] ?? k} : {v}
                </Text>
              ))}
            {privateNotes.free_text ? <Text style={s.p}>{String(privateNotes.free_text)}</Text> : null}
          </View>
        ) : null}
        <Footer />
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
