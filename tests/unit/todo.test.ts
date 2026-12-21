import { describe, expect, it } from "vitest";
import { todoItems } from "@/lib/domain/todo";

describe("carte « À faire de votre côté »", () => {
  const appt = { id: "a1", startsAt: "2026-12-03T09:00:00Z" };
  it("rien en attente : la carte disparaît", () => {
    expect(todoItems({ appointmentToConfirm: null, feedbackPending: null, unreadReplies: [] })).toEqual([]);
  });
  it("ordre : confirmer, puis réponses d'Amandine, puis retour de séance", () => {
    const t = todoItems({ appointmentToConfirm: appt, feedbackPending: { reportId: "r2", label: "séance 2/5" }, unreadReplies: [{ exerciseId: "e1", title: "Rappel" }] });
    expect(t.map((x) => x.kind)).toEqual(["confirm", "reply", "feedback"]);
    expect(t[1].href).toBe("/espace-client/exercices/e1#echanges");
    expect(t[2].href).toBe("/espace-client/seances/r2#mon-retour");
  });
  it("une demande d'annulation en cours retire la confirmation", () => {
    expect(todoItems({ appointmentToConfirm: appt, feedbackPending: null, unreadReplies: [], cancellationPending: true })).toEqual([]);
  });
  it("au plus trois réponses listées", () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ exerciseId: `e${i}`, title: `Ex ${i}` }));
    expect(todoItems({ appointmentToConfirm: null, feedbackPending: null, unreadReplies: many })).toHaveLength(3);
  });
});
