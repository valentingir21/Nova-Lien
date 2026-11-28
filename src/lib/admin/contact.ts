/** Statuts d'une demande de contact (site public). */
export const CONTACT_STATUS = {
  new: { l: "Nouvelle", t: "warm" as const },
  in_progress: { l: "En cours", t: "sage" as const },
  converted: { l: "Dossier créé", t: "success" as const },
  closed: { l: "Sans suite", t: "neutral" as const },
};
