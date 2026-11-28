import { Backpack, Bone, Clock, Cookie, Droplet, Layers, Link2, RectangleHorizontal, Repeat, ShieldCheck, Waypoints, type LucideIcon } from "lucide-react";
import { EQUIPMENT, labelOf } from "@/lib/schemas/options";
import s from "./exercises.module.css";

const EQUIP_ICONS: Record<string, LucideIcon> = {
  laisse: Link2,
  longe: Waypoints,
  friandises: Cookie,
  harnais: Backpack,
  jouet: Bone,
  "muselière": ShieldCheck,
  tapis: RectangleHorizontal,
  eau: Droplet,
};

export function EquipmentList({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className={s.equipment} aria-label="Matériel">
      {items.map((e) => {
        const Icon = EQUIP_ICONS[e] ?? Backpack;
        return (
          <span key={e} className={s.equip}>
            <Icon size={14} strokeWidth={1.7} aria-hidden="true" /> {labelOf(EQUIPMENT, e)}
          </span>
        );
      })}
    </div>
  );
}

export function ExerciseMeta({ level, frequency, duration }: { level: string | null; frequency: string; duration: string | null }) {
  return (
    <div className={s.meta}>
      {level && (
        <span className={s.levelPill}>
          <Layers size={13} strokeWidth={1.8} aria-hidden="true" /> {level}
        </span>
      )}
      <span>
        <Repeat size={14} strokeWidth={1.8} aria-hidden="true" /> {frequency}
      </span>
      {duration && (
        <span>
          <Clock size={14} strokeWidth={1.8} aria-hidden="true" /> {duration}
        </span>
      )}
    </div>
  );
}
