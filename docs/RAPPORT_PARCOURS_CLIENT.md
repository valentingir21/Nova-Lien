# Parcours client : état des lieux, adresse /espace-client, invitations (21/12/2026)

## 1. État des lieux (avant les changements)

### Adresses d'accès

| Adresse | Pour qui | Sans être connecté | Après connexion |
|---|---|---|---|
| novalien.fr/admin | Amandine | page de connexion | tableau de bord admin |
| novalien.fr/espace | les clients | page de connexion | espace du client |
| novalien.fr/connexion | tout le monde | formulaire de connexion | admin → /admin, client → /espace |

Un client qui tapait /admin passait par la connexion, puis était renvoyé vers son espace. Il n'a jamais pu voir l'admin : chaque page et chaque action de l'admin vérifie le rôle.

### Parcours d'une invitation

1. Amandine ouvre la fiche du dossier et clique sur **« Inviter »** (il faut l'e-mail du client dans la fiche).
2. Le site crée le compte du client, le relie au dossier et envoie l'e-mail **« Votre espace NOVA LIEN est prêt »**. Cet e-mail est le gabarit NOVA LIEN envoyé par Resend, **pas** le modèle « invite » de Supabase. Ce modèle Supabase ne sert que de secours : si Resend ne répondait plus, Amandine verrait un bouton « Copier le lien d'invitation » pour l'envoyer elle-même.
3. Le client clique sur **« Créer mon mot de passe »**. Il arrive sur la page **« Choisissez votre mot de passe »** (novalien.fr/connexion/definir-mot-de-passe).
4. Règles du mot de passe : **10 caractères minimum, au moins une lettre et un chiffre**, et la confirmation doit être identique. Supabase applique les mêmes règles de son côté.
5. Écran **« Bienvenue »** en 3 étapes : présentation, accord sur l'utilisation des données (obligatoire), choix des notifications. Ensuite, l'espace s'ouvre et le dossier passe « actif » dans l'admin.

### Durée de validité des liens

- Tous les liens envoyés par e-mail (invitation, mot de passe oublié, lien de connexion) duraient **1 heure** (réglage Supabase `otp_expiry` = 3600 secondes).
- **Problème** : l'e-mail d'invitation annonçait « valable 24 heures ». Un client qui l'ouvrait le lendemain tombait sur un lien expiré.

### Lien expiré ou déjà utilisé

- Pas d'erreur technique : retour à la page de connexion avec « Ce lien n'est plus valide (il a peut-être déjà servi ou a expiré). Connectez-vous ou demandez un nouveau lien. ».
- Ce message ne disait pas au client de s'adresser à Amandine.

### Renvoyer une invitation

- Oui : le bouton **« Renvoyer l'invitation »** est sur la fiche du dossier tant que le client n'a pas terminé l'écran « Bienvenue ». Le tableau de bord liste les invitations « pas encore activées ».
- Après un renvoi, l'ancien e-mail reste utilisable lui aussi. Dès qu'un des deux liens a servi, l'autre ne marche plus.

## 2. Ce qui change

- **Adresse client : novalien.fr/espace-client.** Toutes les pages de l'espace client y sont (séances, exercices, agenda…). Les anciennes adresses /espace… redirigent automatiquement (liens des e-mails déjà envoyés, application installée sur un téléphone).
- **Arrivée après connexion selon le rôle** : Amandine arrive toujours sur l'admin, un client toujours sur son espace. Un client qui tape /admin arrive directement sur son espace. Amandine qui tape /espace-client arrive sur l'admin.
- **Les e-mails** (compte rendu publié, rendez-vous, rappels, « Gérer mes notifications ») mènent à /espace-client. Après une invitation ou un « mot de passe oublié », le client arrive sur /espace-client une fois son mot de passe choisi. L'e-mail d'invitation donne aussi l'adresse : « Ensuite, votre espace vous attend à tout moment à l'adresse novalien.fr/espace-client. »
- **Liens valables 24 heures** (le maximum permis par Supabase). Supabase n'a qu'un seul réglage pour tous les liens envoyés par e-mail : l'invitation, le mot de passe oublié et le lien de connexion passent tous à 24 h. Les textes « valable une heure » ont été corrigés. Chaque lien ne sert qu'une fois.
- **Lien expiré ou déjà utilisé** :
  - invitation : « Ce lien a expiré, demandez à Amandine de vous renvoyer une invitation. Si vous avez déjà choisi votre mot de passe, connectez-vous simplement ci-dessous. »
  - mot de passe oublié : « Ce lien a expiré ou a déjà servi. Demandez-en un nouveau avec « Mot de passe oublié ». »
- **Discrétion** : /espace-client est en noindex, absent du sitemap, et le site public n'a aucun nouveau lien vers lui.

## 3. Le parcours client, à expliquer à Amandine

1. **Vous invitez** : fiche du dossier, bouton « Inviter ». Le client reçoit « Votre espace NOVA LIEN est prêt ».
2. **Le client clique** sur « Créer mon mot de passe » dans les 24 heures, choisit son mot de passe (10 caractères, une lettre et un chiffre), puis passe l'écran « Bienvenue ». Le dossier devient « actif » chez vous.
3. **Ensuite**, il revient quand il veut sur **novalien.fr/espace-client**, avec son e-mail et son mot de passe. Il ne voit que son propre dossier.
4. **Mot de passe oublié** : sur la page de connexion, « Mot de passe oublié ? ». Il reçoit un e-mail, choisit un nouveau mot de passe et retrouve son espace.
5. **Lien trop vieux** (plus de 24 h) : le client voit « Ce lien a expiré, demandez à Amandine de vous renvoyer une invitation ». Vous cliquez sur « Renvoyer l'invitation » dans sa fiche. Une fois le compte activé, le bouton disparaît : le client utilise alors « Mot de passe oublié ».
6. **Vous**, vous continuez d'utiliser novalien.fr/admin.

## 4. Page « Continuer » (ajoutée le 21/12/2026, d106415)

- Les liens d'invitation et de mot de passe oublié mènent d'abord à novalien.fr/connexion/continuer : un titre, une phrase et un bouton « Continuer ». Ouvrir la page ne consomme pas le lien ; seul le clic le fait.
- Les messageries qui « ouvrent » les liens pour les analyser ne peuvent donc plus les épuiser avant le client (testé : lien ouvert deux fois sans clic, toujours valable).
- Les messages d'expiration sont inchangés. Le lien de connexion par e-mail et les anciens e-mails déjà envoyés passent toujours par /auth/confirm.
- Pas de bouton « Renvoyer un lien de connexion » pour un client actif : « Mot de passe oublié » suffit (décision de Valentin).

## 5. Régions et temps de réponse (21/12/2026, fcf0aa4)

- Supabase : eu-west-1, Irlande (Dublin). Vercel : offre Pro ; fonctions passées de Paris (cdg1) à Dublin (dub1) dans vercel.json.
- Resend : eu-west-1, Irlande (confirmé par Valentin dans le tableau de bord Resend le 22/12/2026). La politique de confidentialité l'indique, en précisant que Resend reste une société américaine.
- Mesures (médianes, depuis la France, 6 séries Paris et 6 séries Dublin dont 3 alternées) : /admin 490 → 443 ms ; dossiers 299 → 293 ms ; demandes 321 → 263 ms ; rendez-vous 358 → 253 ms ; comptes rendus 306 → 261 ms ; fiche d'un dossier 504 → 424 ms. Soit environ 15 % de mieux, avec beaucoup de variation d'une série à l'autre.
- Formulaire : page /contact environ 40 ms (servie depuis le cache, inchangée) ; envoi réel 340 à 513 ms avant, 417 à 831 ms après (2 envois chacun, le premier après mise en ligne inclut un démarrage à froid) : pas de différence mesurable, l'envoi dépend surtout des deux e-mails Resend.

## 6. Idées non appliquées

- **Accélérer l'admin en regroupant les requêtes** : le gros du temps de chaque page de l'admin vient du nombre de requêtes à la base enchaînées l'une après l'autre, plus que de la distance avec Supabase. Les lancer en parallèle ou les regrouper ferait gagner davantage que le changement de région. Reporté à plus tard (décision de Valentin, 22/12/2026).
