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

## Phase 2 : fondations
- **Variables** renommées : `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY` (nouvelles clés `sb_publishable_` / `sb_secret_`). Ajoutées : `ADMIN_EMAILS`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET` (généré), `VIDEO_MAX_MB`.
- **Route group `(site)`** : les pages publiques ont été déplacées dans `src/app/(site)/` avec leur layout (nav + footer). Les URLs ne changent pas. Le layout racine ne garde que `<html>`, les polices et `globals.css`. Une page 404 avec nav + footer remplace l'ancienne 404 (qui héritait de la nav).
- **Styles de l'espace privé** : CSS Modules + `src/components/private/private.css`, toutes les variables sont scopées sous `.nl-private`. Les règles de base utilisent `:where()` (spécificité nulle) pour ne jamais écraser les modules. Aucune classe Tailwind.
- **`proxy.ts`** (Next 16) : `matcher` limité à `/espace`, `/admin`, `/connexion`, `/auth`, `/api/espace`, `/api/admin`. Il ne tourne donc jamais sur les pages publiques (zéro impact perf). Il ne fait que rafraîchir la session (`getClaims`) et rediriger les non-connectés ; chaque layout et chaque Server Action revérifie le rôle (`requireAdmin`, `assertAdmin`, `assertClient`).
- **Tables séparées par droits** : `client_preferences` (écrite par le client : consentement, notifications) séparée de `clients` (admin). `duo_objectives` éditable par les deux ; `private_notes` et `report_private_notes` sans aucune policy client.
- **Confirmation de rendez-vous** : par RPC `confirm_appointment` (security definer) plutôt qu'une policy UPDATE client, pour ne permettre QUE le passage « à confirmer → confirmé ».
- **Garde-fous** par triggers : un client ne peut ni marquer son retour comme « lu », ni publier lui-même un témoignage.
- **Audit** : un trigger générique écrit une ligne par champ modifié (avant / après / auteur / date) dans `audit_log`. Lecture admin uniquement (onglet « Historique » du dossier).
- **Sauvegarde automatique** : une seule Server Action `saveField` + un registre `FIELD_REGISTRY` (table, champ, validation zod, rôles autorisés). Debounce 800 ms, sauvegarde au blur, au changement d'onglet, reprise quand la connexion revient. Les sous-champs JSON (règles de vie, besoins…) passent par la RPC `patch_json_field` pour être atomiques.
- **Fiche du duo** : sections B en colonnes pour l'identité, `jsonb` pour développement, règles de vie, besoins, bases éducatives. Une description unique (`duoSections.ts`) sert au formulaire admin, à la lecture client et au PDF.
- **Aperçu « Voir comme le client »** : cookie `nl_preview_dog` (2 h) ; Amandine voit le vrai espace en lecture seule (bandeau violet). Toutes les écritures client refusent un admin. Les requêtes de l'espace filtrent toujours explicitement les brouillons (la RLS laissant tout passer pour l'admin).
- **Storage** : 3 buckets privés (`dog-photos`, `media`, `resources`), URLs signées de 1 h, policies Storage qui interrogent les tables (donc alignées sur la RLS). Limite 50 Mo par fichier (plafond du plan gratuit Supabase).
- **Seed de démo** sur le projet distant (demandé) : tout est marqué (`is_demo`, domaine `@demo.novalien.fr`) et supprimé par `npm run seed:purge`.

## Phase 3 et 4 : admin et client
- **Numéro de séance** calculé à partir des rendez-vous du forfait (annulés et reportés exclus), figé dans le compte rendu à sa création (modifiable).
- **Compte rendu** ouvert depuis un rendez-vous : en-tête prérempli, prochain rendez-vous et fiche « Pourquoi ça ne fonctionne pas ? » proposés automatiquement, devoirs datés jusqu'au prochain rendez-vous (sinon 2 semaines).
- **Coches** : on peut cocher aujourd'hui et rattraper les 30 derniers jours, jamais un jour futur (vérifié aussi en RLS).
- **Séries** : un jour pas encore coché aujourd'hui ne casse pas la série (comptée jusqu'à hier). Messages bienveillants, aucun compteur rouge.
- **Jalons automatiques** : premier exercice coché, première semaine complète, forfait à mi-parcours (dédoublonnés par `auto_key`).
- **Navigation mobile client** : 4 onglets (Accueil, Mon duo, Mes séances, Rendez-vous) + « Plus » (Objectifs, Forfait, Ressources, Compte). Admin : Tableau de bord, Dossiers, Ajout rapide, Rendez-vous + « Plus ».
- **Problématiques** : vrai tableau éditable côté admin (défilement horizontal), cartes avec jauge douce côté client.
- **Forfaits prédéfinis** en un clic, aux prix du site (150, 238, 360, 425 €), modifiables.
- **Suppression** : seuls les brouillons de compte rendu peuvent être supprimés ; un dossier se supprime uniquement via la zone RGPD (nom à retaper + confirmation).

## Phase 5 : notifications, PDF
- **`sendNotification(channel, …)`** : point d'entrée unique ; canal `sms` déjà prévu (journalisé « bientôt disponible »). Sans clé Resend valide : statut `skipped` en console + `notification_log`, bandeau d'alerte côté admin.
- **Anti-doublon** : la clé `dedupe_key` n'est posée que sur un envoi réussi (un e-mail « skipped » cette nuit n'empêchera pas l'envoi réel plus tard).
- **Invitation** : lien toujours généré côté serveur (`generateLink`), e-mail NOVA LIEN via Resend. Sans Resend, Amandine peut **copier le lien** et l'envoyer elle-même (le SMTP par défaut de Supabase n'envoie qu'aux membres de l'équipe du projet, donc inutilisable pour de vrais clients).
- **Gabarits d'e-mails Auth** prêts dans `supabase/templates/` mais non poussés : Supabase refuse les gabarits personnalisés sur le plan gratuit sans SMTP personnalisé. Ils s'activent en configurant le SMTP Resend (voir rapport). En attendant, `/auth/callback` gère les liens par défaut (jetons dans le fragment `#`).
- **Mot de passe** : 10 caractères minimum, lettres et chiffres (Supabase Auth + validation zod).
- **Cron** : `0 7 * * *` UTC (8 h ou 9 h à Paris), rappels des rendez-vous dont la date parisienne est J+2. Protégé par `CRON_SECRET`. Région des fonctions `cdg1` dans `vercel.json`.
- **PDF** : `@react-pdf/renderer`, polices Helvetica intégrées (accents OK, pas d'émoji). Version client sans notes privées ; version admin complète avec `?version=admin` (fiche) ou `?notes=1` (compte rendu).
- **Témoignages** publics lus côté serveur avec la clé secrète (colonnes publiques uniquement), page d'accueil régénérée toutes les heures et à chaque publication. Aucune policy `anon`.

## Phase 6 : RGPD, PWA
- **Export client** (« Mon compte ») : JSON sans notes privées. **Export admin** : JSON complet (y compris notes privées) pour répondre à une demande d'accès.
- **Demande de suppression** côté client : envoie une notification à Amandine (la suppression reste une action admin, doublement confirmée).
- **PWA** : manifest, icônes recadrées depuis le logo, service worker minimal qui ne met **aucune donnée privée** en cache (seulement la page hors ligne).
- **Ajout rapide** : les duos ayant un rendez-vous aujourd'hui sont proposés en premier ; « séance du jour » = compte rendu daté d'aujourd'hui.
