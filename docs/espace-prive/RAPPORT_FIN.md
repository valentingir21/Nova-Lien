# RAPPORT DE FIN DE MISSION : NOVA LIEN

> **Mise à jour du 28 novembre 2026** : la rubrique « Mes exercices » remplace les devoirs cochés dans les comptes rendus. Tout est détaillé dans [`RAPPORT_EXERCICES.md`](RAPPORT_EXERCICES.md). Les points ci-dessous qui ont changé sont annotés.

> **Hébergement des données** : le projet Supabase « NovaLien » est bien en **région UE (eu-west-1, Irlande)**. Rien à signaler.

---

## 1. Ce qui est fait

### Branches (rien n'a été poussé ni mergé sur `main`)
| Branche | Contenu | Dernier commit |
|---|---|---|
| `modifs-site` | Annexe A + passes globales + corrections techniques | `d8a74ca` |
| `espace-prive` | Créée depuis `modifs-site`, tout l'espace privé | voir `git log espace-prive` (dernier : rapport de fin) |

Les deux branches sont poussées sur `origin` : Vercel a dû générer une preview pour chacune.

### Phase 1 : site public (`modifs-site`)
- Toutes les modifications de l'Annexe A : Accueil, À propos (nouvelle carte **Mila**, Hasko, Laska, Tango, objectif, vision, parcours avec Chloé Fesch), Services (forfaits **238 € / 360 € / 425 €**, réductions -5 / -10 / -15 %, paiement, plus aucune mention d'acompte), FAQ, Contact (encadré de questions supprimé).
- Passes globales :
  - vouvoiement partout ;
  - plus aucun « dog parent » ;
  - **zéro tiret cadratin ou demi-cadratin** dans `src/`, titres de pages compris.
- « Éducatrice canin » dans tout le texte visible. « Éducatrice canine » est conservé dans `<title>`, meta description et Open Graph, pour le SEO.
- Domaine `novalien.fr` centralisé dans `src/lib/site.ts` (`SITE_URL`, `EMAIL_FROM`…).
  - `metadataBase` corrigé (il pointait sur `nova-lien.fr`).
  - Sitemap et robots sont désormais générés (`src/app/sitemap.ts`, `src/app/robots.ts`) : `/tarifs` retiré, `/espace`, `/admin`, `/connexion` et `/auth` en `Disallow`.
- Sécurité : les saisies du formulaire de contact sont maintenant échappées avant d'être insérées dans les e-mails.

### Phase 2 : fondations
- **6 migrations** dans `supabase/migrations/`, **déjà appliquées** sur le projet distant (`npx supabase db push`) :
  - 24 tables ;
  - RLS activée partout ;
  - triggers `updated_at` / `updated_by` ;
  - audit champ par champ ;
  - 3 buckets privés et leurs policies Storage ;
  - RPC sécurisées.
- **Tests de RLS** (`npm run test:rls`, 19 tests) : ils prouvent, avec de vrais comptes, que :
  - le client A ne lit pas le dossier de B, même en ciblant son id ;
  - aucune note privée n'est lisible par un client ;
  - les brouillons sont invisibles en base ;
  - un client ne peut ni écrire chez un autre, ni cocher un jour futur, ni s'auto-publier un avis ;
  - le Storage est isolé ;
  - le visiteur anonyme n'a accès à rien.
- **Auth complète** :
  - connexion par mot de passe ou par lien e-mail ;
  - mot de passe oublié ;
  - définition du mot de passe après invitation ;
  - première connexion en 3 étapes (consentement RGPD horodaté et versionné, préférences, découverte) ;
  - déconnexion ;
  - `proxy.ts` (Next 16) ;
  - garde de rôle vérifiée dans chaque layout et chaque Server Action.
- **Configuration Supabase Auth poussée** :
  - URL du site `https://novalien.fr` ;
  - URLs de redirection localhost, novalien.fr et novalien.vercel.app ;
  - **inscription publique désactivée** ;
  - mot de passe de 10 caractères minimum, lettres et chiffres.
