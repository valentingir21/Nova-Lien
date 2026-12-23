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
  /** Choix validé : pas d'adresse complète publiée, seule la ville est affichée. Laisser vide. */
  address: "",
  city: "Dijon (21000)",
  /**
   * Immatriculation (RNE, RCS) et mention de TVA : non confirmées, donc non affichées.
   * À remplir seulement après vérification sur l'extrait officiel (ex. « TVA non applicable, article 293 B du CGI »).
   */
  registration: "",
  vat: "",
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
   * Adhésion d'Amandine à CM2C confirmée par Valentin le 23/12/2026. Bloc masqué si le nom est vide.
   */
  mediator: { name: "CM2C", address: "49 rue de Ponthieu, 75008 Paris", website: "https://www.cm2c.net" },
  /** Crédits des photos qui ne viennent pas d'Amandine (auteur, source, licence). Masqué si vide. */
  photoCredits: [] as { photo: string; credit: string }[],
};
