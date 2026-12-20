/**
 * Zone d'intervention de Nova Lien : une seule source pour la carte, les listes de communes
 * (accueil, contact, /zone-intervention) et les données structurées (areaServed).
 */

/** Points de la carte (schéma, 1 unité ≈ 1 km, Dijon au centre, nord en haut). */
export type MapPoint = {
  name: string;
  /** Libellé affiché sur la carte (abrégé si besoin). */
  label: string;
  x: number;
  y: number;
  /** Commune principale (point et texte plus grands) ou proche de Dijon. */
  major?: boolean;
  /** Texte à gauche du point. */
  left?: boolean;
  /** Décalage vertical du texte, si différent. */
  dy?: number;
};

export const MAP_POINTS: MapPoint[] = [
  // Nord
  { name: "Is-sur-Tille", label: "Is-sur-Tille", x: 0, y: -27, major: true },
  { name: "Ahuy", label: "Ahuy", x: 1, y: -11 },
  // Nord-Est
  { name: "Mirebeau-sur-Bèze", label: "Mirebeau", x: 14, y: -17, major: true },
  { name: "Saint-Julien", label: "Saint-Julien", x: 8, y: -11.5 },
  { name: "Saint-Apollinaire", label: "St-Apollinaire", x: 5, y: -6 },
  // Est
  { name: "Auxonne", label: "Auxonne", x: 29, y: 0, major: true },
  { name: "Genlis", label: "Genlis", x: 17, y: 1, major: true },
  { name: "Quetigny", label: "Quetigny", x: 7, y: 2 },
  // Sud-Est
  { name: "Brazey-en-Plaine", label: "Brazey", x: 22, y: 11, major: true },
  { name: "Longvic", label: "Longvic", x: 3, y: 5 },
  // Sud
  { name: "Gevrey-Chambertin", label: "Gevrey-Chbtn.", x: 2, y: 14, major: true },
  { name: "Nuits-Saint-Georges", label: "Nuits-St-G.", x: 1, y: 22, major: true },
  { name: "Marsannay-la-Côte", label: "Marsannay", x: 0, y: 9, left: true, dy: 1 },
  { name: "Chenôve", label: "Chenôve", x: -2, y: 6, left: true, dy: 1 },
  // Nord-Ouest
  { name: "Norges-la-Ville", label: "Norges", x: -9, y: -10, major: true, left: true },
  { name: "Vitteaux", label: "Vitteaux", x: -15, y: -20, major: true, left: true },
  // Ouest
  { name: "Hauteville-lès-Dijon", label: "Hauteville", x: -6, y: -4, left: true },
  { name: "Plombières-lès-Dijon", label: "Plombières", x: -8, y: 3, major: true, left: true },
  { name: "Sombernon", label: "Sombernon", x: -22, y: 0, major: true, left: true },
  // Sud-Ouest
  { name: "Bligny-sur-Ouche", label: "Bligny-s-O.", x: -18, y: 22, major: true, left: true },
];

/** Communes citées sous forme d'étiquettes (accueil et contact), dans l'ordre d'origine. */
export const TOWN_TAGS = [
  "Dijon",
  "Chenôve",
  "Quetigny",
  "Marsannay-la-Côte",
  "Talant",
  "Ahuy",
  "Fontaine-lès-Dijon",
  "Saint-Julien",
  "Gevrey-Chambertin",
  "Genlis",
  "Is-sur-Tille",
  "Saulon-la-Chapelle",
  "Sombernon",
  "Nuits-Saint-Georges",
  "Selongey",
  "Mirebeau-sur-Bèze",
  "Chevigny-Saint-Sauveur",
];

/** Communes par secteur, pour la page /zone-intervention (toutes celles de la carte et des listes). */
export const SECTORS: { name: string; towns: string[] }[] = [
  {
    name: "Dijon et ses communes voisines",
    towns: ["Dijon", "Chenôve", "Talant", "Fontaine-lès-Dijon", "Longvic", "Quetigny", "Saint-Apollinaire", "Chevigny-Saint-Sauveur", "Marsannay-la-Côte", "Plombières-lès-Dijon", "Hauteville-lès-Dijon", "Ahuy"],
  },
  { name: "Nord et nord-est", towns: ["Saint-Julien", "Norges-la-Ville", "Is-sur-Tille", "Selongey", "Mirebeau-sur-Bèze"] },
  { name: "Est, vers la plaine de la Saône", towns: ["Genlis", "Brazey-en-Plaine", "Auxonne"] },
  { name: "Sud, côte de Nuits", towns: ["Saulon-la-Chapelle", "Gevrey-Chambertin", "Nuits-Saint-Georges"] },
  { name: "Ouest", towns: ["Sombernon", "Bligny-sur-Ouche", "Vitteaux"] },
];

/** Toutes les communes affichées sur le site (carte et listes), sans doublon. */
export const ALL_TOWNS = Array.from(new Set([...SECTORS.flatMap((s) => s.towns), ...TOWN_TAGS, ...MAP_POINTS.map((p) => p.name)]));
