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

## Rubrique « Mes exercices » (mission du 28 novembre 2026)
### Modèle de données
- **Migration `20261128100000_exercises.sql`**, appliquée sur le projet lié. `homework` et `homework_checks` sont remplacées par `duo_exercises` et `exercise_logs` en **conservant les identifiants** : aucune perte (4 devoirs et 16 coches repris, vérifiés). Les anciens modèles « exercice » de `templates` deviennent des `exercise_templates` publiés ; `templates` ne garde que les phrases types. La fréquence en texte libre (« 2 fois par jour ») est convertie en type + nombre, le libellé d'origine est conservé (`frequency_label`).
- **Instances liées au modèle, sans copie** : les étapes, niveaux et médias d'un exercice viennent de son modèle. Modifier un modèle met à jour tous les duos qui l'utilisent (un bandeau le rappelle dans l'éditeur). Ce qui est propre au duo (consigne, niveau courant, fréquence, durée, date de fin, statut) est sur `duo_exercises`.
- **Médias réutilisables** : ils restent dans `resources` (PDF, vidéo, photo, lien YouTube ou Vimeo) et sont rattachés aux modèles par `exercise_template_media`. Un même média sert à plusieurs exercices, et la page Ressources reste l'unique endroit où l'on dépose des fichiers.
- **Niveau** : `current_level` = position dans l'échelle du modèle. Les exercices sans modèle (exercice libre, anciens devoirs) gardent un niveau en texte libre (`level_label`).
- **Visibilité** : un exercice est visible du client si son duo est le sien ET (pas de compte rendu d'origine OU compte rendu publié). Un exercice ajouté à un brouillon n'apparaît donc qu'à la publication ; un exercice assigné depuis le dossier apparaît tout de suite.
- **Modèles côté client** : lisibles uniquement s'ils sont **publiés** ET utilisés par un exercice visible du client (fonction `private.template_visible`). Un modèle repassé en brouillon fait disparaître étapes et niveaux chez les duos concernés (leurs coches restent).
- **Remplacement** : à la publication d'un compte rendu, un exercice actif plus ancien du même modèle (ou du même titre pour un exercice libre) est clôturé automatiquement, avec tout son historique. Il apparaît dans « Exercices terminés ».
- **Historique des changements** : un trigger écrit `duo_exercise_changes` (niveau, fréquence, durée, statut, consigne, date de fin). Lecture admin uniquement, en plus de l'audit général.
- **Jours choisis** (« X fois par semaine ») dans une table à part, `exercise_day_plans`, écrite par le client : il ne touche jamais à `duo_exercises`.
- **Membres du foyer** (« Fait par ») : colonne `dogs.household_members`, saisie par Amandine dans l'onglet Exercices du dossier (prénoms séparés par des virgules). Le client ne peut pas modifier la fiche du duo.

### Règles de la checklist
- **X fois par jour** : N créneaux (« 1 sur 2 »). **À chaque balade** : N balades (1 par défaut, « Fait lors de la balade »).
- **X fois par semaine** : un créneau par jour. Il ne compte dans l'anneau du jour que si ce jour fait partie des jours choisis. Sans jours choisis, il est proposé « à placer quand vous voulez » sans peser sur l'anneau. Une fois l'objectif de la semaine atteint, il n'est plus proposé.
- **En situation** : jamais dans la checklist, section « À appliquer quand la situation se présente », compteur (cette semaine, au total) et ressenti.
- Un exercice dont tous les créneaux sont faits se replie avec une coche, après ceux qui restent à faire. Quand tout est fait : empreinte, halo, phrase d'encouragement (14 phrases, deux jours consécutifs ne se répètent jamais).
- Les coches sont possibles aujourd'hui et sur les 30 derniers jours (RLS), jamais dans le futur. Un exercice en pause (par Amandine) ou terminé ne se coche plus.

### Séries, pauses, jalons, bilan
- **Pause** : déclarée par le client pour tout le duo (dates, motif facultatif, 90 jours maximum, début au plus tôt 7 jours en arrière). Les jours de pause sont **neutres** : ils ne cassent pas la série et ne la rallongent pas. Pas de rappel ni de pastille ces jours-là. Amandine les voit dans le dossier et dans « Depuis la dernière séance ».
- **Jalons automatiques** (dédoublonnés par `auto_key`) : premier exercice coché, première semaine complète (7 jours pratiqués d'affilée, pauses neutres), 10 jours pratiqués sur un exercice, premier « Facile » après au moins un « Difficile » sur un exercice. **Passage de niveau** : jalon de type `level`, créé uniquement quand Amandine valide un niveau supérieur, mis en avant (fond vert) dans la fiche et la frise.
- **Bilan** affiché le dimanche (semaine en cours) et le lundi (semaine passée) : moments, exercices pratiqués, nouveaux niveaux.

### Hors connexion
- File d'attente locale (IndexedDB, repli localStorage) : chaque action porte un identifiant unique (`op_id`, contrainte unique en base). Rejouée, elle ne crée jamais de doublon. Une coche puis une décoche faites hors ligne s'annulent localement. Un ressenti ajouté après coup complète la coche en attente. Une action **en cours d'envoi** n'est jamais modifiée : le ressenti part juste après (bug trouvé par l'e2e et corrigé).
- La RPC `log_exercise` (SECURITY INVOKER, donc RLS appliquée) fait un upsert sur (exercice, jour, créneau). Pour « en situation », le serveur attribue le créneau suivant.
- Synchronisation au retour du réseau, au retour sur l'onglet, et toutes les 4 s tant qu'il reste des actions. Indicateur discret « En attente de synchronisation (n) ».
- Le mode « Je m'entraîne » s'ouvre **par-dessus** la page déjà chargée (et non sur une nouvelle page), pour fonctionner sans réseau. La route `/espace/exercices/[id]/entrainement` existe aussi, pour les liens directs.
- Limite assumée : le service worker ne met toujours **aucune donnée privée en cache** (décision de la phase 6). La page doit avoir été ouverte avant de perdre le réseau, ce qui correspond à l'usage réel (on ouvre l'appli à la maison, puis on part en balade). Les photos et vidéos demandent du réseau.

### Échanges avec Amandine
- Trois types : « Ça bloque » (la fiche « Pourquoi ça ne fonctionne pas ? » s'affiche d'abord), « Montrer à Amandine » (vidéo obligatoire), « Je pense qu'on est prêts pour le niveau suivant » (une seule demande ouverte à la fois).
- Statut côté client : Envoyé, Lu par Amandine, Réponse d'Amandine, Niveau validé, « On consolide encore un peu ». Les garde-fous en base empêchent le client de clore un échange, de valider un niveau ou de se faire passer pour Amandine.
- Ouvrir l'onglet Exercices du dossier marque les échanges comme lus.
- Délai affiché : « Amandine vous répond généralement sous 48 h. Ce n'est pas une messagerie en temps réel. » (modifiable dans Réglages).

### Notifications
- **Cron toutes les 15 minutes** (`*/15 * * * *`) : le plan Pro de Vercel autorise jusqu'à une exécution par minute, avec une précision à la minute (documentation Vercel vérifiée le 28/11/2026). Les heures de rappel sont donc proposées par quart d'heure, de 7 h à 22 h. Le créneau précédent est aussi traité, pour rattraper un passage manqué. Au plus **un rappel par client et par jour**, jamais en pause, jamais quand tout est fait.
- **Push web** : clés VAPID (variables d'environnement), bibliothèque `web-push`. L'abonnement est enregistré par appareil (un appareil passé d'un compte à l'autre est réattribué). Les abonnements refusés (404/410) ou en échec 5 fois de suite sont supprimés. Le contenu ne porte que le nom du chien et le titre des exercices. Sans clés VAPID : `skipped`, journalisé comme les e-mails.
- **iPhone** : les notifications web n'existent qu'à partir d'iOS 16.4, et seulement pour l'appli ajoutée à l'écran d'accueil. L'écran « Mon compte » le détecte et explique la marche à suivre.
- **Amandine** : un récapitulatif quotidien à l'heure choisie (19 h par défaut), envoyé seulement s'il y a quelque chose à dire, plus un e-mail immédiat pour un blocage. Jamais d'e-mail par coche. Les deux se règlent dans Réglages > Mes exercices.

### Interface
- Navigation client : « Mes exercices » juste après Accueil. Sur mobile, onglet central mis en valeur (Accueil, Séances, **Exercices**, Rendez-vous, Plus). « Mon duo » passe dans « Plus ». Les libellés des onglets sont raccourcis (« Exercices », « Séances ») et ne passent plus à la ligne. Pastille verte sans chiffre quand il reste quelque chose à faire aujourd'hui.
- Compte rendu : « La prochaine étape » est en lecture seule (titre, consigne, niveau, fréquence, durée, liens), avec le bouton « Les faire dans Mes exercices ». Plus aucune case.
- Accueil : coche du jour directement, lien « Tout voir », légende « x jours sur y cette semaine » (jours écoulés, pauses déduites), un seul appel au retour de séance (la mention en double dans la carte « Dernier compte rendu » est retirée).
- Ressentis illustrés par la météo (soleil, éclaircie, pluie) plutôt que par des visages : plus sobre, jamais enfantin.
- Minuteur : reste actif d'une étape à l'autre et vibre à la fin. Wake Lock demandé à l'ouverture du mode guidé et redemandé au retour sur l'onglet ; dégradation silencieuse sinon.
- Éditeur de modèles : formulaire en sauvegarde automatique à gauche, aperçu « téléphone » à droite (bouton « Actualiser l'aperçu », l'autosave ne recharge pas la page), duplication, suppression, recherche et filtres dans la bibliothèque.
- « Depuis la dernière séance » : période entre la séance précédente et celle du compte rendu (14 jours s'il n'y en a pas). Le résumé est calculé côté serveur et ajouté à la fin de la section choisie, puis reste modifiable.

### Exemples et démo
- **5 modèles « exemple à adapter »** (rappel, marche en laisse détendue, regard offert, tapis de relaxation, gestion de la sonnette), avec identifiants fixes. Ils **ne sont pas supprimés** par `npm run seed:purge` (ils servent à Amandine). `npm run seed:purge -- --examples` les supprime aussi. Un exemple déjà présent n'est jamais écrasé par un nouveau seed.
- Seed de Nala : rappel 2 fois par jour (assigné depuis le dossier, 3 semaines d'historique, ressentis de « difficile » à « facile »), marche en laisse 3 fois par semaine (jours choisis), sonnette « en situation », regard offert terminé, pause de 2 jours, blocage avec réponse, vidéo envoyée (générée avec ffmpeg à partir d'une photo du site), demande de niveau en attente, 9 jalons. Oslo : un exercice « piège » pour les tests d'isolation.

### Corrections annexes
- **Débordements mobiles dans l'admin** (préexistants, révélés par les tests e2e) : tableau de bord, réglages et éditeur de compte rendu étaient plus larges que l'écran à 412 px, ce qui faisait dézoomer la page. Toutes les grilles `1fr` de l'espace privé passent en `minmax(0, 1fr)`, et les enfants des grilles déclarées en ligne peuvent rétrécir.
- La colonne latérale de l'éditeur de compte rendu n'est plus collante sur mobile.
- L'espace privé n'utilise plus le défilement doux du site public (`scroll-behavior` hérité de `globals.css`).
- Onglets admin raccourcis sur mobile (Accueil, Dossiers, Ajout, Agenda).

## Retouches de l'espace privé (mission du 28 novembre 2026, suite)
### Bugs
- **Débordements** : les boutons (`.btn`, `.nl-btn-inline`) reviennent à la ligne au lieu de forcer leur largeur (cause de Mon compte à 411 px) ; toutes les grilles `1fr` de l'espace privé passaient déjà en `minmax(0, 1fr)`. Nouveau test `tests/e2e/overflow.spec.ts` : il **découvre les routes dans `src/app/espace` et `src/app/admin`** (aucune liste écrite à la main), résout les segments dynamiques avec la démo (une route dynamique sans résolveur fait échouer le test), parcourt aussi les onglets du dossier, ouvre le mode « Je m'entraîne » et la visionneuse, à 320, 375 et 414 px, et nomme l'élément fautif en cas d'échec.
- **Visionneuse** : elle était rendue dans le conteneur animé de la page (une `transform` crée un contexte pour `position: fixed`), d'où l'aperçu coincé sous l'en-tête. Elle passe dans un **portail**, plein écran sur téléphone, au-dessus de tout (z-index 200), avec Fermer, Télécharger et Ouvrir toujours visibles. Le **geste retour** du téléphone la ferme (entrée d'historique ajoutée à l'ouverture). Les **PDF sur téléphone** sont dessinés page par page avec **pdf.js** (toutes les pages, zoom au pincement natif), le lecteur intégré est gardé sur ordinateur. Le worker pdf.js est copié dans `public/` par `postinstall`.
- **Compteur des comptes rendus** : une seule fonction, `reportsToWrite()` (séances passées sans compte rendu + brouillons), pour la navigation et le tableau de bord.
- **« Mes ressources » lent** : les URLs signées étaient générées pour **chaque** ressource à chaque visite. Elles le sont désormais **à l'ouverture** d'une fiche (action `getResourceAccess`, la RLS décide de l'accès).
- **Catalogue et démo** : le site affiche 4 forfaits (Découverte 3 séances 150 €, Accompagnement 5 séances 238 €, Sérénité 8 séances 360 €, Approfondi 10 séances 425 €), plus bilan et séance à 50 €. Le forfait de démo « Accompagnement, 5 séances, 238 € » était donc **déjà conforme** au site ; l'association « 3, 5 et 10 séances = 238, 360, 425 € » de la consigne ne correspond pas au site. Le catalogue reprend exactement le site.
- **Tests e2e et base réelle** : un `globalTeardown` supprime tout ce qui porte le préfixe `e2e-` (comptes Auth, dossiers et fichiers, journaux, demandes de contact), et `seed:purge` aussi. Un **second projet Supabase de test** est préparé (`.env.test.example`, `npm run test:e2e:isolated`, `test:rls:isolated`, `seed:demo:test`, `db:push:test`), sans être créé.
- **.ics** : les « ; » n'étaient pas échappés (RFC 5545) ; corrigé, le test unitaire qui validait l'ancien comportement aussi.
- **Défilement doux** du site public hérité par l'espace privé : désactivé dans l'espace (les ancres et les scripts de test atterrissaient au mauvais endroit).

### Client
- **Barre d'onglets** : Accueil, Séances, Exercices (central), **Agenda**, Plus. « Plus » est une **page** de grandes cartes illustrées (Mon duo, Nos objectifs, Mon forfait, Mes ressources, Mon compte, Installer l'application), avec pastille quand une notification concerne l'une de ces rubriques.
- **Cloche** : table `client_notifications` (RLS : le client lit les siennes et ne peut changer que `read_at`). **Une seule fonction**, `notifyClient()`, crée la notification puis envoie l'e-mail si le client l'accepte : compte rendu publié (y compris programmé), rendez-vous créé, déplacé ou annulé, réponse d'Amandine, ressource partagée (attribuée à un duo), niveau validé. Les ressources « pour tous » ne notifient pas (la pastille « Nouveau » de la bibliothèque suffit, pour éviter d'alerter tous les clients à la fois).
- **Accueil mobile** : photo ronde de 84 px, « Bonjour Camille », puis la carte **« À faire de votre côté »** (confirmer le rendez-vous, lire une réponse d'Amandine, remplir le retour ; elle disparaît si rien n'est en attente ; une demande d'annulation en cours retire la confirmation), les exercices du jour, puis rendez-vous et dernier compte rendu. La grille « Votre espace » n'existe plus que sur ordinateur.
- **Visite guidée** : feuille de 4 écrans (accueil, exercices, séances, installation) affichée tant que `tour_done_at` est vide, relançable depuis Mon compte (`/espace?visite=1`). Le guide d'installation détecte iPhone ou Android et utilise l'invite native d'Android (`beforeinstallprompt`) quand elle existe.
- **Client tout neuf** : la démo a maintenant **Julien et Ulysse** (première connexion à faire, seulement un bilan réalisé). Les données « pièges » des tests d'isolation sont passées sur une nouvelle cliente, **Sophie et Oslo**.
- **Mon duo** : en-tête compact sur téléphone, pastilles à icônes (âge, race, poids, sexe, stérilisation, âge à l'adoption), cartes « Ce qu'elle aime » (nouveau champ `dogs.likes`) et « Ce qui la gêne », vétérinaire avec bouton d'appel (nouveau champ `dogs.vet_phone`). Le détail reste en sections repliables.
- **« Attitude de l'humain »** : une colonne ne peut pas être masquée ligne par ligne par la RLS. Elle part donc dans une table à part, `duo_problem_private`, **masquée par défaut** (`visible_to_client = false`), avec un choix « Visible / Masquée » par problématique côté admin. Le PDF client et l'export client ne la contiennent que si elle est visible ; l'export admin (droit d'accès) la contient toujours. Libellé côté client : « Votre ressenti ».
- **Signaler une correction**, **Je ne pourrai pas venir**, **Et après ?**, **réévaluation de la charge mentale** : table `client_requests` (le client crée, ne modifie rien ; statut, issue et note réservés à Amandine par trigger). Coordonnées : RPC `update_my_contact` (téléphone, adresse, préférence de contact), historisée et signalée à Amandine.
- **Compte rendu** : encadré « À retenir » (première phrase de l'objectif, devoirs, première phrase de la vigilance), mini-sommaire collant sur mobile, bouton flottant « Remplir mon retour » qui disparaît quand le bloc est à l'écran.
- **Agenda** : liste chronologique sur téléphone (« À venir », « Passées »), calendrier sur ordinateur ; « Ajouter à mon agenda » unique avec menu (Apple, Google, Outlook, .ics).
- **Nos objectifs** : synthèse, compteurs, frise **groupée par semaine** (icônes par type, dont « niveau validé »), réévaluation hebdomadaire (au plus une tous les 6 jours, en RLS) avec barres « au bilan / aujourd'hui », questionnaire replié.
- **Mon forfait** : séances réalisées reliées à leur compte rendu, « Réglé » ou « À régler », carte « Et après ? » quand il reste une séance (aucun prix affiché).
- **Mes ressources** : favoris (`resource_favorites`), « Nouveau » depuis la dernière visite (`client_preferences.resources_seen_at`), « Liée à mes exercices ». **Fiches rédigées en ligne** : colonne `resources.content` (blocs : titre, paragraphe, listes, conseil, image, vidéo), affichées comme une page ; le PDF reste téléchargeable.
- **Mon compte** : sections Notifications, Sécurité, Installer l'application, Avis, Mes données. L'avis envoyé s'affiche avec son statut et se modifie (une modification repasse en relecture).
- **Exercices** : photo du chien avec initiale en repli ; libellés de médias qui reviennent à la ligne ; **une photo ou courte vidéo par étape** (`exercise_template_steps.media_resource_id`, envoi direct depuis l'éditeur du modèle, y compris depuis le téléphone ; l'ajout rapide n'a pas été étendu) ; fiche en **3 onglets collants** et barre « Je m'entraîne » toujours visible.
- **Vidéos et GPS** : solution retenue, **sans réencodage**. Dans l'atome `moov`, les atomes `udta` et `meta` (où iPhone et Android rangent la position, le modèle et la date) sont renommés `free` et **remplis de zéros**, à taille identique : aucun décalage ne change, la vidéo reste lisible et la position n'est plus dans le fichier. Testé en unitaire et sur une vraie vidéo ffmpeg avec position (ffprobe ne la trouve plus, pistes intactes). Limite : un format inattendu est envoyé tel quel plutôt qu'abîmé.

### Admin
- **Dossier** : onglet **Vue d'ensemble** par défaut ; **Notes privées** dans un onglet dédié, contenu masqué par défaut (« Afficher les notes », masqué de nouveau en quittant l'onglet) ; **mode discret** global (cookie `nl_discreet`, 12 h, chemin `/admin`) qui masque tout élément marqué `data-private` (notes de dossier et de séance, panneau Contexte) ; **Données** (export JSON et PDF, archivage, date de purge prévue, suppression en retapant le **nom du chien**) ; en-tête mobile réduit à une action principale (Inviter, Renvoyer l'invitation ou Nouveau compte rendu) et un menu « ⋯ ».
- **Fiche** : sommaire collant avec remplissage par section (liste déroulante sur mobile), prénom et nom côte à côte, date du bilan dans un bloc à part. **Mode bilan** plein écran (`/admin/dossiers/[id]/bilan`), une section par écran, gros champs, sans notes privées. **Dictée vocale** (Web Speech API, `fr-FR`) sur les champs longs de la fiche, des notes et des demandes ; invisible si le navigateur ne la gère pas (Firefox notamment).
- **Compte rendu** : numéro calculé (forfait + rendez-vous réalisés) en lecture seule avec « Corriger » ; « Reprendre du compte rendu précédent » (devoirs, matériel, lieu) ; panneau **Contexte** à onglets qui fusionne « Depuis la dernière séance », la séance précédente et le dernier retour (avec ses questions) ; contrôle avant publication (rappel des sections vides, jamais bloquant) ; **publication programmée** (le cron des 15 minutes publie, notifie et envoie l'e-mail à ce moment-là) ; création depuis la liste « Comptes rendus ».
- **Agenda** : vues Jour, Semaine (grille 7 h à 21 h, glisser-déposer au quart d'heure, avec confirmation) et Mois sur ordinateur ; liste chronologique et bouton « Reporter » sur téléphone. Déplacer un rendez-vous le repasse **« à confirmer »** (et non « reporté », qui le sortait du forfait) et prévient le client. Alertes de **chevauchement** et d'enchaînement **de moins de 30 minutes entre deux lieux différents** (comparaison des adresses, sans API de trajet). Bouton Itinéraire (Google Maps, qui ouvre Plans sur iPhone). **Abonnement ICS** privé : `/api/agenda/<jeton>.ics`, jeton de 48 caractères dans `admin_secrets` (table illisible par les clients), comparaison en temps constant, régénérable ; événements : prénom, chien, type, lieu. **Préparer ma séance** : `/admin/rendez-vous/[id]/preparer`.
- **Tableau de bord** : recherche globale (barre + Cmd/Ctrl + K, clients, chiens, téléphones, comptes rendus, demandes de contact), frise de la journée, fil **« À traiter »** (demandes des clients avec « Traité », « Reporter », « Annuler le rendez-vous »), petites relances (forfait à une séance de la fin, invitation non activée après 3 jours, rendez-vous passé non marqué réalisé, bilan réalisé sans fiche). Pas d'e-mail par demande : le récapitulatif quotidien les compte, sauf l'annulation (e-mail immédiat).
- **Demandes de contact** : la route `/api/contact` **enregistre d'abord en base** (`contact_requests`, aucune policy client ni anonyme : écriture par la route serveur seulement), puis tente les e-mails. Le visiteur voit « Message envoyé » si la demande est sauvée **ou** transmise ; sinon une erreur. Rubrique « Demandes » (statuts, notes, « Créer le dossier » qui préremplit coordonnées et chien, et range le message dans les notes privées du dossier). Ouvrir une demande la passe « En cours ». Conservation : 3 ans après le dernier échange (réglable), listée dans « À purger ».
- **Paiements et Activité** (proposition) : statut sur les forfaits et sur les séances hors forfait (prix, payé le, mode). Le client ne voit que « Réglé » ou « À régler ». Page **Activité** : par mois et par trimestre, séances réalisées, nouveaux clients, forfaits vendus, encaissé (au mois d'encaissement) et à encaisser (au mois de la vente), graphique sobre, **export CSV** (séparateur « ; », montants à virgule, BOM pour Excel).
- **Catalogue** : table `service_catalog`, éditable dans les Réglages ; un forfait se crée depuis le catalogue (prix prérempli, modifiable, lien `catalog_id`). La page publique **Services & tarifs lit le catalogue** (même design, seules les données changent ; régénérée toutes les heures et par le bouton « Mettre à jour la page Tarifs du site » ; repli sur les tarifs actuels si la base n'est pas joignable au build).

## Préparation de la mise en production (2026-12-20)

- **Aucun lien public vers l'espace privé** : l'icône « Espace client » de l'en-tête, le lien du menu mobile et celui du pied de page sont retirés (en-tête repris à l'identique de `main`). `/connexion`, `/espace` et `/admin` restent accessibles par URL directe, en `noindex` (métadonnées et en-tête `X-Robots-Tag`), interdites dans `robots.txt` et absentes du sitemap.
- **Manifeste PWA** : `src/app/manifest.ts` le déclarait sur toutes les pages, site public compris (Chrome pouvait proposer d'installer l'application et ouvrir `/espace`). Il devient le fichier statique `public/manifest.webmanifest`, déclaré seulement par les layouts `/connexion`, `/espace` et `/admin`.
- **Redirection après connexion** : `safeNext` (connexion, `/auth/confirm`, `/auth/callback`) acceptait `/\exemple.com`, que les navigateurs lisent comme `//exemple.com` : redirection ouverte. Un seul contrôle partagé (`src/lib/safe-next.ts`) résout l'adresse et refuse tout autre domaine. Une personne déjà connectée qui ouvre `/connexion?next=…` est aussi renvoyée vers `next`.

## Base et formulaire de contact avant la mise en production (2026-12-20)

- **Données de démo** : sauvegarde complète hors Git (`../sauvegardes/supabase-demo-2026-12-20/`, tables, comptes, fichiers), test des écritures interdites avec le compte client de démo dans une transaction annulée (42 tentatives, toutes bloquées), puis `seed:purge`. Restent : la ressource et les 6 modèles d'exercices hors démo.
- **Une seule adresse de contact** : `NEXT_PUBLIC_CONTACT_EMAIL` (repli : `amandine.novalien@gmail.com`) sert à la réception des demandes, au « Répondre à » de tous les e-mails et à l'affichage sur le site. `contact@novalien.fr` ne reçoit pas encore : il n'est utilisé que comme expéditeur (`Nova Lien <contact@novalien.fr>`, l'expéditeur « Amandine · Nova Lien » disparaît) et n'est affiché nulle part.
- **Formulaire de contact** : la demande est enregistrée en base si elle répond (5 secondes au plus, jamais bloquant). L'e-mail à Amandine fait foi : s'il échoue, le visiteur voit une erreur. La confirmation au visiteur part en parallèle, « Répondre à » Amandine ; son échec ne bloque pas.
- **Anti-spam** sans service tiers ni case à cocher : champ piège invisible, délai minimal de 3 secondes, 5 demandes par IP sur 10 minutes (mémoire de l'instance, au mieux). Un robot détecté reçoit « OK » sans que rien ne soit enregistré ni envoyé.
