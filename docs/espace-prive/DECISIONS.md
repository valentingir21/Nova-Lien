# DÉCISIONS

Chaque choix non dicté par le cahier des charges, avec sa justification.

## Cadrage
- **Domaine** : `novalien.fr` partout, centralisé dans `src/lib/site.ts` (`SITE_URL`, `EMAIL_FROM`). Réponse de Valentin.
- **Tailwind** : il est déjà importé globalement (`@import "tailwindcss"` dans `globals.css`), donc preflight est actif sur le site actuel. On n'y touche pas. L'espace privé n'utilise pas de classes Tailwind : CSS Modules + variables CSS de `globals.css`, pour zéro impact sur le site public.
- **Supabase** : projet `NovaLien` (eu-west-1, Irlande), migrations appliquées par `npx supabase db push`.
- **Photos** : placeholders partout (Mila, Tango, collab Valérie, portrait avec Mila). Oska n'est pas Mila.
- **SEO** : « éducatrice canin » dans le texte visible, « éducatrice canine » conservé dans `<title>`, meta description, Open Graph et données structurées, car c'est ce que les gens recherchent.

## Phase 1 : site public
- **« Éducatrice canin »** appliqué à tous les textes visibles qui désignent Amandine (hero accueil, À propos, parcours, contact, footer, mentions légales, signature e-mail). Pour **Valérie** (« éducatrice canine », page Services), on n'y touche pas : c'est son titre à elle. À valider.
- **Titres de page** : les tirets cadratins des `<title>` sont remplacés par une virgule ou deux-points ; le suffixe « — Nova Lien » est supprimé quand le template `%s | Nova Lien` l'ajoutait déjà (évite « Merci — Nova Lien | Nova Lien »).
- **Sitemap et robots** : `public/sitemap.xml` et `public/robots.txt` sont remplacés par `src/app/sitemap.ts` et `src/app/robots.ts` (générés depuis `SITE_URL`). `/tarifs` est retiré ; `/espace`, `/admin`, `/connexion` et `/api/` sont en Disallow.
- **Carte Mila** : fond crème (l'alternance devient sage, crème, sage, crème). Les cartes impaires ont désormais la photo à droite, comme Hasko. Le titre « Trois chiens. Trois graines plantées. » n'est pas modifié (non demandé), proposition dans le rapport.
- **Laska, encadré** : libellé « La réalité » (petites capitales, comme les autres encadrés), texte qui commence par une majuscule.
- **Pivot (« Le passage à l'acte »)** : « des dog parents se sont sentis seuls, dépassés » devient « des personnes se sont senties seules, dépassées » (accord obligatoire avec « personnes »).
- **« Ma vision de l'éducation »** : le bloc gauche est supprimé, l'encadré vert reste seul, en une colonne de 760 px max.
- **« Mon objectif »** : le bloc « Concrètement » (4 cartes + paragraphe) est supprimé. Il ne reste que l'encadré vert avec la phrase conservée, centré verticalement face au texte.
- **Photo collaboration Valérie** : placeholder large sous les trois lieux, sans légende (pas de texte inventé sur le site public).
- **Forfaits** : prix 238, 360, 425 € et réductions -5 %, -10 %, -15 %. Ils sont exactement cohérents avec 50 € la séance (237,50 arrondi à 238).
- **Sécurité `/api/contact`** : les saisies du formulaire sont désormais échappées en HTML avant d'être injectées dans les e-mails (avant, un nom contenant du HTML était interprété).
- **Composants non utilisés** (`AmandineHome`, `Benefits`, `FAQHome`) : textes passés au vouvoiement et sans tirets, mais composants conservés (pas de ménage risqué).
- **Débordements horizontaux sur mobile** (préexistants, corrigés dans un second temps) : causes trouvées sur Parcours (padding fixe 56 px, colonne `1fr` bloquée par « Comportementaliste »), Services et HowItWorks (aucune règle mobile : grilles 2/3/4 colonnes, titres de 48 à 80 px), Contact (grille de coordonnées 4 colonnes, créneaux de disponibilité, titre de 56 px), et à 320 px la carte contact de l'accueil et le titre de la FAQ.
  - Corrections uniquement sous `@media (max-width: 768px)` (et 360 px pour le parcours), sur le modèle de `a-propos/page.tsx` (`className` + bloc `<style>`). Les grilles mobiles de `globals.css` passent de `1fr` à `minmax(0, 1fr)` (identique quand le contenu tient, mais autorise le rétrécissement).
  - Adresse e-mail : deux variantes du texte (intacte sur desktop, avec point de coupure avant « @ » sur mobile), car tout découpage du texte dans le DOM modifiait le crénage sur desktop.
  - Vérifié : aucun débordement à 320, 360, 375, 390 et 414 px sur les 8 pages publiques ; desktop identique au pixel près à 1024 et 1440 px (comparaison avant/après).
