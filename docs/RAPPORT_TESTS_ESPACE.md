# Rapport : préparation des tests de l'espace admin et client (20/12/2026)

Branche `espace-tests-amandine`, preview :
https://novalien-git-espace-tests-amandine-valentingir21-6180s-projects.vercel.app/connexion?_vercel_share=yM5O4yaRvgu76SphSQEknxRufS7aIfJt

La preview et la production utilisent la **même base**. Aucune migration, aucun merge dans `main`.

## 1. Compte administratrice

`amandine.novalien@gmail.com` existe, rôle administratrice. L'invitation est partie le 20/12 à 21 h 07 (heure de Paris). Amandine l'a déjà acceptée : adresse confirmée et première connexion à 21 h 10. Aucun lien ni mot de passe n'a été affiché.

## 2 et 3. Dossier de démonstration

Créé par `npm run demo:amandine` (`scripts/demo-amandine.ts`), sans aucune donnée ni photo d'une vraie personne. L'invitation n'est **pas** envoyée : Amandine le fera depuis l'admin.

- **Cliente** : « Camille DÉMO », amandine.novalien+client@gmail.com (sa propre boîte Gmail), téléphone 06 00 00 00 00, « Adresse de démonstration, 21000 Dijon ».
- **Chien** : « Oslo (démo) », border collie mâle castré de 2 ans et demi. Profil complet (habitudes, besoins, bases), 2 difficultés avec charge mentale, objectifs, notes privées.
- **Forfait** : 5 séances, payé. Bilan et 2 séances réalisés, 3e séance le 24/12 à 10 h « à confirmer ».
- **Suivi** : 2 comptes rendus publiés, 3 exercices (tapis, départs express, regard offert sur la voie verte) avec 49 coches sur 13 jours (ressentis, notes, membres du foyer), 2 jalons.
- **Ressource** : 1 fiche en ligne partagée, « Bien démarrer le tapis de relaxation (démo) ».

**Marquage** : `clients.is_demo = true` et `resources.is_demo = true` (colonnes existantes, aucune migration).

- **Statistiques** : la page Activité et l'export des encaissements excluent désormais les dossiers de démonstration. Vérifié : 0 € et 0 séance avec le dossier démo présent.
- **Témoignages** : l'admin refuse de publier un témoignage d'un dossier de démonstration (message « il ne peut pas être publié »), vérifié sur la preview. La page d'accueil ne l'afficherait de toute façon jamais, même publié par erreur.
- **Site public** : aucune autre donnée de la base n'y apparaît.

## 4. Suppression du dossier (non lancée)

```
npm run demo:amandine:supprimer          # essai à blanc : liste ce qui serait supprimé, ne supprime rien
npm run demo:amandine:supprimer -- --oui # suppression
```

Elle ne touche qu'au dossier marqué démo avec cette adresse : client, chien et tout ce qui en dépend, fichiers (photos et vidéos ajoutées pendant les tests), la ressource de démo, et le compte de connexion créé par l'invitation. Un dossier non marqué démo avec la même adresse est ignoré. L'essai à blanc liste aujourd'hui : 1 dossier, 1 chien, 4 rendez-vous, 2 comptes rendus, 1 forfait, 3 exercices, 49 coches, 2 jalons, 1 ressource, pas encore de compte.

## 5. Tests du parcours (preview, compte de test séparé, supprimé à la fin)

Comptes de test : une administratrice et une cliente, toutes deux sur des adresses de test Resend (`delivered+…@resend.dev`), avec un dossier « Pixel (test) », marqué démo pendant les tests.

| Étape | Résultat |
|---|---|
| Création d'un dossier (assistant en 2 étapes) | OK |
| Invitation depuis la fiche | OK, e-mail envoyé (journal : `sent`) |
| Rendez-vous créé avec « Prévenir le client » | OK, e-mail envoyé |
| Compte rendu rédigé (enregistrement au fil de la saisie), exercice ajouté depuis un modèle, publication | OK, e-mail « compte rendu disponible » envoyé |
| Lien de l'e-mail → choix du mot de passe → 3 écrans de bienvenue → espace | OK (téléphone, Safari) |
| Exercice coché | OK, message d'encouragement, coche enregistrée |
| Rendez-vous confirmé par la cliente | OK, e-mail de confirmation envoyé à l'administratrice |
| Compte rendu lu côté cliente | OK |
| Déconnexion | OK sur ordinateur ; **sur téléphone, corrigée** (voir ci-dessous) |
| Mot de passe oublié → message neutre → lien → nouveau mot de passe → reconnexion | OK. Supabase envoie bien l'e-mail (appel direct, date d'envoi enregistrée) |
| Page sans session (`/espace`) | Renvoie vers `/connexion?next=/espace` |
| Cliente qui ouvre `/admin` | Renvoyée vers `/espace` |
| Liens vers `/admin`, `/espace`, `/connexion` sur le site public | Aucun (9 pages de la preview, et la production) |