- **Autosave générique** :
  - debounce, sauvegarde au blur ;
  - indicateur « Enregistrement… / Enregistré / Erreur, réessayer » ;
  - reprise hors ligne ;
  - mention « Modifié par X, le … ».
- **Kit UI** : cartes, boutons, badges, sections repliables, champs, curseurs, pastilles, upload, états vides, skeletons, toasts, visionneuse.

### Phase 3 : espace administratrice (`/admin`)
- **Tableau de bord** :
  - séances du jour et de la semaine ;
  - comptes rendus « À rédiger » (séances passées sans compte rendu, brouillons) ;
  - retours non lus ;
  - rendez-vous à confirmer ;
  - invitations en attente ;
  - alerte si des e-mails n'ont pas pu partir.
- **Dossiers** :
  - cartes avec photo du chien, statut et progression du forfait ;
  - recherche instantanée (client, chien, téléphone ; index trigram et pagination « Charger plus ») ;
  - filtres Actifs / En attente d'invitation / Archivés / Tous.
- **Assistant de création** : propriétaire, chien, photo prise directement au téléphone si besoin.
- **Fiche du duo** :
  - sections A à E repliables, en autosave ;
  - vrai tableau éditable des problématiques ;
  - objectifs co-rédigés avec le client ;
  - **notes privées** dans un encadré violet à cadenas, avec le rappel RGPD sur le droit d'accès ;
  - onglets Forfaits, Rendez-vous, Comptes rendus, Photos et vidéos, **Historique** (qui, quoi, quand, avant → après).
  - Boutons : Inviter / Renvoyer l'invitation, **Voir comme le client**, PDF, Export, Archiver, suppression RGPD avec double confirmation.
- **Éditeur de compte rendu** :
  - ouvert depuis un rendez-vous réalisé, en-tête prérempli (n° x/y calculé depuis le forfait) ;
  - toutes les sections de l'Annexe B §4, chacune avec « Insérer une phrase type » ;
  - devoirs ajoutés en un clic depuis les modèles, puis modifiables ;
  - fiche liée, « Et si ça bloque », prochain rendez-vous ;
  - médias de la séance ;
  - petites victoires ajoutées à la frise ;
  - notes privées de séance ;
  - Brouillon / Publier ;
  - aperçu « comme le client », export PDF ;
  - lecture du retour du client.
- **Calendrier global** (semaine, tous clients) et création de rendez-vous avec les **lieux enregistrés**, le matériel et les consignes.
- **Ressources** :
  - PDF, vidéo, image, lien YouTube ou Vimeo ;
  - thème ;
  - visibilité « tous les clients » ou « certains duos » ;
  - attribution aux duos ;
  - fiche « Pourquoi ça ne fonctionne pas ? ».
- **Modèles** : exercices, et phrases types par section.
- **Lieux**, **Témoignages** (validation), **Réglages** :
  - conditions d'annulation, TVA, rappels, adresse de notification, lien Google ;
  - inscription libre, durée de conservation, **dossiers à purger** ;
  - **journal des e-mails**.
- **Ajout rapide** (pensé téléphone) :
  - duos vus aujourd'hui en premier ;
  - rattachement à la séance du jour, à la fiche du duo ou à la bibliothèque ;
  - appareil photo direct.

### Phase 4 : espace client (`/espace`)
- **Accueil** (maquette, en plus riche) :
  - grande photo du chien, « Bienvenue, Camille ! / L'espace de Nala 🐾 » ;
  - cartes « Prochain rendez-vous » et « Dernier compte rendu », plus le bouton **Je confirme** ;
  - **Mes exercices du moment**, avec la coche du jour (une empreinte de patte se pose) et les 7 derniers jours ;
  - **ma semaine avec Nala** et la série de jours, avec des messages bienveillants ;
  - progression du forfait ;
  - dernière petite victoire ;
  - invitation à remplir son retour ;
  - les 6 cartes « Votre espace ».
