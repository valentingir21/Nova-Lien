# RAPPORT : rubrique « Mes exercices »

Branche `espace-prive`, mission du 28 novembre 2026. Rien n'a été poussé ni mergé sur `main`.

**En une phrase** : les exercices quittent les comptes rendus pour devenir l'outil du quotidien. Il y a une checklist du jour, un mode « Je m'entraîne » pensé pour le téléphone, une fiche complète par exercice avec échelle de niveaux, un lien avec Amandine entre les séances, des rappels et un fonctionnement hors ligne. Côté Amandine : une bibliothèque de modèles, un suivi d'assiduité par duo et un résumé automatique « Depuis la dernière séance ».

| Vérification | Résultat |
|---|---|
| `npx tsc --noEmit` | OK |
| `npm run lint` | 0 erreur (1 avertissement préexistant dans `ContactForm`) |
| `npm run build` | OK, pages publiques toujours statiques |
| `npm test` | **46** tests unitaires (dont 27 nouveaux) |
| `npm run test:rls` | **28** tests sur le vrai projet (dont 9 nouveaux) |
| `npm run test:e2e` | **13** parcours mobiles (dont 7 nouveaux) |
| Débordement horizontal | aucun à 320, 375 et 414 px (accueil, Mes exercices, fiche, compte rendu, Mon compte) ; admin vérifié à 412 px |

---

## 1. Ce qui est fait

### Côté client

**« Aujourd'hui »** (`/espace/exercices`)
- En-tête : date, photo du chien, « Votre programme avec Nala ».
- Anneau doux « 1/3 moments », sans pourcentage.
- Une grande carte par exercice : niveau, fréquence, durée, matériel en icônes, cases empreinte de 52 px, bouton **Je m'entraîne**.
- Les exercices faits se replient avec une coche, après ceux qui restent à faire.
- Quand tout est fait : l'empreinte se pose avec un léger halo, et une phrase d'encouragement s'affiche (elle change chaque jour).

