# Google : Search Console et fiche d'établissement

Ce document explique comment faire connaître novalien.fr à Google, en trois parties :
1. valider le site dans Google Search Console ;
2. envoyer le plan du site et demander l'indexation de la page d'accueil ;
3. créer la fiche Google Business Profile, avec des textes prêts à coller.

Les libellés entre « » sont ceux des pages d'aide de Google au moment de la rédaction. Google change parfois ses écrans : si un bouton porte un autre nom, cherchez le plus proche.

Points à fournir avant de commencer : voir la section « À compléter » à la fin.

---

## 1. Google Search Console : propriété « Domaine » validée par DNS

Une propriété de type « Domaine » couvre tout novalien.fr : avec ou sans « www », en http comme en https. C'est le meilleur choix.

### Étapes

1. Ouvrez https://search.google.com/search-console avec le compte Google qui gérera le site [À COMPLÉTER : compte Google propriétaire].
2. Cliquez sur « Ajouter une propriété », choisissez le type **Domaine** et saisissez `novalien.fr` (sans https, sans www).
3. Google affiche un enregistrement **TXT** de la forme `google-site-verification=xxxxxxxx`. Copiez-le en entier.
4. Ajoutez cet enregistrement chez l'hébergeur du DNS, **aujourd'hui Hostinger** :
   - dans hPanel, ouvrez le domaine novalien.fr, puis la gestion des enregistrements DNS (zone DNS) ;
   - ajoutez un enregistrement : type `TXT`, nom `@` (ou laissez vide), valeur `google-site-verification=xxxxxxxx`, durée (TTL) par défaut ;
   - enregistrez. Ne touchez pas aux autres enregistrements (ceux qui relient le site à Vercel et ceux des e-mails).
