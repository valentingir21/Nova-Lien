import { displayValue, readValue, type DuoSection } from "@/lib/schemas/duoSections";
import s from "./pages.module.css";

/** Liste « libellé : valeur » en lecture seule ; les champs vides sont masqués. */
export function InfoList({ section, row }: { section: DuoSection; row: Record<string, unknown> }) {
  const items = section.fields
    .map((f) => ({ f, v: displayValue(f, readValue(row, f.key)) }))
    .filter((x) => x.v !== null);
  if (items.length === 0) return <p className={s.emptyLine}>Amandine complètera cette partie lors de votre accompagnement.</p>;
  return (
    <dl className={s.info}>
      {items.map(({ f, v }) => (
        <div key={f.key} className={`${s.infoRow} ${f.kind === "textarea" ? s.infoWide : ""}`}>
          <dt>{f.label}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function countFilled(section: DuoSection, row: Record<string, unknown>) {
  return section.fields.filter((f) => displayValue(f, readValue(row, f.key)) !== null).length;
}