| Aujourd'hui | Situations, semaine, organisation |
|---|---|
| ![Aujourd'hui](captures/exercices-1-aujourdhui.png) | ![Situations et semaine](captures/exercices-2-situation-semaine.png) |

**Quatre types de fréquence**
- *X fois par jour* : créneaux « 1 sur 2 ».
- *X fois par semaine* : le client choisit ses jours, et l'objectif s'affiche (« 2 sur 3 »).
- *À chaque balade* : « Fait lors de la balade ».
- *En situation* : section à part « À appliquer quand la situation se présente », avec « J'ai pu l'appliquer », un compteur et le ressenti.

**Mode « Je m'entraîne »** : plein écran, une main libre.
- *Avant* : objectif, matériel à cocher, conseils de mise en place.
- *Pendant* : démonstration (vidéo ou photos), puis une étape par écran avec gros boutons Précédent et Suivant. Le minuteur continue d'une étape à l'autre et vibre à la fin. L'écran reste allumé (Wake Lock).
- *Rappels* : « C'est réussi quand… » et « Arrêtez et reprenez plus tard si… ».
- *Après* : coche automatique, ressenti en un geste (Facile, Mitigé, Difficile, illustrés par la météo), note, « Fait par », photo ou vidéo facultatives.

| Avant | Une étape |
|---|---|
| ![Mode guidé, avant](captures/exercices-4-guide-avant.png) | ![Mode guidé, étape](captures/exercices-5-guide-etape.png) |

**La fiche** (`/espace/exercices/[id]`) contient :
- la consigne d'Amandine, l'objectif et le **pourquoi** ;
- les médias et le PDF ;
- les étapes, les critères de réussite, les erreurs fréquentes et les signaux de stress ;
- l'**échelle des niveaux en frise verticale** (franchis, en cours avec « Quand passer au suivant » et « Quand revenir en arrière », à venir) ;
- les variantes plus facile et plus difficile ;
- l'historique : cette semaine, heatmap de 6 semaines, ressentis semaine après semaine, notes, « Nala s'entraîne avec Camille, Léo, Thomas » (par ordre alphabétique, sans classement) ;
- l'origine (« Donné lors de la séance 2/5 du 21 novembre ») et les étapes franchies.

| Haut de fiche | Niveaux | Historique | Échanges |
|---|---|---|---|
| ![Fiche](captures/exercices-6-fiche.png) | ![Niveaux](captures/exercices-7-fiche-niveaux.png) | ![Historique](captures/exercices-8-fiche-historique.png) | ![Échanges](captures/exercices-9-fiche-echanges.png) |

**Le lien avec Amandine**
- **Ça bloque** : la fiche « Pourquoi ça ne fonctionne pas ? » s'affiche d'abord, puis le formulaire (texte, et photo ou vidéo).
- **Montrer à Amandine** : courte vidéo d'une tentative.
- **Je pense qu'on est prêts pour le niveau suivant** : c'est Amandine qui valide.
- Statuts visibles : Envoyé, Lu, Réponse d'Amandine, Niveau validé.
- Le délai de réponse est affiché, ce n'est pas un chat.

**Gamification douce**
- Semaine en douceur, avec la légende « 6 jours sur 6 cette semaine ».
- Série bienveillante. Si elle s'arrête : « On reprend quand vous voulez ».
- **Mettre en pause**, avec dates et motif : la série est préservée, il n'y a pas de rappel ces jours-là, et Amandine le voit.
- Jalons automatiques : premier exercice, première semaine complète, 10 jours sur un exercice, premier « Facile » après des « Difficile ».
- Passages de niveau mis en avant.
- Bilan du dimanche, repris le lundi.
- Section repliée **Exercices terminés**, avec le niveau atteint et l'historique complet.

**Ailleurs dans l'espace**
- **Navigation** : « Mes exercices » juste après Accueil. Sur mobile, c'est l'onglet central mis en valeur, avec une pastille discrète s'il reste quelque chose aujourd'hui.
- **Compte rendu** : « La prochaine étape » est en lecture seule, avec le bouton « Les faire dans Mes exercices ». Il n'y a plus aucune case à cocher.
- **Accueil** :
  - coche du jour directement, et « Tout voir » ;
  - légende des points (« x jours sur y cette semaine ») ;
  - un seul appel au retour de séance ;
  - carte « Mes exercices » ajoutée à « Votre espace ».

![Accueil](captures/exercices-3-accueil.png)

**Rappels et hors connexion**
- **Rappels** (« Mon compte ») :
  - à l'heure et les jours choisis ;
  - par notification sur le téléphone et/ou par e-mail ;
  - bouton « M'envoyer un essai » et « Couper sur cet appareil ».
- **Hors connexion** :
  - coches et ressentis mis en file d'attente (IndexedDB), envoyés au retour du réseau ;
  - indicateur « En attente de synchronisation » ;
  - aucun doublon possible.

### Côté Amandine

- **Bibliothèque** (`/admin/modeles`) : recherche, filtres par catégorie et par statut.
- **Éditeur de modèle**, en sauvegarde automatique :
  - l'essentiel, fréquence et durée par défaut ;
  - matériel et mise en place, étapes ordonnées ;
  - réussite et vigilance, échelle de niveaux, variantes ;
  - médias réutilisables (pris dans Ressources) ;
  - **aperçu « comme le client le verra »** en cadre téléphone ;
  - publication, duplication, suppression.
- **5 modèles « exemple à adapter »**, complets avec niveaux et étapes.

![Éditeur de modèle](captures/exercices-12-admin-editeur-modele.png)

- **Assigner** : depuis l'éditeur de compte rendu (comme avant), ou directement depuis l'onglet **Exercices** du dossier, à tout moment.
- **Personnaliser pour ce duo** : consigne, niveau de départ, fréquence, durée, date de fin.
- **Ajuster** : changer le niveau, mettre en pause, clôturer, réactiver. Chaque changement est historisé.
- **Onglet Exercices du dossier** :
  - assiduité sur 8 semaines (heatmap et jours par semaine) ;
  - ressentis, notes, qui a pratiqué, pauses ;
  - fil des échanges avec réponse en ligne et **validation du niveau en un clic**, qui crée le jalon chez le client ;
  - membres du foyer (« Fait par »).

| Échanges (mobile) | Assiduité (ordinateur) |
|---|---|
| ![Échanges](captures/exercices-10-admin-echanges.png) | ![Assiduité](captures/exercices-14-admin-assiduite.png) |

- **Tableau de bord**, section « Entre les séances » :
  - Blocages signalés ;
  - Demandes de passage de niveau ;
  - Nouvelles vidéos clients ;
  - Sans entraînement depuis 7 jours, hors pauses, avec « Peut-être un petit message ? ».

![Tableau de bord](captures/exercices-11-admin-tableau-de-bord.png)

- **« Depuis la dernière séance »** : panneau de l'éditeur de compte rendu, invisible pour le client.
  - Il reprend l'assiduité par exercice, les ressentis, les notes, les blocages, les vidéos, les demandes de niveau et les pauses.
  - **Insérer le résumé** l'ajoute dans la section choisie, où il reste modifiable.

![Depuis la dernière séance](captures/exercices-13-admin-depuis-derniere-seance.png)

- **Notifications** : un récapitulatif quotidien (19 h par défaut, réglable) plus un e-mail immédiat pour un blocage. Jamais un e-mail par coche. Tout se règle dans Réglages > Mes exercices.

### Données et sécurité
- **Migration** `supabase/migrations/20261128100000_exercises.sql`, **déjà appliquée** sur le projet lié.
- **13 nouvelles tables**, RLS sur toutes :
  - `exercise_templates`, `exercise_template_levels`, `exercise_template_steps`, `exercise_template_media` ;
  - `duo_exercises`, `duo_exercise_changes`, `exercise_day_plans`, `exercise_logs` ;
  - `exercise_threads`, `exercise_messages`, `duo_pauses` ;
  - `reminder_preferences`, `push_subscriptions`.
- Les jalons acceptent le type `level`.
- **Reprise des données sans perte** : 4 devoirs et 16 coches repris avec leurs identifiants, puis `homework` et `homework_checks` supprimées.
- **Tests RLS** : ils prouvent que :
  - A ne voit rien de B ;
  - le client ne peut changer ni un niveau, ni une consigne, ni un statut ;
  - il ne voit pas les modèles en brouillon et ne modifie aucun modèle ;
  - une coche rejouée est idempotente ;
  - une coche ne peut pas être déplacée ;
  - un échange ne peut pas être clos ni validé par le client ;
  - l'historique est réservé à l'admin ;
  - le Storage des vidéos est isolé.
- **Médias clients** dans `media/{duo}/exercises/` : bucket privé, URLs signées, limite `VIDEO_MAX_MB`. EXIF des photos supprimé dans le navigateur.
- **Export RGPD**, page Confidentialité et registre `RGPD.md` mis à jour (traitement 4).

---

## 2. Ce que vous devez faire vous-même

### a. Variables d'environnement à ajouter sur Vercel (Production et Preview)
Elles sont déjà générées dans `.env.local` (copiez les valeurs depuis ce fichier) et listées sans valeur dans `.env.example`.

| Nom | Valeur | Remarque |
|---|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | celle de `.env.local` | publique, utilisée par le navigateur |
| `VAPID_PRIVATE_KEY` | celle de `.env.local` | **secrète**, jamais côté client |
| `VAPID_SUBJECT` | `mailto:contact@novalien.fr` | contact technique transmis aux services push |

- Gardez **la même paire** en Production et en Preview, et ne la changez plus : changer les clés invalide tous les abonnements existants, et les clients devraient réactiver les notifications.
- Sans ces variables, rien ne casse : les rappels push sont journalisés « non envoyés ».

### b. Cron
- Rien à configurer : `vercel.json` déclare `/api/cron/exercises` toutes les 15 minutes (plan **Pro**, vérifié dans la documentation Vercel) en plus du rappel J-2 quotidien.
- Après déploiement, vérifiez qu'ils apparaissent dans Vercel > Settings > Cron Jobs.
- `CRON_SECRET` doit être défini (c'est déjà le cas).
- Vercel signale que les Cron Jobs migreront un jour vers « Schedules » : à surveiller, sans action aujourd'hui.

### c. Tester les notifications push sur iPhone
1. iPhone sous **iOS 16.4 ou plus récent**.
2. Ouvrez l'URL de la preview (ou `https://novalien.fr`) dans **Safari**, connectez-vous (par exemple `camille@demo.novalien.fr`).
3. Bouton **Partager**, puis **Sur l'écran d'accueil**, puis Ajouter.
4. Ouvrez **NOVA LIEN depuis l'icône** : les notifications web n'existent pas dans Safari « normal ».
5. **Mon compte > Rappel d'entraînement** : cochez « Me rappeler », choisissez « Une notification sur mon téléphone », puis **Activer les notifications** et autorisez.
6. **M'envoyer un essai** : la notification doit arriver dans les secondes qui suivent. Touchez-la, elle ouvre « Mes exercices ».
7. Pour tester le vrai rappel : choisissez l'heure du prochain quart d'heure, en laissant un exercice non coché. Il n'y a pas de rappel les jours de pause ni quand tout est fait.

Sur Android (Chrome) et sur ordinateur, les notifications fonctionnent aussi depuis le navigateur, sans installation.

### d. Avant la mise en service
- `npm run seed:purge` supprime les données de démo mais **garde les 5 modèles « exemple à adapter »**, pour qu'Amandine s'en inspire. `npm run seed:purge -- --examples` les supprime aussi.
- Amandine doit réécrire ou dupliquer les exemples avec son vrai contenu, et ajouter ses vidéos dans **Ressources** avant de les cocher dans les modèles.

---

## 3. Décisions prises, et points à valider par Amandine

Toutes les décisions sont détaillées dans `DECISIONS.md`, section « Rubrique Mes exercices ». Les principales :
- **Un modèle, plusieurs duos** : modifier un modèle met à jour les étapes, les niveaux et les médias chez tous les duos concernés. La consigne, le niveau et la fréquence restent propres à chaque duo.
- **« X fois par semaine »** ne compte dans l'anneau que les jours choisis par le client. Sans jours choisis, l'exercice est proposé sans pression.
- **La pause vaut pour tout le duo** (déclarée par le client). Amandine peut, elle, mettre un seul exercice en pause.
- **À la publication d'un compte rendu**, l'ancienne version d'un même exercice est clôturée automatiquement (historique conservé).
- **Rappels** : par quart d'heure, de 7 h à 22 h, au plus un par jour.
- **Hors ligne** : fonctionne une fois la page ouverte (le service worker ne garde toujours aucune donnée privée en cache).

**À valider par Amandine**
1. **Phrases d'encouragement** (14, dans `src/lib/domain/exercises.ts`, `ENCOURAGEMENTS`). Par exemple : « Bravo à vous deux. La régularité compte bien plus que la perfection. »
2. **Délai de réponse affiché** : « Amandine vous répond généralement sous 48 h. Ce n'est pas une messagerie en temps réel. » (Réglages > Mes exercices).
3. **Les 5 modèles d'exemple** sont à réécrire avec son vrai contenu, ses mots et ses critères de niveau. Ils sont marqués « Exemple à adapter ».
4. **Ressentis en météo** (soleil, éclaircie, pluie) plutôt que des visages : est-ce que ça lui parle ?
5. **Heure du récapitulatif quotidien** : 19 h par défaut.
6. **Jalons automatiques** : titres et seuils (7 jours, 10 jours) à ajuster si elle le souhaite.
7. **Textes de l'interface** : « Votre programme avec Nala », « On reprend quand vous voulez », « Peut-être un petit message ? », « On consolide encore un peu ».

---

## 4. Limites connues et idées pour la suite

**Limites**
- **Vidéos** : les photos sont réencodées dans le navigateur (localisation supprimée), mais **pas les vidéos**. Une vidéo d'iPhone peut contenir des coordonnées GPS dans ses métadonnées. Elles ne sont visibles que par le client et Amandine. Pour les retirer, il faudrait un réencodage côté serveur (service vidéo dédié, ou Supabase Edge Function avec ffmpeg). Les clients peuvent aussi désactiver la localisation de l'appareil photo.
- **Hors ligne** : si l'appli est ouverte sans réseau, la page hors ligne s'affiche (pas de cache de données privées). L'envoi de photos et vidéos demande du réseau.
- **Notifications** : le contenu ne contient que le nom du chien et les titres des exercices, pas de « 2 restants sur 3 » détaillé.
- **Rappels sans Resend** : sans clé, les rappels par e-mail et le récapitulatif sont journalisés « non envoyés », une fois par jour.
- **Modèle repassé en brouillon** : ses étapes disparaissent chez les duos qui l'utilisent (les coches restent). C'est voulu pour respecter « les brouillons ne sont pas visibles », mais à garder en tête.

**Idées**
- Réencodage des vidéos côté serveur (localisation retirée, poids réduit, aperçu automatique).
- Mode hors ligne complet : mettre en cache la page « Aujourd'hui » chiffrée sur l'appareil.
- Notification à Amandine dans l'appli (PWA admin) plutôt que par e-mail.
- Réponse vocale d'Amandine (message audio) dans les échanges.
- Statistiques globales pour Amandine : exercices qui « bloquent » le plus souvent, pour améliorer ses fiches.
- Partage d'un exercice avec un autre membre du foyer qui aurait son propre accès.
- Suggestion automatique de passage de niveau quand les critères semblent remplis (toujours validée par Amandine).