5. Revenez dans Search Console et cliquez sur « Valider ». Si la validation échoue, attendez quelques heures (Google indique jusqu'à deux ou trois jours), puis réessayez.
6. Pour vérifier que l'enregistrement est bien visible : https://toolbox.googleapps.com/apps/dig/#TXT/novalien.fr

### Important : ne jamais supprimer l'enregistrement TXT

Google vérifie régulièrement que l'enregistrement est toujours là. S'il disparaît, Search Console envoie une alerte. Après un délai de grâce, la propriété est perdue et il faut tout revalider.

### Passage du DNS de Hostinger à OVH

Quand le DNS passera chez OVH, la zone DNS d'OVH repartira de zéro. **L'enregistrement TXT de Google doit y être recopié à l'identique**, comme tous les autres enregistrements.

1. **Avant** le changement, notez tous les enregistrements de la zone Hostinger : le TXT Google, ceux de Vercel (site), ceux des e-mails (MX, SPF, DKIM, etc.).
2. Dans l'espace client OVHcloud, ouvrez le nom de domaine, puis l'onglet « Zone DNS », et recréez chaque enregistrement. Pour le TXT Google : type `TXT`, sous-domaine vide, même valeur `google-site-verification=xxxxxxxx`.
3. Faites ensuite seulement le changement de serveurs DNS.
4. Le lendemain, vérifiez avec l'outil ci-dessus que le TXT est toujours visible, et que Search Console n'affiche aucune alerte.

Aide Google :
- Ajouter une propriété : https://support.google.com/webmasters/answer/34592?hl=fr
- Valider la propriété (enregistrement DNS) : https://support.google.com/webmasters/answer/9008080?hl=fr

---

## 2. Sitemap et indexation de la page d'accueil

Le site génère son plan automatiquement : https://novalien.fr/sitemap.xml (accueil, services, à propos, FAQ, contact).

### Envoyer le sitemap

1. Dans Search Console, propriété novalien.fr, menu « Sitemaps ».
2. Dans « Ajouter un sitemap », saisissez `https://novalien.fr/sitemap.xml`.
3. Cliquez sur « Envoyer ». L'état doit passer à « Opération effectuée ». Sinon, cliquez sur la ligne du sitemap pour voir l'erreur.

### Demander l'indexation de la page d'accueil

1. En haut de Search Console, dans la barre d'inspection, collez `https://novalien.fr/` et validez.
2. Cliquez sur « Demander une indexation ».
3. Google indique un délai habituel d'un ou deux jours, parfois une ou deux semaines, sans garantie. Le nombre de demandes par jour est limité : inutile de la refaire chaque jour. Pour les autres pages, le sitemap suffit.

Aide Google :
- Rapport Sitemaps : https://support.google.com/webmasters/answer/7451001?hl=fr
- Outil d'inspection d'URL : https://support.google.com/webmasters/answer/9012289?hl=fr

---

## 3. Fiche Google Business Profile (sans adresse publique)

NOVA LIEN se déplace chez les clients et ne reçoit pas de public : c'est un **établissement de services de proximité**. La fiche affichera une **zone desservie**, et non une adresse.

### Créer la fiche

1. Ouvrez https://business.google.com/add avec le même compte Google, puis « Ajouter votre établissement sur Google ».
2. Nom : `Nova Lien` (le nom utilisé sur le site, sans mots ajoutés).
3. Catégorie principale : voir plus bas.
4. À la question sur un lieu que les clients peuvent visiter, répondez **non**.
5. Zone desservie : ajoutez les communes listées plus bas.
6. Téléphone : `06 13 31 21 47`. Site web : `https://novalien.fr`.
7. Validation : Google demande une adresse professionnelle réelle pour valider l'établissement, même si elle n'est jamais affichée [À COMPLÉTER : adresse d'Amandine, non publique]. Suivez ensuite la méthode de validation proposée par Google.
8. Si une adresse s'affiche après coup : « Éditer la fiche », « Zone géographique », « Modifier » à côté de « Adresse de l'établissement », puis désactivez « Montrer l'adresse de l'établissement aux utilisateurs » et « Enregistrer ».

### Zone desservie

Google n'accepte plus de rayon en kilomètres. Il faut lister des communes (20 au maximum), dans une zone de moins de deux heures de route. Voici les communes déjà citées sur la page Contact du site (16, toutes en Côte-d'Or, dans le rayon de 30 km où le déplacement est inclus) :

Dijon, Chenôve, Quetigny, Marsannay-la-Côte, Talant, Ahuy, Fontaine-lès-Dijon, Chevigny-Saint-Sauveur, Gevrey-Chambertin, Genlis, Is-sur-Tille, Saulon-la-Chapelle, Sombernon, Nuits-Saint-Georges, Selongey, Mirebeau-sur-Bèze.

### Catégories proposées

Google ne publie pas de liste officielle des catégories et ne permet pas d'en créer. La catégorie anglaise **« Dog trainer »** existe bien : elle est citée par les guides spécialisés comme catégorie principale des éducateurs canins. Sa traduction française exacte doit être confirmée dans l'éditeur : tapez « éducateur » ou « canin » et choisissez la proposition qui correspond.

- **Catégorie principale** : « Éducateur canin » (en anglais « Dog trainer »). [À VÉRIFIER dans l'éditeur]
- **Catégorie secondaire possible** : l'équivalent français de « Pet trainer », s'il est proposé. N'ajoutez pas d'autres catégories (pension, garde, toilettage) : Google demande de n'indiquer que les activités réellement exercées.

### Description (734 caractères, limite Google : 750)

Google refuse les liens et les prix dans la description. Le texte ci-dessous reprend fidèlement le site.

```
Amandine Pinto est éducatrice canine comportementaliste à Dijon et dans ses alentours (environ 30 km). Elle accompagne les humains à transformer les défis du quotidien en moments de complicité et de compréhension mutuelle avec leur chien. Son approche : comprendre avant de corriger, avec des méthodes positives et un accompagnement personnalisé, centré sur le bien-être réel du chien. Quatre prestations : conseils pré-adoption, éducation chiot, rééducation comportementale (réactivité, peurs, aboiements, anxiété de séparation) et renforcement du lien humain-chien. Tout commence par un bilan comportemental d'environ une heure à votre domicile. Les séances de suivi ont lieu chez vous, en extérieur ou sur un terrain clôturé privé.
```

### Services et prix

Chemin : « Éditer services », puis « Ajouter d'autres services », puis « Ajouter un service personnalisé ». Le nom d'un service ne doit contenir ni prix ni numéro de téléphone : le prix se met dans son propre champ.

Prix du catalogue en base au 20 décembre 2026, affichés sur la page Services après la mise en ligne :

| Service | Prix | Description à coller |
|---|---|---|
| Bilan comportemental | 50 € | Point de départ obligatoire. Une rencontre d'environ 1 h à votre domicile pour échanger sur votre chien, votre quotidien et vos objectifs. Réglé le jour du rendez-vous. |
| Séance individuelle | 50 € (par heure) | Chaque séance prolonge ce que révèle le bilan et s'ajuste à votre rythme : à domicile, en extérieur ou sur terrain clôturé privé. |
| Forfait Découverte (3 séances) | 150 € | Pour démarrer ou traiter une problématique ciblée. |
| Forfait Accompagnement (5 séances) | 238 € | Le plus choisi, pour un travail de fond, structuré et progressif. |
| Forfait Sérénité (8 séances) | 360 € | Pour un suivi complet et progressif dans la durée. |
| Forfait Approfondi (10 séances) | 425 € | Pour les cas complexes ou un suivi long terme (chiot, rééducation). |
| Conseils pré-adoption | sans prix | Choisir le profil de chien adapté à votre mode de vie, préparer votre foyer et anticiper les premières semaines. |
| Éducation chiot | sans prix | Poser des bases solides : propreté, rappel, sociabilisation, morsures, premières règles de vie. |
| Rééducation comportementale | sans prix | Réactivité, agressivité, peurs, destructions, aboiements, fugues, anxiété de séparation, protection de ressources. |
| Renforcement du lien humain-chien | sans prix | Retrouver une relation sereine, équilibrée et épanouissante, dans les deux sens. |

Ces prix sont ceux du catalogue (Admin > Réglages), affichés sur la page Services. Si un prix change dans le catalogue, changez-le aussi sur la fiche Google.

### Autres informations

- Horaires : [À COMPLÉTER]. La page Contact du site indique seulement « Du lundi au samedi » pour le téléphone.
- Téléphone : 06 13 31 21 47
- Site web : https://novalien.fr
- Bouton de prise de contact : https://novalien.fr/contact
- Photos : portrait d'Amandine, séances, logo [À COMPLÉTER : photos à fournir].

### Demander un avis aux clients

Pour obtenir le lien (sur ordinateur) : business.google.com, « Voir les avis », puis « Recevoir plus d'avis », puis « Copier ». Un QR code est aussi proposé.

Règles de Google à respecter :
- ne jamais écrire d'avis soi-même, ni en faire écrire par des proches ;
- ne rien offrir en échange d'un avis (réduction, séance gratuite) : c'est strictement interdit ;
- demander à tous les clients, pas seulement à ceux qui sont satisfaits.

Message type, à envoyer par SMS ou par e-mail après quelques séances :

```
Bonjour [Prénom],

Merci pour votre confiance pendant l'accompagnement de [nom du chien].
Si vous le souhaitez, vous pouvez partager votre expérience sur Google, en quelques mots :
[lien Google]

Votre avis aide d'autres familles à trouver un accompagnement près de chez elles.
Merci beaucoup,
Amandine, Nova Lien
```

Aide Google :
- Ajouter son établissement : https://support.google.com/business/answer/2911778?hl=fr
- Zone desservie : https://support.google.com/business/answer/9157481?hl=fr
- Masquer l'adresse : https://support.google.com/business/answer/2853879?hl=fr
- Catégories : https://support.google.com/business/answer/7249669?hl=fr
- Description (750 caractères) : https://support.google.com/business/answer/3039617?hl=fr
- Règles sur le contenu de la fiche : https://support.google.com/business/answer/3038177?hl=fr
- Services : https://support.google.com/business/answer/9455399?hl=fr
- Avis (règles) : https://support.google.com/business/answer/3474122?hl=fr
- Contenus interdits (sollicitation sélective d'avis) : https://support.google.com/contributionpolicy/answer/7400114?hl=fr
- Lien pour demander des avis : https://support.google.com/business/answer/16816815?hl=fr
- Source tierce pour la catégorie « Dog trainer » : https://www.optuno.com/blog/seo-for-dog-trainers

---

## À compléter (par Valentin ou Amandine)

- [ ] Compte Google qui sera propriétaire de Search Console et de la fiche.
- [ ] Adresse professionnelle réelle pour la validation de la fiche (jamais affichée).
- [ ] Horaires d'ouverture.
- [ ] Libellé français exact de la catégorie « Dog trainer », vu dans l'éditeur.
- [ ] Prix des forfaits à confirmer (site en ligne et catalogue de l'espace privé différents).
- [ ] Photos pour la fiche.
- [ ] Date de passage du DNS chez OVH, pour recopier le TXT Google à temps.
