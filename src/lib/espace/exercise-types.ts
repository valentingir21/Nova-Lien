/** Types partagés (serveur et client) de « Mes exercices ». */
import type { FreqType } from "@/lib/domain/exercises";

export type LevelView = { position: number; name: string; context: string | null; advance: string | null; back: string | null };
export type MediaView = { id: string; kind: "image" | "video" | "link" | "pdf"; url: string | null; embed: string | null; title: string };
export type LogView = {
  id: string;
  exercise_id: string;
  day: string;
  slot: number;
  source: string;
  feeling: string | null;
  note: string | null;
  done_by: string | null;
  media_kind: string | null;
  media_url: string | null;
  created_at: string;
};
export type MessageView = { id: string; author_role: string; body: string | null; media_kind: string | null; media_url: string | null; created_at: string };
export type ThreadView = {
  id: string;
  exercise_id: string;
  kind: "blocked" | "show" | "level_request";
  status: string;
  decision: string | null;
  admin_read_at: string | null;
  client_read_at: string | null;
  created_at: string;
  messages: MessageView[];
};
export type ExerciseView = {
  id: string;
  title: string;
  instructions: string | null;
  category: string | null;
  type: FreqType;
  target: number;
  frequency: string;
  duration: string | null;
  durationMinutes: number | null;
  status: "active" | "paused" | "done";
  start_date: string;
  end_date: string | null;
  closed_at: string | null;
  currentLevel: number | null;
  levelLabel: string | null;
  levels: LevelView[];
  template: {
    objective: string | null;
    why: string | null;
    setup: string | null;
    success: string | null;
    mistakes: string | null;
    stress: string | null;
    stopIf: string | null;
    easier: string | null;
    harder: string | null;
    equipment: string[];
    steps: { body: string; tip: string | null; media?: MediaView | null }[];
  } | null;
  media: MediaView[];
  resource: { id: string; title: string } | null;
  report: { id: string; number: number | null; total: number | null; date: string } | null;
};

/** Nom du niveau courant (« Niveau 2 : jardin ») ou libellé libre. */
export function levelName(ex: Pick<ExerciseView, "currentLevel" | "levels" | "levelLabel">): string | null {
  if (ex.currentLevel && ex.levels.length) {
    const l = ex.levels.find((x) => x.position === ex.currentLevel);
    if (l) return `Niveau ${l.position} : ${l.name}`;
  }
  return ex.levelLabel;
}