**Effet de bord** : Amandine a reçu 2 e-mails « rendez-vous confirmé » pour le dossier « Pixel (test) ». Ils sont sans conséquence et peuvent être supprimés.

**Captures** : `docs/tests-espace/captures/` (60 images). Elles couvrent l'admin et le client à 375 px (Safari), 768 et 1440 px (Chrome), plus les étapes du parcours. Aucun débordement horizontal ni erreur sur les 48 écrans de la série.

### Bugs corrigés

1. **Pas de déconnexion sur téléphone (client)** : le bouton n'existait que dans un menu qui ne s'ouvre jamais côté client. « Retour au site » et « Se déconnecter » sont maintenant en bas de la page « Plus ». Vérifié : visibles au-dessus de la barre d'onglets, cliquables, retour à la page de connexion.
2. **Fiche dossier sur ordinateur** : une fois le client invité, les boutons écrasaient le titre (un mot par ligne, badge sur trois lignes). Le titre garde maintenant au moins 340 px et les actions passent à la ligne.
3. **Publication d'un compte rendu** : l'avertissement « Il manque : l'objectif de la séance… » était calculé à l'ouverture de la page, donc faux après la saisie. Il est maintenant relu au moment du clic.
4. **Petits boutons en ligne** (« + Compte rendu sans rendez-vous »…) : l'icône passait au-dessus du texte. Elle est maintenant sur la même ligne.

Libellé du formulaire de contact : un temps passé à « Stérilisée / castré » sur cette branche, il est revenu avant le merge (2026-12-21) à « Stérilisé(e) / castré », comme demandé au départ (formulaire de contact, e-mail d'Amandine, fiche du duo dans l'admin et l'espace, PDF).

### Non vérifiable ici

- **« Mon compte » dans Safari** : le Safari de test se bloque sur la fonction d'abonnement aux notifications, car il n'a pas de service de notifications. En remplaçant cette seule fonction, la page s'affiche normalement. Le Safari d'un vrai iPhone possède ce service. C'est quand même dans la liste d'Amandine, partie 3.
- **Réception réelle des e-mails** : les adresses de test Resend ne se lisent pas. Les envois sont confirmés par le journal de l'application et par Supabase. Amandine vérifiera la réception et l'affichage dans Gmail.
- **Barre d'outils Vercel** : le bouton rond sombre à droite sur les captures de la preview est la barre d'outils Vercel. Elle n'existe pas en production.

## 6. Idées d'amélioration (non appliquées)

1. Le tableau de bord dit « Bonsoir Amandine » à toute administratrice. On pourrait utiliser le prénom du compte.
2. « Mot de passe oublié » affiche toujours le même message, même si Supabase refuse l'envoi (limite de 30 e-mails par heure). Il faudrait prévenir « réessayez dans quelques minutes » en cas de limite, sans révéler si le compte existe.
3. Fiche dossier sur téléphone : les onglets (Vue d'ensemble, Fiche du duo, Notes…) défilent horizontalement, sans indice qu'il y en a d'autres. Un dégradé ou une flèche aiderait.
4. Le numéro de séance d'un compte rendu reste vide pour un rendez-vous hors forfait. On pourrait le préremplir.
5. Le bilan réalisé sans compte rendu compte dans « Comptes rendus à rédiger ». C'est voulu si Amandine rédige aussi un compte rendu de bilan, à confirmer avec elle.
6. Après « Inviter », la confirmation n'est qu'un petit message temporaire. Le badge passe bien à « Invitation envoyée le… », mais un message plus visible rassurerait.

## 7. Réglages modifiés (hors base de données)

- **Vercel** : `NEXT_PUBLIC_APP_URL` = adresse de cette preview, pour la seule branche `espace-tests-amandine`.
- **Supabase Auth** : l'adresse de cette preview est ajoutée aux adresses autorisées pour les liens d'e-mail. Essai à blanc d'abord : seule cette liste changeait, avec une ligne en plus.