- **Mon duo** : photo en grand, carte d'identité et fiche propriétaire en lecture seule, problématiques en cartes avec une jauge douce de charge mentale.
- **Rendez-vous** :
  - prochain rendez-vous mis en avant (lieu, itinéraire GPS, matériel, consignes) ;
  - conditions d'annulation ;
  - **Je confirme** ;
  - **.ics** et Google Agenda ;
  - calendrier du mois et liste.
- **Mes séances** :
  - carnet sur papier crème, sections à icônes fines ;
  - devoirs en lecture seule, avec le bouton « Les faire dans Mes exercices » (les coches ont rejoint la rubrique « Mes exercices », voir `RAPPORT_EXERCICES.md`) ;
  - fiches liées ;
  - **Mon retour** (curseur 1 à 10, textes, photos et vidéos depuis le téléphone, envoi à Amandine) ;
  - PDF.
- **Nos objectifs** : section D éditable par le client, plus **carnet de progression** en frise (début, séances, objectifs travaillés, petites victoires).
- **Mon forfait** : anneau de progression, montant, paiement, mention TVA, forfaits passés.
- **Mes ressources** : recherche, filtres par thème, « Liées à mes devoirs » en avant, aperçu PDF et vidéo intégré.
- **Mon compte** : notifications (SMS grisé « bientôt disponible »), mot de passe, avis (et lien Google), export de mes données, PDF de la fiche, demande de suppression.
- **Multi-chiens** : sélecteur de duo dans l'en-tête si le client a plusieurs chiens.
- Navigation par onglets en bas sur mobile, barre latérale sur ordinateur ; transitions douces ; skeletons ; `prefers-reduced-motion` respecté.

### Phase 5 : notifications, PDF, historique, témoignages
- `sendNotification(channel, …)` avec 7 e-mails NOVA LIEN :
  - invitation ;
  - compte rendu publié ;
  - rendez-vous à confirmer ;
  - **rappel J-2** ;
  - confirmation reçue (vers Amandine) ;
  - retour client (vers Amandine) ;
  - nouvel avis, demande de suppression.
- Les préférences du client sont respectées. Sans clé Resend : statut « non envoyé », journalisé et affiché côté admin.
- **Cron quotidien** (`vercel.json`, 7 h UTC) protégé par `CRON_SECRET`, sans doublon.
- **PDF** : compte rendu et fiche du duo, version client (sans notes privées) et version admin.
- **Témoignages** : affichés sur l'accueil du site **uniquement s'il y en a au moins un publié**.

### Phase 6 : RGPD, PWA, finitions
- `/confidentialite` réécrite : responsable, finalités, catégories, bases légales, sous-traitants et localisation, durées, droits, CNIL.
- Registre : `docs/espace-prive/RGPD.md`.
- PWA : manifest, icônes, couleur de thème, `standalone`, page hors ligne, service worker sans aucune donnée privée en cache.
- Accessibilité :
  - focus visibles ;
  - labels sur tous les champs ;
  - zones tactiles ≥ 44 px ;
  - `aria-live` sur les sauvegardes ;
  - navigation au clavier.

### Tests et qualité
| Commande | Résultat |
|---|---|
| `npm run build` | OK (pages publiques toujours statiques) |
| `npx tsc --noEmit` | OK |
| `npm run lint` | 0 erreur (1 avertissement préexistant dans `ContactForm`) |
| `npm test` | 46 tests unitaires : numéros de séance, forfaits, séries (avec pauses), jalons, checklist du jour, file hors ligne, fuseau Paris, .ics, montants |
| `npm run test:rls` | 28 tests d'isolation sur le vrai projet (dont 9 pour « Mes exercices ») |
| `npm run test:e2e` | 13 parcours sur mobile : isolation, coche, confirmation, retour client, publication, invitation + première connexion, et 7 parcours « Mes exercices » |

Ces 6 parcours e2e passent. Ils ont d'ailleurs révélé et fait corriger un bug : l'étape « notifications » de la première connexion était sautée.

