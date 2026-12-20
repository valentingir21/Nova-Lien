/**
 * Informations légales de Nova Lien, en un seul endroit.
 * Un champ vide n'est pas affiché : ne jamais y mettre une information non confirmée.
 */
export const LEGAL = {
  editor: "Amandine Pinto EI",
  editorStatus: "Entrepreneur individuel (micro-entreprise)",
  tradeName: "Nova Lien",
  activity: "Éducatrice canine comportementaliste",
  siret: "100 558 188 00023",
  siren: "100 558 188",
  /** [À COMPLÉTER] Adresse postale complète de l'entreprise. Tant qu'elle est vide, seule la ville est affichée. */
  address: "",
  city: "Dijon (21000), Côte-d'Or, France",
  /** [À VÉRIFIER sur l'extrait RNE] « RCS Dijon 100 558 188 » si l'activité est commerciale, sinon laisser vide. */
  rcs: "",
  vat: "TVA non applicable, article 293 B du CGI",
  publicationDirector: "Amandine Pinto",
  phone: "06 13 31 21 47",
  host: {
    name: "Vercel Inc.",
    address: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
    /** Numéro publié par Vercel dans sa politique DMCA (vercel.com/legal/dmca-policy). */
    phone: "+1 559 288 7060",
    website: "https://vercel.com",
  },
  /**
   * Médiateur de la consommation (articles L612-1 et suivants du Code de la consommation).
   * À remplir UNIQUEMENT après l'adhésion effective d'Amandine. Bloc masqué tant que le nom est vide.
   */
  mediator: { name: "", address: "", website: "" },
  /** Crédits des photos qui ne viennent pas d'Amandine (auteur, source, licence). Masqué si vide. */
  photoCredits: [] as { photo: string; credit: string }[],
};
