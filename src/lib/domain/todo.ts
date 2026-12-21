/**
 * « À faire de votre côté » (accueil client) : une seule carte qui empile les
 * actions en attente, de la plus urgente à la moins urgente. Vide : la carte disparaît.
 */
export type TodoInput = {
  appointmentToConfirm: { id: string; startsAt: string } | null;
  feedbackPending: { reportId: string; label: string } | null;
  unreadReplies: { exerciseId: string; title: string }[];
  cancellationPending?: boolean;
};
export type TodoItem = { key: string; kind: "confirm" | "feedback" | "reply"; title: string; href: string; appointmentId?: string; startsAt?: string };

export function todoItems(i: TodoInput): TodoItem[] {
  const out: TodoItem[] = [];
  if (i.appointmentToConfirm && !i.cancellationPending) {
    out.push({ key: `confirm:${i.appointmentToConfirm.id}`, kind: "confirm", title: "Confirmer votre prochain rendez-vous", href: "/espace-client/rendez-vous", appointmentId: i.appointmentToConfirm.id, startsAt: i.appointmentToConfirm.startsAt });
  }
  for (const r of i.unreadReplies.slice(0, 3)) {
    out.push({ key: `reply:${r.exerciseId}`, kind: "reply", title: `Lire la réponse d'Amandine : ${r.title}`, href: `/espace-client/exercices/${r.exerciseId}#echanges` });
  }
  if (i.feedbackPending) {
    out.push({ key: `feedback:${i.feedbackPending.reportId}`, kind: "feedback", title: `Remplir votre retour sur la ${i.feedbackPending.label}`, href: `/espace-client/seances/${i.feedbackPending.reportId}#mon-retour` });
  }
  return out;
}
