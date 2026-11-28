# Rapport : retouches de l'espace privé NOVA LIEN

Branche `espace-prive`. Rien n'a été poussé ni mergé sur `main` (toujours sur `573f4bd`). Un commit par sujet, en français. Le détail des choix est dans `DECISIONS.md` (section « Retouches ») et la protection des données dans `RGPD.md` (traitements 5 et 6).

## 1. Ce qui est fait

### Captures
Les captures sont dans `docs/espace-prive/captures/`, au format `retouches-<écran>-avant.png` et `retouches-<écran>-apres.png`. Les écrans client sont pris sur mobile (Pixel 7) et les écrans admin sur desktop (1440 px). Les captures « avant » viennent du commit `322629c`, celui qui précède la mission, lancé sur la même base de démo. Si un écran n'avait pas d'équivalent « avant », seule la capture « après » est fournie.

| Écran | Avant | Après |
|---|---|---|
| Accueil client | ![](captures/retouches-client-accueil-avant.png) | ![](captures/retouches-client-accueil-apres.png) |
| Mon duo | ![](captures/retouches-client-duo-avant.png) | ![](captures/retouches-client-duo-apres.png) |
| Compte rendu | ![](captures/retouches-client-compte-rendu-avant.png) | ![](captures/retouches-client-compte-rendu-apres.png) |
| Agenda client | ![](captures/retouches-client-agenda-avant.png) | ![](captures/retouches-client-agenda-apres.png) |
| Nos objectifs | ![](captures/retouches-client-objectifs-avant.png) | ![](captures/retouches-client-objectifs-apres.png) |
| Mon forfait | ![](captures/retouches-client-forfait-avant.png) | ![](captures/retouches-client-forfait-apres.png) |
| Mes ressources | ![](captures/retouches-client-ressources-avant.png) | ![](captures/retouches-client-ressources-apres.png) |
| Mon compte | ![](captures/retouches-client-compte-avant.png) | ![](captures/retouches-client-compte-apres.png) |
| Page « Plus » | (n'existait pas) | ![](captures/retouches-client-plus-apres.png) |
| Julien, première connexion | (n'existait pas) | ![](captures/retouches-julien-accueil-apres.png) |
| Tableau de bord admin | ![](captures/retouches-admin-tableau-de-bord-avant.png) | ![](captures/retouches-admin-tableau-de-bord-apres.png) |
| Dossier | ![](captures/retouches-admin-dossier-avant.png) | ![](captures/retouches-admin-dossier-apres.png) |
| Fiche du duo | ![](captures/retouches-admin-fiche-avant.png) | ![](captures/retouches-admin-fiche-apres.png) |
| Éditeur de compte rendu | ![](captures/retouches-admin-compte-rendu-avant.png) | ![](captures/retouches-admin-compte-rendu-apres.png) |
| Agenda admin | ![](captures/retouches-admin-agenda-avant.png) | ![](captures/retouches-admin-agenda-apres.png) |
| Demandes de contact | (n'existait pas) | ![](captures/retouches-admin-demandes-apres.png) |
| Activité | (n'existait pas) | ![](captures/retouches-admin-activite-apres.png) |
| Réglages | ![](captures/retouches-admin-reglages-avant.png) | ![](captures/retouches-admin-reglages-apres.png) |

### A. Bugs
- **Débordements.**
  - Les boutons longs reviennent maintenant à la ligne.
  - Un nouveau test parcourt **toutes les routes** de `app/espace` et `app/admin` à 320, 375 et 414 px. Il trouve les routes lui-même, sans liste écrite à la main, et couvre aussi les onglets du dossier, le mode « Je m'entraîne » et la visionneuse.
- **Onglets admin.** Sur mobile, les onglets ont des libellés courts.
- **Compteurs.** Un seul calcul des comptes rendus à rédiger sert à la navigation et au tableau de bord.
- **Visionneuse.**
  - Elle s'ouvre en plein écran au-dessus de tout.
  - Sur téléphone, le PDF s'affiche page par page avec pdf.js.
  - Le geste retour du téléphone la ferme.
  - Fermer et Télécharger restent toujours visibles.
- **Mes ressources plus rapide.** Les liens sécurisés sont créés à l'ouverture d'une fiche, et non plus pour toutes les fiches à chaque visite.
- **Cohérence de la démo.**
  - Le forfait de démo (Accompagnement, 5 séances, 238 €) correspond bien au site.
  - La démo compte maintenant trois clients :
    - **Camille et Nala**, le parcours complet ;
    - **Sophie et Oslo**, les données « pièges » des tests d'isolation ;
    - **Julien et Ulysse**, un client tout neuf qui n'a fait que son bilan.
- **Tests e2e.** Ils nettoient tout ce qu'ils créent (préfixe `e2e-`). Un second projet Supabase de test est prêt à brancher (voir la partie 2).
- **Fichier agenda (.ics).** Les « ; » des textes n'étaient pas échappés, c'est corrigé.

### C. Côté client
- **Navigation.**
  - Barre du bas : Accueil, Séances, Exercices (au centre), Agenda, Plus.
  - « Plus » est une page de grandes cartes.
  - Des pastilles signalent les nouveautés.
  - Une cloche regroupe les notifications.
- **Notifications.** Une seule fonction crée la notification et envoie l'e-mail si le client l'a accepté. Elle couvre :
  - un compte rendu publié ;
  - un rendez-vous créé, déplacé ou annulé ;
  - une réponse d'Amandine ;
  - une ressource partagée ;
  - un niveau validé.
- **Accueil.**
  - En-tête compact.
  - Carte « À faire de votre côté », qui disparaît quand rien n'attend le client.
  - Exercices du jour, puis prochain rendez-vous et dernier compte rendu.
- **Visite guidée.** Quatre écrans à la première visite, que l'on peut revoir depuis Mon compte. Le guide d'installation s'adapte à l'iPhone et à Android.
- **Mon duo.**
  - Carte d'identité visuelle.
  - « Ce qu'elle aime » et « Ce qui la gêne ».
  - Vétérinaire avec un bouton d'appel.
  - Le client peut signaler une correction et modifier ses coordonnées.
  - **« Votre ressenti »** (l'attitude de l'humain) est masqué par défaut.
- **Séances.**
  - La prochaine séance est en tête.
  - Encadré « À retenir » et mini-sommaire.
  - Un bouton flottant rappelle de remplir le retour.
- **Agenda.**
  - Sur téléphone, une liste chronologique.
  - Un seul bouton « Ajouter à mon agenda » : Apple, Google, Outlook ou fichier .ics.
  - « Je ne pourrai pas venir ».
- **Nos objectifs.** Une synthèse, le chemin parcouru semaine par semaine et une réévaluation hebdomadaire de la charge mentale.
- **Mon forfait.**
  - Les séances réalisées renvoient à leur compte rendu.
  - Chaque forfait est marqué « Réglé » ou « À régler ».
  - La carte « Et après ? » apparaît quand il reste une séance.
- **Mes ressources.**
  - Favoris, badge « Nouveau » et « Liée à mes exercices ».
  - Les fiches **rédigées en ligne** se lisent comme une page.
- **Mon compte.** Des sections claires. L'avis s'affiche avec son statut et reste modifiable.
- **Exercices.**
  - Photo du chien.
  - Une photo ou une vidéo par étape.
  - Fiche en trois onglets avec une barre « Je m'entraîne » toujours visible.
- **Vidéos.** La position GPS et les métadonnées sont supprimées dans le navigateur, avant l'envoi et sans réencodage. Le résultat a été vérifié avec ffprobe sur une vraie vidéo.

### B. Côté admin
- **Dossier.**
  - Une vue d'ensemble s'ouvre par défaut.
  - Les notes privées ont leur propre onglet, masqué tant qu'on ne demande pas à les voir.
  - Le **mode discret** cache toutes les notes privées, par exemple devant un client.
  - La fiche a un sommaire.
  - Le **mode bilan** est plein écran.
  - La **dictée vocale** fonctionne sur les champs longs.
  - L'onglet Données regroupe export, archivage et suppression.
  - Pour supprimer un dossier, il faut retaper le nom du chien.
- **Comptes rendus.**
  - Le numéro de séance est calculé.
  - On peut reprendre le contenu du compte rendu précédent.
  - Un panneau « Contexte » à onglets accompagne la rédaction.
  - Un contrôle avant publication signale les sections vides, sans bloquer.
  - La **publication peut être programmée**.
  - On peut créer un compte rendu depuis la liste.
- **Agenda.**
  - Vues jour, semaine et mois.
  - Glisser-déposer, ou bouton « Reporter » sur téléphone.
  - Alertes de chevauchement et d'enchaînement trop serré entre deux lieux.
  - Bouton Itinéraire.
  - Page « Préparer ma séance ».
  - **Abonnement privé** pour Apple Calendar ou Google Agenda.
- **Tableau de bord.**
  - Recherche globale (Cmd ou Ctrl + K).
  - Frise de la journée.
  - Fil **« À traiter »** : corrections, absences, « Et après ? », réévaluations, coordonnées.
  - Petites relances : forfait presque terminé, invitation non activée, rendez-vous non marqué réalisé, bilan sans fiche.
  - Le bandeau Resend est conservé.
- **Demandes de contact.**
  - Chaque demande du site est **enregistrée en base** avant tout envoi d'e-mail, donc rien ne se perd si l'e-mail échoue.
  - Une rubrique « Demandes » affiche le statut et les notes de chaque demande.
  - « Créer le dossier » préremplit tout.
- **Paiements et Activité.**
  - Statut de paiement sur les forfaits et sur les séances hors forfait.
  - Page Activité par mois et par trimestre.
  - Export CSV compatible avec Excel.
- **Catalogue.**
  - Les prestations se modifient dans les Réglages.
  - Un forfait se crée depuis le catalogue.
  - La page **Services et tarifs** du site lit ce catalogue : le design ne change pas, seules les données viennent de la base.
- **Fiches rédigées en ligne.** Un éditeur simple propose titres, paragraphes, listes, conseil, image et vidéo, avec un aperçu tel que le client le verra.

### D. Qualité
- **États vides.** Le parcours de Julien vérifie que chaque rubrique vide affiche un message rassurant.
- **Accessibilité.**
  - Onglets et modales avec leurs rôles ARIA.
  - Navigation au clavier dans la recherche.
  - Cibles tactiles de 44 px ou plus.
  - Libellés sur tous les champs.
- **Tests.**
  - **Unitaires** : 62, dont ceux des métadonnées vidéo, de « À faire », de la charge mentale, de l'agenda et de l'activité.
  - **RLS** : 34, dont 6 nouveaux :
    - les notifications, les demandes et les corrections sont invisibles pour un autre client ;
    - les demandes de contact sont invisibles pour tout client et pour les visiteurs ;
    - l'attitude masquée n'est jamais transmise ;
    - les réévaluations sont limitées à une par semaine ;
    - les secrets et le catalogue sont réservés à Amandine.
  - **E2E** (`tests/e2e/retouches.spec.ts`) :
    - première connexion avec la visite guidée ;
    - « Je ne pourrai pas venir » traité par l'admin ;
    - demande de contact transformée en dossier ;
    - compte rendu programmé ;
    - mode discret ;
    - visionneuse PDF ;
    - flux ICS sans jeton (404) et sans données sensibles ;
    - en plus, le test de débordement sur toutes les routes.
  - Résultat de la dernière exécution complète : voir « Résultats » à la fin du rapport.

## 2. Ce que vous devez faire
1. **Variables d'environnement.** Aucune nouvelle variable n'est obligatoire. Les clés VAPID du push et `CRON_SECRET` existent déjà. Sans `RESEND_API_KEY`, les e-mails sont simplement ignorés (« skipped »), mais les demandes de contact restent enregistrées.
2. **Supabase.** Les migrations sont déjà appliquées sur le projet lié. Les types sont régénérés.
3. **Vercel.**
   - Le cron `*/15 * * * *` sur `/api/cron/exercises` publie aussi les comptes rendus programmés. Il demande l'offre Pro, que vous avez.
   - Après le déploiement, la page Tarifs se régénère toutes les heures, ou tout de suite avec le bouton « Mettre à jour la page Tarifs du site » dans les Réglages.
4. **Second projet Supabase de test (recommandé).**
   1. Créez un projet gratuit, par exemple « novalien-test ».
   2. Copiez `.env.test.example` vers `.env.test.local` et renseignez les clés de ce projet. Ne commitez jamais ce fichier, il est ignoré par git.
   3. Lancez `npm run db:push:test`, puis `npm run seed:demo:test`.
   4. Les tests se lancent ensuite avec `npm run test:e2e:isolated` et `npm run test:rls:isolated` (port 3101), sans jamais toucher la base réelle.
5. **Agenda d'Amandine.** Dans Réglages > Abonnement agenda, copiez l'adresse dans Apple Calendar (« Nouvel abonnement ») ou Google Agenda (« À partir de l'URL »). Si l'adresse a été partagée par erreur, régénérez-la.
6. **Démo.**
   - `npm run seed:demo` recrée les données de démo.
   - `npm run seed:purge` les supprime avant la mise en ligne, demandes de contact de démo et restes de tests e2e compris.
   - Mot de passe commun : celui indiqué à la fin du seed.

## 3. Décisions prises
Le détail est dans `DECISIONS.md`. Les principales :
- **« Attitude de l'humain ».**
  - Elle vit dans une table à part, masquée par défaut, avec un choix par problématique.
  - La RLS ne peut pas masquer une seule colonne ligne par ligne : la table séparée est la seule façon fiable de ne jamais transmettre l'information.
- **Déplacer un rendez-vous.**
  - Le rendez-vous repasse « à confirmer » et le client est prévenu.
  - Il ne passe pas « reporté », un statut qui le retirait du forfait.
- **Notifications.**
  - Une ressource « pour tous » ne notifie personne : le badge « Nouveau » suffit et évite d'alerter tous les clients d'un coup.
  - Une demande ordinaire n'envoie pas d'e-mail à Amandine : elle est comptée dans le récapitulatif quotidien.
  - Seule une annulation envoie un e-mail immédiat.
- **Vidéos.** Les métadonnées sont neutralisées à taille identique, sans réencodage : c'est rapide, sans perte de qualité, et la vidéo reste lisible. Un format inattendu est envoyé tel quel plutôt qu'abîmé.
- **PDF.** Sur téléphone, le PDF est dessiné avec pdf.js. Sur ordinateur, on garde le lecteur du navigateur.
- **Abonnement agenda.**
  - L'adresse contient un jeton secret de 48 caractères.
  - Le flux ne contient ni e-mail ni téléphone.
- **Tarifs.** Le catalogue reprend exactement les prix du site :

  | Prestation | Séances | Prix | Remise |
  |---|---|---|---|
  | Bilan | 1 | 50 € | |
  | Séance | 1 | 50 € | |
  | Découverte | 3 | 150 € | 0 % |
  | Accompagnement | 5 | 238 € | 5 % |
  | Sérénité | 8 | 360 € | 10 % |
  | Approfondi | 10 | 425 € | 15 % |

  ⚠️ La consigne associait « 3, 5 et 10 séances » à 238, 360 et 425 €. Cela ne correspond pas au site : 238 € correspond à 5 séances, 360 € à 8 et 425 € à 10. J'ai suivi le site. À corriger dans les Réglages si les prix doivent changer.

## 4. À valider par Amandine
- **Attitude de l'humain.** Faut-il la laisser masquée par défaut ? Le libellé côté client, « Votre ressenti », lui convient-il ?
- **Paiements et page Activité.**
  - C'est une proposition de suivi simple, pas une comptabilité.
  - Les montants encaissés sont comptés au mois de l'encaissement.
  - L'export CSV est-il utile pour sa comptable ?
- **Catalogue.** Faut-il garder les prix actuels, et les libellés des forfaits conviennent-ils ?
- **Conservation des demandes de contact.** Durée proposée : 3 ans après le dernier échange, réglable.
- **Mode bilan.** L'ordre des sections et le fait de cacher les notes privées pendant le bilan lui conviennent-ils ?
- **Carte « Et après ? ».**
  - Elle apparaît quand il ne reste qu'une séance et n'affiche aucun prix.
  - Faut-il la montrer plus tôt ?
  - Le texte lui convient-il ?

## 5. Idées pour la suite
- **Paiement en ligne** (Stripe ou SumUp) depuis « À régler », avec reçu automatique.
- **Prise de rendez-vous** par le client sur des créneaux ouverts par Amandine.
- **Synchronisation** avec Google Agenda dans les deux sens (aujourd'hui, un abonnement en lecture seule).
- **Modèles de comptes rendus** par type de problématique.
- **Envoi par SMS** des rappels de rendez-vous (Brevo ou OVH).
- **Statistiques de progression** anonymisées à partager sur le site, avec consentement.
- **Visite guidée côté admin** pour une future assistante.

## Résultats (28 novembre 2026, build de production)
| Vérification | Résultat |
|---|---|
| Typage (`tsc --noEmit`) | 0 erreur |
| Lint | 0 erreur, 1 avertissement déjà présent avant la mission (bibliothèque de formulaires) |
| Tests unitaires | 62 sur 62 |
| Tests RLS | 34 sur 34 |
| E2E fonctionnels (exercices, parcours, retouches) | 20 sur 20 |
| Débordement, toutes les routes client et admin, 320, 375 et 414 px | aucun débordement |

### Bugs trouvés pendant la vérification, et corrigés
- **Carte « À faire de votre côté »** : ses styles n'avaient jamais été écrits. Elle s'affichait sans mise en forme, avec le texte collé et le bouton coupé. Les styles sont ajoutés, et un contrôle automatique confirme qu'aucune autre classe CSS utilisée dans le code n'est manquante.
- **Fiche du dossier sur mobile, plus de 800 px de débordement.**
  - Cause : les libellés réservés aux lecteurs d'écran (`position: absolute`) du tableau des problématiques se positionnaient par rapport à la carte, en dehors de la zone qui défile. Ils élargissaient donc toute la page, et la barre d'onglets avec.
  - Correction : la zone qui défile devient leur repère, et les colonnes de la fiche peuvent rétrécir.
- **Badges longs à 320 px** (en-tête du dossier, page d'un modèle d'exercice) : ils reviennent maintenant à la ligne.
- **« Ça bloque » lent à confirmer** : l'e-mail à Amandine bloquait la réponse. Il part désormais juste après (`after()` de Next), et le client voit l'accusé tout de suite.
- **Le test de débordement** dépassait 30 minutes : certaines pages (vidéos) n'atteignent jamais l'état « réseau inactif ». L'attente est maintenant bornée, et le test complet prend environ 5 minutes.
- **Trois anciens tests e2e** cherchaient du contenu passé dans les nouveaux onglets de la fiche d'exercice. Ils ouvrent maintenant le bon onglet.