Les débordements horizontaux préexistants sur mobile (À propos, Services, Contact, et à 320 px l'accueil et la FAQ) ont été corrigés sur `modifs-site` (`abbc0cf`) : plus aucun débordement de 320 à 414 px sur les 8 pages publiques, et le rendu desktop est identique au pixel près (comparaison avant/après à 1024 et 1440 px). Des captures ont été vérifiées à 375 px et 1440 px. Les pages publiques sont inchangées hors modifications demandées, à l'exception d'une petite icône « Espace client » dans la nav (et d'un lien dans le menu mobile et le footer).

---

## 2. Ce que vous devez faire, pas à pas

### a. Base de données
Rien à appliquer : les 6 migrations sont déjà en place sur le projet `zypohqsqptufvqxrmiom`.
- Pour une future modification : `npm run db:push` puis `npm run db:types`.

### b. Variables d'environnement Vercel (Production et Preview)
| Nom | Valeur |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | l'URL du projet |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` (**jamais** côté client) |
| `RESEND_API_KEY` | la vraie clé `re_…` (dès qu'elle existe) |
| `ADMIN_EMAILS` | ex. `amandine@…,valentin@…` |
| `NEXT_PUBLIC_APP_URL` | **Production uniquement** : `https://novalien.fr` (laisser vide en Preview : l'URL de preview est utilisée automatiquement) |
| `CRON_SECRET` | une longue chaîne aléatoire (`openssl rand -hex 24`). Celle de `.env.local` a été générée cette nuit |
| `VIDEO_MAX_MB` | `50` (plan gratuit Supabase) |

Les noms ont changé : les anciennes `NEXT_PUBLIC_SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY` sont devenues `…_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY`. `.env.local` a été mis à jour, et `.env.example` est commité, sans valeurs.

### c. Supabase Auth (tableau de bord)
- Déjà poussé : `site_url`, redirections, inscription fermée, règles de mot de passe.
- **À ajouter** dans Authentication > URL Configuration : l'URL des previews Vercel de **votre équipe**, par exemple `https://nova-lien-*-<votre-equipe>.vercel.app/**`.
  - Je n'ai volontairement pas mis `*.vercel.app` : n'importe qui pourrait détourner un lien de réinitialisation.
- **SMTP via Resend**, nécessaire pour les e-mails Auth (mot de passe oublié, lien de connexion) envoyés à de vrais clients. Le SMTP par défaut de Supabase n'envoie qu'aux membres de votre équipe Supabase.
  1. Authentication > Emails > SMTP Settings :
     - hôte `smtp.resend.com`, port `465` ;
     - utilisateur `resend`, mot de passe = la clé Resend ;
     - expéditeur `contact@novalien.fr`, nom `NOVA LIEN`.
  2. Dans `supabase/config.jsonc`, décommentez le bloc « Gabarits NOVA LIEN » (section `auth.email.template`).
  3. Lancez `npx supabase config push`. Les 4 gabarits aux couleurs de NOVA LIEN sont prêts dans `supabase/templates/`.

### d. Resend
1. Créez le compte et ajoutez le domaine `novalien.fr`, en **région UE** si proposée.
2. Ajoutez les enregistrements DNS (SPF, DKIM, éventuellement DMARC) chez le registrar.
3. Créez une clé API et collez-la dans `RESEND_API_KEY` sur Vercel et dans `.env.local`.
4. Le formulaire de contact du site commencera aussi à envoyer réellement les e-mails.

### e. Comptes administratrice
1. Ajoutez les e-mails dans `ADMIN_EMAILS` (Vercel et `.env.local`).
2. `npm run admin:create -- amandine@exemple.fr "Amandine"` : crée le compte, l'invite et le passe en administratrice. Idem pour vous si besoin.
3. Un e-mail présent dans `ADMIN_EMAILS` est aussi promu automatiquement à sa première connexion.

### f. Avant la vraie mise en service
1. `npm run seed:purge` : supprime **toutes** les données de démo (clients, chiens, fichiers, comptes `@demo.novalien.fr`, ressources et modèles de démo).
   - Le lieu « Terrain clos chez Valérie » de la démo est aussi supprimé : recréez-le dans Admin > Lieux.
2. Les crons : rien à faire, `vercel.json` les déclare (rappels J-2 une fois par jour, et « Mes exercices » toutes les 15 minutes, ce qui demande le plan **Pro**). Vérifiez dans Vercel > Settings > Cron Jobs après le déploiement.
3. Région des fonctions : `cdg1` (Paris) est déclarée dans `vercel.json`. Le plan Hobby autorise une région au choix : rien d'autre à faire.

### g. Merger proprement dans `main`
1. Ouvrez une PR `modifs-site` → `main`. Relisez la preview, faites valider par Amandine, puis mergez.
2. Ajoutez les variables d'environnement (b) **avant** de merger l'espace privé (sinon le build reste vert, mais l'espace ne fonctionnera pas).
3. Ouvrez une PR `espace-prive` → `main`. `espace-prive` contient déjà `modifs-site` : après le premier merge, la PR ne montrera que l'espace privé.
4. Testez la preview avec les comptes de démo, lancez `npm run seed:purge`, puis mergez.

---

## 3. Comptes de test et données de démo
Mot de passe commun : **`NovaLien-demo-2026`**
| Compte | Rôle | Particularités |
|---|---|---|
| `admin-demo@demo.novalien.fr` | Administratrice | |
| `camille@demo.novalien.fr` | Cliente, **Nala** | 1 bilan, forfait 5 séances, 2 comptes rendus publiés, 1 brouillon, devoirs cochés (série en cours), 1 retour, 2 victoires, rendez-vous à confirmer dans 5 jours, avis en attente |
| `julien@demo.novalien.fr` | Client, **Oslo** | Première connexion à faire (écran de bienvenue), 1 compte rendu publié, 1 brouillon et une note privée « piège » pour les tests d'isolation |

- Commandes : `npm run seed:demo` (recrée tout), `npm run seed:purge` (supprime tout).
- La photo de Nala et celle d'Oslo sont des photos de démonstration reprises du site.

---

## 4. Photos et contenus à fournir par Amandine
| Photo | Emplacement actuel (placeholder) | Fichier conseillé |
|---|---|---|
| Portrait d'Amandine **avec Mila** | À propos, en haut à droite | `public/amandine-mila.jpg`, portrait, 1200 × 1400 px environ, JPG |
| **Mila** | À propos, carte Mila | `public/mila.png` (PNG détouré comme Hasko et Laska) ou JPG carré 1000 px |
| **Tango** | À propos, carte Tango | `public/tango.png`, même format |
| **Collaboration avec Valérie** (terrain) | Services, sous « Trois lieux » | `public/collab-valerie.jpg`, paysage 1600 × 800 px |

Pour l'espace privé :
- ses premières **fiches PDF** et vidéos ;
- ses **phrases types** et **modèles d'exercices** (ceux de la démo seront purgés) ;
- ses **lieux** ;
- le lien de sa **fiche Google**.

---

## 5. À valider par Amandine
1. **« Éducatrice canin »** appliqué partout dans le texte visible. Valérie reste « éducatrice canine » (c'est son titre à elle) : faut-il l'harmoniser ?
2. **À propos, principes** : « Ceux de votre chien… et de vous. » Proposition : « Ceux de votre chien… et les vôtres. »
3. **À propos, Origines** : le titre dit toujours « Trois chiens. Trois graines plantées. » et « trois compagnons », alors qu'il y a désormais 4 cartes avec Mila. Proposition : « Quatre chiens. Un même fil. » ou « Trois graines… et une évidence. »
4. **Hasko** : l'accroche et le libellé de l'encadré disent tous deux « Le premier déclic ». Proposition de libellé d'encadré : « Ce qu'il m'a appris ».
5. **Laska** : l'encadré est mis en forme « La réalité » (petit libellé) + texte commençant par une majuscule. Est-ce que ça convient ?
6. **Passage à l'acte** : « Des personnes se sont senties seules, dépassées » (accord au féminin corrigé, nécessaire avec « personnes »).
7. **Conditions d'annulation** : texte provisoire (48 h, séance décomptée sauf force majeure), modifiable dans Admin > Réglages.
8. **Durée de conservation** : 3 ans après la fin de l'accompagnement (réglable).
9. **Mention TVA** : « TVA non applicable, art. 293 B du CGI » activée par défaut.
10. **Forfaits** : les nouveaux prix correspondent exactement à 50 € la séance moins 5 / 10 / 15 % (237,50 € arrondi à 238 €). Aucun écart.
11. Textes de l'espace privé (vouvoiement, ton chaleureux) : par exemple « Bienvenue, Camille ! », « Mes exercices du moment », « Et la suite s'écrit ensemble… ». À relire par Amandine.

---

## 6. Limites connues et idées pour la suite
- **Inscription libre** : le réglage `allow_self_signup` existe (Admin > Réglages) et l'inscription Supabase est fermée. Le parcours d'inscription autonome (page et création automatique du dossier) **n'est pas développé** : à faire le jour où ce sera ouvert, sans refonte du schéma.
- **SMS** : canal prévu dans `sendNotification` et dans les préférences (grisé). Il reste à brancher un fournisseur (Brevo, Twilio…).
- **Vidéos** : 50 Mo maximum par fichier (plan gratuit Supabase). Au-delà, utiliser un lien YouTube non répertorié ou Vimeo, ce qui est déjà prévu dans l'interface. Passer à Supabase Pro relèverait la limite.
- **Coche hors connexion** : résolu. Les coches et ressentis de « Mes exercices » sont mis en file d'attente et synchronisés au retour du réseau.
- **Date et heure d'un rendez-vous existant** : modifiables via une action serveur déjà écrite (`updateAppointmentWhen`), mais l'interface admin propose seulement de recréer le rendez-vous. Petit ajout d'interface à prévoir (glisser-déposer dans le calendrier, par exemple).
- **PDF** : le pied de page n'apparaît pas encore à l'extraction de texte (rendu à vérifier).
- **Performances RLS** : l'advisor Supabase signale des « multiple permissive policies » (admin + client sur la même table). Sans effet à cette échelle. À fusionner si le nombre de dossiers explose.
- **Idées** :
  - paiement en ligne (Stripe ou SumUp) depuis « Mon forfait » ;
  - statistiques de progression pour Amandine ;
  - signature électronique des conditions.

---

## 7. Coûts à prévoir
| Service | Gratuit | Quand passer payant |
|---|---|---|
| **Supabase** | Free : 500 Mo de base, 1 Go de fichiers, 50 Mo par fichier. **Le projet est mis en pause après 7 jours sans activité** | **Pro, 25 $/mois** dès la mise en service réelle (pas de mise en pause, 8 Go de base, 100 Go de fichiers, sauvegardes quotidiennes). Fichiers au-delà : environ 0,021 $/Go/mois |
| **Resend** | 3 000 e-mails/mois, 100/jour | Largement suffisant : environ 30 clients actifs, c'est 200 à 400 e-mails/mois. Pro 20 $/mois au-delà |
| **Vercel** | Hobby gratuit, mais **réservé à un usage non commercial** | Pro, 20 $/mois : recommandé pour une activité professionnelle |
| **Stockage vidéo** | Liens YouTube non répertoriés ou Vimeo : gratuits | 100 vidéos de 40 Mo font 4 Go, inclus dans Supabase Pro |

**Estimation réaliste en production : 45 à 65 € par mois**, soit Supabase Pro + Vercel Pro (+ Resend gratuit). Avec moins de 30 clients, on peut rester provisoirement sur Supabase Free, à condition que l'espace soit utilisé chaque semaine.
