# Rapport de mise en ligne : retouches d'Amandine, audit complet

Branche `espace-prive`, préparée le 20 décembre 2026. `main` n'a pas bougé (`573f4bd`) : rien n'est mergé ni déployé en production. Le compte d'Amandine n'est pas créé. Tout attend le « GO PROD ».

Preview : https://novalien-git-espace-prive-valentingir21-6180s-projects.vercel.app/?_vercel_share=YE3jQ7rgQ0emOXC103JG336ozVTjqFyQ

Vérifications finales : tsc OK, lint 0 erreur (1 avertissement ancien dans `ContactForm`), 76 tests unitaires OK, `npm run test:public` 220/220 (10 pages × 11 tailles d'écran, Chromium et WebKit), build OK, `npm audit` 0 vulnérabilité.

---

## 1. Retouches et photos, une par une

### Photos (partie 1)

Les 11 photos ont été trouvées dans `../nouvelles_photos`, une seule correspondance chacune. Elles sont converties en WebP (`src/assets/photos`), **sans EXIF, XMP ni profil** (aucune ne contenait de position GPS), orientation appliquée, dimensions réservées par `next/image` (CLS 0 partout). Les originaux restent hors de Git et hors de `public/`.

| Page | Emplacement | Photo | Fait | Détail |
|---|---|---|---|---|
| À propos | En haut, à côté du titre | `fondatrice a propos` | Oui | Chargée en priorité. Visible aussi sur téléphone, sous le titre. |
| À propos | « Ce qui guide mon accompagnement » | `a propos guide mon accompagnement` | Oui | Remplace la truffe et la main ; sous les cartes sur tablette et téléphone. |
| À propos | « Mon objectif », colonne droite | `a propos mon objectif` | Oui | Photo au-dessus de l'encadré vert. |
| À propos | Carte Tango | `Tango_sans fond` | Oui | Transparence gardée, marges transparentes recadrées, ombre douce, aucun halo (contrôlé au zoom). |
| À propos | Carte Mila | `Nova-lien-11` | Oui | Carte déplacée (voir partie 2). |
| Services | Carte « Bilan comportemental » | `Bilan_novalien` | Oui | Même format (16:10) et même hauteur que la séance. |
| Services | Carte « Séance individuelle » | `séance individuelle` | Oui | Réglages simples : exposition +8 %, saturation +15 %, contraste léger, balance plus chaude. Rien d'autre n'est modifié. |
| Services | 01 Conseils pré-adoption | `pré adoption` | Oui | Remplace les chiots dans le panier. |
| Services | 03 Rééducation comportementale | `chiens reeduc` | Oui | |
| Services | 04 Renforcement du lien | `Renforcement lien humain chien` | Oui | |
| Services | « Photo collaboration avec Valérie » | `Portrait Valerie_novalien` | Oui | Composition photo portrait + texte (texte dessous sur téléphone). |

Aucun emplacement vide vert ou beige ne reste sur le site (le seul composant qui en contenait encore, `AmandineHome`, n'est utilisé sur aucune page).

**Attention, trois photos sont très petites** : `pré adoption` (443 × 581), `chiens reeduc` (464 × 580), `Renforcement lien humain chien` (387 × 581). Elles sont affichées au plus à 360 px de large pour rester nettes, mais restent un peu douces sur écran Retina. Une version plus grande serait mieux (voir « Informations à demander »).

### Retouches d'Amandine (partie 2)

| Retouche | Fait |
|---|---|
| « éducatrice canine comportementaliste » partout (pages, pied de page, parcours, mentions légales, e-mails, PDF, espace privé) | Oui : 15 remplacements, **0 occurrence restante** (recherche globale). Les autres « canin » (« comportement canin », « éducateur canin ») sont corrects et inchangés. |
| Accueil : « Éducatrice canine comportementaliste, Dijon & alentours » | Oui |
| À propos : sous-titre « … secteur Dijon et ses alentours. » | Oui |
| À propos : « Ma vision de l'éducation » sans grands vides | Oui : titre et citation côte à côte, hauteur du contenu |
| À propos : texte de l'encadré « Mon objectif » | Oui, mot pour mot |
| Hasko : petit titre « Ma certitude », sous-titre « Le premier déclic. » gardé, « sans violence physique et psychologique. » | Oui |
| Laska : « L'empathie pour celles et ceux qui vivent avec un chien », « exceptionnelle… » | Oui |
| Carte Mila après « Le passage à l'acte », avant « Pourquoi Nova Lien ? » | Oui : section claire entre le beige du passage à l'acte et le vert de « Pourquoi Nova Lien ? » ; « Trois chiens » garde bien ses trois cartes |
| « Vous vous reconnaissez dans tout ça ? » sur une ligne | Oui : une ligne à toutes les largeurs. Sur téléphone, le texte descend jusqu'à 10 px à 320 px de large (12 px à 390 px). À juger par Amandine. |
| Services : « … adopter un chiot ou un chien ? » | Oui |
| Services : phrase du terrain qui finit par « De la main à la patte 21 » | Oui |
| Services : texte de collaboration avec Valérie, composition photo + texte | Oui |
| Services : ligne SPA sous les forfaits | Oui, mot pour mot, centrée, 15 px |
| Prix du catalogue après la purge | Oui, vérifiés en base : bilan 50 €, séance 50 €/h, forfaits 150, 238, 360, 425 €. Le bilan et la séance étaient écrits en dur sur la page : ils viennent maintenant aussi du catalogue. |
| Contact : « Stérilisé(e) / castré » | Oui : formulaire, e-mail à Amandine, admin (fiche et demandes) et PDF |
| Contact : signature « NOVA LIEN · Éducatrice canine comportementaliste · Amandine PINTO » | Oui |
| Menu téléphone : logo rond et net | Oui : même logo rond que l'en-tête (le PNG d'origine fait 1080 × 1350, il était écrasé en carré) |
| Menu téléphone : textes plus petits, espacements resserrés, zones tactiles ≥ 44 px | Oui : 20 px, lignes de 52 px |
| En-tête plus compact, logo plus petit | Oui : 40 px sur téléphone |
| Page active, croix, lien, Échap, page bloquée, focus | Oui, testé : focus sur « Fermer », Tab qui boucle, Échap rend le focus au bouton |
| Favicon et icônes | Oui (ci-dessous) |

### Favicon et icônes

- `src/app/favicon.ico` (16, 32, 48), `src/app/icon.png` (96 px, carré, multiple de 48 pour Google), `src/app/apple-icon.png` (180), `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.
- En petit (16 à 96 px) : la **grande patte du logo**, extraite pixel par pixel du logo d'origine, en crème sur un disque vert. Aucun nouveau logo. Au-delà : le logo rond complet.
- Rendu en 16, 32 et 48 px : `docs/mise-en-ligne/captures/favicons-16-32-48.png` (taille réelle en haut, agrandi ×6 en dessous).

---

## 2. Captures

Dans `docs/mise-en-ligne/captures/` :
- `pages/` : 10 pages (accueil, à propos, services, FAQ, contact, merci, mentions légales, confidentialité, connexion, 404) en **téléphone** (390 px), **tablette** (820 px) et **ordinateur** (1440 px), pleine page.
- `en-tete-et-menu-mobile.jpg` : l'en-tête de 1280 à 390 px et le menu ouvert.
- `emails/` : les deux e-mails du formulaire (ordinateur, téléphone, téléphone en mode sombre), les autres modèles et la signature Gmail.

L'espace client et l'admin n'ont pas pu être capturés : la base ne contient plus aucun compte depuis la purge. Seule la page de connexion est capturée. Le test anti-débordement de l'espace et de l'admin (`tests/e2e/overflow.spec.ts`) a besoin des comptes de démo (voir partie 7).

---

## 3. Lighthouse avant et après

Mesuré sur la version de production construite en local (`next build` + `next start`), Lighthouse 13.9.1, profils mobile (4G lente simulée) et ordinateur. La preview Vercel affichait un contrôle anti-robots (« Security Checkpoint ») déclenché par les tests automatiques : les mesures locales sont plus stables et comparables.

Objectifs : 90 minimum partout, 95 en SEO et accessibilité, LCP < 2,5 s, CLS < 0,1. **Tous atteints.**

| Page | Appareil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP | CLS |
|---|---|---|---|---|---|---|---|
| Accueil | Téléphone | 85 → **98** | 96 → **96** | 100 → **100** | 100 → **100** | 4,4 s → **2,3 s** | 0 → **0** |
| Accueil | Ordinateur | 89 → **100** | 95 → **95** | 100 → **100** | 100 → **100** | 2,3 s → **0,5 s** | 0 → **0** |
| À propos | Téléphone | 100 → **99** | 96 → **96** | 96 → **100** | 100 → **100** | 0,9 s → **2,1 s** | 0 → **0** |
| À propos | Ordinateur | 100 → **100** | 95 → **95** | 100 → **100** | 100 → **100** | 0,2 s → **0,4 s** | 0 → **0** |
| Services | Téléphone | 100 → **100** | 96 → **96** | 100 → **100** | 100 → **100** | 0,9 s → **1,4 s** | 0 → **0** |
| Services | Ordinateur | 100 → **100** | 95 → **95** | 100 → **100** | 100 → **100** | 0,2 s → **0,3 s** | 0 → **0** |
| FAQ | Téléphone | 100 → **100** | 96 → **96** | 100 → **100** | 100 → **100** | 0,8 s → **0,9 s** | 0 → **0** |
| FAQ | Ordinateur | 100 → **100** | 95 → **96** | 100 → **100** | 100 → **100** | 0,2 s → **0,2 s** | 0 → **0** |
| Contact | Téléphone | 100 → **100** | 86 → **96** | 100 → **100** | 100 → **100** | 0,8 s → **0,9 s** | 0 → **0** |
| Contact | Ordinateur | 100 → **100** | 86 → **96** | 100 → **100** | 100 → **100** | 0,2 s → **0,2 s** | 0 → **0** |
| Mentions légales | Téléphone | 100 → **100** | 91 → **96** | 100 → **100** | 66 → **100** | 0,8 s → **0,8 s** | 0 → **0** |
| Mentions légales | Ordinateur | 100 → **100** | 91 → **96** | 100 → **100** | 66 → **100** | 0,2 s → **0,2 s** | 0 → **0** |
| Confidentialité | Téléphone | 100 → **100** | 92 → **96** | 100 → **100** | 66 → **100** | 0,8 s → **0,9 s** | 0 → **0** |
| Confidentialité | Ordinateur | 100 → **100** | 91 → **96** | 100 → **100** | 66 → **100** | 0,2 s → **0,2 s** | 0 → **0** |

Les LCP d'À propos et de Services augmentent un peu parce qu'une vraie photo occupe maintenant le haut de la page (avant : du texte ou un emplacement vide). L'accessibilité plafonne à 95-96 à cause du contraste des couleurs de la marque (voir « À valider »). Je referai la mesure sur https://novalien.fr après la mise en ligne.

---

## 4. Problèmes trouvés et corrigés

**Mise en page**
- Services débordait entre 640 et 1180 px (forfaits) : 2 colonnes jusqu'à 1180 px, 1 colonne sous 640 px.
- En-tête sur deux lignes entre 768 et 1024 px : menu mobile dès 1080 px, slogan masqué sous 1240 px.
- Sections en pleine hauteur d'écran (À propos, Services « Comment se passe un accompagnement ») : hauteur du contenu, espacements réguliers.
- Photo du haut d'À propos absente sur téléphone : affichée.
- Contact : les 4 cartes de coordonnées débordaient de 22 px vers 820 px : 2 colonnes sur tablette.
- Pattes décoratives déformées près des bords (règle `max-width: 100%` de Tailwind) : corrigé ; elles restent coupées par leur section, sans défilement.
- « ? » seul en début de ligne : espaces insécables devant « ? ! : ; € » et après « « », dans les pages et les e-mails ; titres équilibrés (`text-wrap: balance`).
- Photos de Hasko et Laska servies en PNG de 2,2 et 6 Mo : WebP de quelques dizaines de Ko.
- Photo de l'accueil servie en pleine largeur d'écran même sur ordinateur (pas de `sizes`) : corrigé.

**Accessibilité**
- Formulaire de contact : étiquettes non reliées aux champs, champs en 15 px (zoom automatique sur iPhone), focus masqué (`outline: none`) : corrigé (16 px, étiquettes reliées, `aria-invalid`, focus visible partout). Champs de la connexion et de l'espace en 16 px sur téléphone.
- Ordre des titres (Services commençait par un `h2`), un seul `h1` par page vérifié sur toutes les pages publiques.
- Liens des pages légales trop peu contrastés et non soulignés : couleur du texte, soulignés en vert.
- `prefers-reduced-motion` respecté ; focus clavier visible sur tout le site.

**Référencement**
- Titres et descriptions uniques, URL canonique `https://novalien.fr/…` sur chaque page, Open Graph et carte Twitter avec une image 1200 × 630 (`public/og-nova-lien.jpg`).
- FAQ : titre propre et **réponses dans le HTML initial** (`<details>`), au lieu d'un composant client qui ne les envoyait pas.
- JSON-LD valide : entreprise locale `ProfessionalService` (nom, téléphone, e-mail, logo, zone Dijon + 30 km, Instagram, Facebook, ville sans adresse de rue), Amandine Pinto, prestations avec les prix du catalogue, FAQ, fil d'Ariane. Ni note ni avis.
- `robots.txt` : seul `/api/` est bloqué. **Choix** : `/admin`, `/espace`, `/connexion`, `/auth` et `/merci` restent explorables mais envoient `noindex` (balise et en-tête `X-Robots-Tag`). Bloqués par `robots.txt`, Google ne verrait pas ce `noindex` et pourrait indexer l'adresse nue à partir d'un lien externe.
- Sitemap : 7 pages publiques indexables. Mentions légales et confidentialité sont désormais indexables (SEO 66 → 100).
- Vraie 404 ; `/tarifs` → `/services#tarifs` (301) ; `novalien.vercel.app` → `novalien.fr` (301), les previews ne sont pas redirigées.

**Sécurité**
- `npm audit` : **une faille critique de Next.js** (dont un contournement du proxy qui protège `/admin`) et des failles élevées (pdf.js, postcss, sharp, zod). Next.js 16.2.6 → 16.5.3, pdf.js 5 → 6 (vérifié sur un PDF généré par le site), correctifs mineurs : **0 vulnérabilité**. Les contrôles côté serveur et la RLS protégeaient de toute façon les données.
- En-têtes ajoutés : `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, CSP limitée (`frame-ancestors`, `base-uri`, `form-action`, `object-src`).
- Vérifié : aucune clé secrète dans le code envoyé au navigateur ni dans l'historique Git ; routes cron 401 sans secret ; API admin, export et PDF 401 sans session ; fichiers privés dans des buckets privés, liens temporaires d'une heure.

**E-mails**
- Base commune pour tous les e-mails (formulaire, espace client, modèles Supabase), signature commune, mode sombre, texte d'aperçu, version texte, bouton compatible Outlook, aucune police externe (les e-mails chargeaient Google Fonts, ce qui transmettait l'IP du destinataire à Google).
- Créneau horaire du formulaire : il était supprimé par l'API avant l'e-mail. Il est conservé.

---

## 5. À valider par Amandine

Textes visibles non modifiés, à trancher :
1. ~~Annulation : 24 h ou 48 h ?~~ **Tranché : 48 heures**, aligné partout (Services, espace client, Réglages, brouillon de CGV).
2. Services, prestation 03 : le petit libellé « Réeducation » n'a pas d'accent sur le deuxième « e ».
3. Éducation chiot : « …sociabilisation, rappel, … » (« socialisation » ? virgule avant les points de suspension).
4. FAQ : la phrase en anglais « Do you see the difference? 😉 ».
5. « De la main à la patte 21 » (carte du terrain) et « De la Main à la Patte 21 » (texte de collaboration) : choisir une écriture.
6. ~~Formulaire de contact : adresse complète~~ **Fait : le champ demande désormais la « Commune ».** Avant : La commune suffit pour vérifier la zone des 30 km ; l'adresse peut être demandée au moment du bilan (moins de données collectées, conforme au principe de minimisation du RGPD).
7. « Paiement : les forfaits sont réglés en une fois » et « Reçu fourni sur demande » : voir partie 6 (rétractation, note obligatoire dès 25 €).
8. « Vous vous reconnaissez dans tout ça ? » tient sur une ligne mais descend à 10 px sur un téléphone de 320 px.
9. Couleurs (proposition, **non appliquée**) : le texte crème sur le vert de la marque (#8f9e63) n'a qu'un contraste de **2,8:1** (minimum recommandé 4,5:1), et le gris des sous-titres (#7a7f6b) 4,0:1. Proposition : un vert un peu plus soutenu **#64733f** pour les fonds sous texte clair (boutons, encadrés : 4,9:1), et #6b7a44 au lieu de #7a7f6b pour les petits textes gris.
10. Photos : confirmer que la photo de Tango (une enfant sur le chien) est bien Amandine enfant et qu'elle accepte de la publier ; confirmer l'accord écrit des personnes reconnaissables (cliente de la photo « Bilan », client de « Séance individuelle », Valérie).

**SEO, 5 idées de contenus utiles** (aucune page par ville) :
1. « Les 15 premiers jours avec un chiot » : propreté, morsures, solitude (éducation chiot).
2. « Chien réactif en laisse : comprendre avant d'agir » (rééducation comportementale).
3. « Comment se passe un bilan comportemental à domicile » avec les photos du bilan.
4. « Adopter à la SPA : les questions à se poser avant » (pré-adoption, lien avec la réduction SPA).
5. « Méthodes positives : ce que dit la science », version longue de la réponse de la FAQ.

**Textes visibles à améliorer pour le référencement** (non appliqués) : le titre principal de l'accueil (« Comprendre votre chien. Renforcer votre lien. ») ne dit pas le métier ni la ville ; le titre de Services (« Comment se passe un accompagnement ? ») non plus ; ajouter « à Dijon » ou « en Côte-d'Or » dans un sous-titre visible aiderait, ainsi qu'une phrase listant les communes desservies sur la page Contact.

---

## 6. Légal, données personnelles et cookies

Je ne suis pas juriste : les points ci-dessous viennent des sources officielles citées et doivent être confirmés par un professionnel.

**Mentions légales (fait)** : « Amandine Pinto EI », entrepreneur individuel (micro-entreprise), nom commercial Nova Lien, SIRET 100 558 188 00023, directrice de la publication Amandine Pinto, hébergeur Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723, États-Unis, +1 559 288 7060), droit applicable corrigé (un consommateur peut saisir le tribunal de son domicile). Adresse publiée : « Dijon (21000) » seulement (choix validé). L'immatriculation (RNE/RCS) et la mention de TVA sont retirées tant qu'elles ne sont pas confirmées. Tout est dans `src/lib/legal.ts` : l'immatriculation et la TVA (`registration`, `vat`), le **médiateur** (bloc masqué tant qu'il est vide) et les crédits photos s'y remplissent sans toucher aux pages.

À faire confirmer : le téléphone de Vercel vient de sa politique DMCA (seule page légale officielle qui en donne un) ; l'adresse « Dijon (21000) » ne suffit pas (la loi demande le domicile ou une adresse de domiciliation) ; « RCS Dijon » seulement si l'extrait RNE indique une activité commerciale ; la déclaration à la DDPP (article L214-6-1 du Code rural) doit être faite.

**Médiateur** : obligatoire (articles L612-1 et suivants du Code de la consommation), amende jusqu'à 3 000 € pour une personne physique. Aucun n'est indiqué tant qu'Amandine n'a pas adhéré. Le lien vers l'ancienne plateforme européenne de règlement des litiges n'est plus à afficher (fermée le 20 juillet 2025).

**Conditions générales de vente** : brouillon **non publié** dans `docs/legal/CGV_BROUILLON.md`, avec `[À COMPLÉTER]`. Point critique relevé : un contrat conclu au domicile du client est « hors établissement » ; l'article L221-10 interdit alors tout paiement pendant 7 jours. Vendre et encaisser un forfait à la fin du bilan à domicile est donc risqué. Délai de rétractation de 14 jours, demande expresse si la séance a lieu avant, formulaire type (R221-1) repris dans le brouillon.

**Confidentialité (fait)** : « adresse postale » au lieu de « commune » ; sous-traitants et transferts hors UE (Supabase en Irlande avec clauses contractuelles types pour les journaux et le support ; Vercel et Resend aux États-Unis, Data Privacy Framework et clauses contractuelles types) ; nouvelles sections enfants, photos et vidéos, observations d'Amandine ; conservation des sauvegardes ; pièces comptables 10 ans ; base légale du formulaire passée en « mesures précontractuelles » (à confirmer). Les suppressions annoncées sont possibles (suppression du dossier dans l'admin, purge des demandes, export par le client). À ajouter si Amandine le décide : suppression d'un compte inactif après 2 ans (recommandation CNIL).

**Cookies (vérifié dans un navigateur neuf)** : sur toutes les pages publiques, aucun cookie, aucun stockage local, aucun service tiers appelé (polices servies par le site, carte en SVG, aucune statistique). **Pas de bandeau**, et aucun outil de statistiques ajouté. Dans l'espace client, les vidéos YouTube ou Vimeo d'exercices peuvent déposer des cookies tiers à la lecture : à mentionner ou à charger au clic.

**Propriété intellectuelle, photos qui ne viennent pas d'Amandine** : `pré adoption`, `chiens reeduc`, `Renforcement lien humain chien` (petites images AVIF, aspect de banque d'images) et la photo d'éducation chiot déjà en place (`puppy-training`) : **source et licence inconnues**. Les crédits s'ajoutent dans `src/lib/legal.ts` (`photoCredits`).

Sources : entreprendre.service-public.gouv.fr/vosdroits/F37351 (mentions obligatoires), F21746 (franchise de TVA), F33338 (médiation), F10029, F31228 ; economie.gouv.fr/dgccrf (médiation de la consommation, délais de rétractation, contrats hors établissement, notes et tickets) ; cnil.fr (cookies et traceurs, droit à l'image, mineurs, effacement, référentiel gestion commerciale) ; legifrance.gouv.fr (LCEN article 1-1, Code de commerce R526-27, Code rural L214-6-1, Code de la consommation L221-10, L221-18, L221-25, L221-28, L612-1) ; vercel.com/legal (privacy-policy, dpa, dmca-policy), supabase.com (privacy, dpa, subprocessor-list), resend.com/legal (privacy-policy, dpa). Légifrance refuse les lectures automatiques : relire les articles sur le site avant publication.

---

## 7. Accès d'Amandine

- `/admin` n'a aucun lien sur le site public ; il redirige sans session vers `/connexion?next=/admin` puis revient sur `/admin`. Testé aussi : session falsifiée renvoyée vers la connexion, déconnexion, mot de passe oublié (message identique que le compte existe ou non), mauvais mot de passe.
- Contrôles serveur et RLS : déjà vérifiés en conditions réelles avant la purge (42 écritures interdites bloquées, aucune lecture admin possible pour un client). Le refus d'un compte client sur `/admin` repose sur `requireAdmin` (redirection vers `/espace`) : non retesté avec un vrai compte, la base n'en contient plus.
- Guide d'une page : `docs/GUIDE_AMANDINE.md`. Guide Google (Search Console par DNS, sitemap, fiche Business Profile sans adresse publique, textes prêts à coller) : `docs/seo/GOOGLE.md`.

## E-mails (partie 4 et consigne du formulaire)

- Base commune `src/lib/email/layout.ts`, utilisée par : demande reçue par Amandine, confirmation au visiteur, invitation, rendez-vous, rappel de séance, compte rendu disponible, rappels d'exercices, e-mails admin, et les 4 modèles Supabase (générés par `scripts/email-templates.ts`).
- Formulaire : objet « Votre demande a bien été reçue », créneaux « Mardi 22/12/2026, matin, 9h à 11h » (date sans décalage de fuseau, rien en trop si l'horaire est vide), aucun téléphone ni invitation à répondre dans la confirmation, « Répondre à » vers Amandine.
- Les rappels se coupent dans « Mon compte » > Notifications (lien direct en bas des e-mails clients).
- Rendu contrôlé dans un navigateur (clair, sombre, ordinateur, téléphone) : `docs/mise-en-ligne/captures/emails/`. Gmail, Apple Mail et Outlook réels ne peuvent pas être testés d'ici : la structure suit leurs contraintes (tableaux, styles en ligne, VML pour le bouton Outlook, logo PNG aux coins transparents donc rond même sans `border-radius`).
- **Logo des e-mails et de la signature Gmail** : `https://novalien.fr/email/logo-nova-lien.png`, disponible seulement après la mise en production. Avant, il apparaît cassé.
- **Modèles Supabase** : essai à blanc fait, seuls les contenus des 4 modèles changeraient (SMTP, redirections, limites et inscriptions inchangés). Ils seront envoyés juste après le merge, avec un nouvel essai à blanc juste avant.
- Signature Gmail : `docs/signature/signature-gmail.html` (bouton « Copier la signature », 1 313 caractères) et `docs/signature/INSTALLATION.md`. Non publiée sur le site. À installer après la mise en production.

---

## 8. Informations à me demander

1. Adresse postale complète de l'entreprise (ou adresse de domiciliation).
2. Extrait RNE : activité commerciale, artisanale ou libérale (ajout éventuel de « RCS Dijon »).
3. Médiateur de la consommation choisi, après adhésion (nom, adresse, site).
4. Déclaration DDPP faite ou non.
5. Délai d'annulation définitif (24 h ou 48 h) et sort de la séance.
6. Durée de validité des forfaits, barème au-delà de 30 km, parcours de vente des forfaits (au domicile ou à distance).
7. Source et licence des photos de pré-adoption, rééducation, renforcement du lien et éducation chiot, ou des versions plus grandes (au moins 1 000 px de large).
8. Accord de publication des personnes reconnaissables sur les photos (dont la photo d'enfant de Tango).
9. Assurance responsabilité civile professionnelle, si Amandine souhaite l'afficher (rien n'est inventé).
10. Compte Google propriétaire pour la Search Console et la fiche d'établissement, et horaires à afficher.

---

## 9. Ce qui bloque la mise en ligne, et ce qui peut attendre

**Bloque (à décider avant ou au moment du GO PROD)**
- Mentions légales : l'adresse complète manque (« Dijon (21000) » seul ne suffit pas) et le médiateur n'est pas désigné. Le site peut techniquement partir sans, mais il ne sera pas en règle tant que ces deux informations manquent.
- Rien d'autre ne bloque techniquement : build, tests, sécurité, performances et contenus sont prêts.

**Au moment du GO PROD (prévu dans la procédure)**
- Noter le déploiement de production actuel, merger, vérifier `novalien.fr` (pages, photos, formulaire avec un envoi réel, sitemap, redirections, `/admin`), puis envoyer les modèles Supabase (essai à blanc d'abord) et créer le compte d'Amandine.

**Peut attendre**
- CGV (brouillon prêt, à faire relire), couleur de contraste, photos en plus grande taille, crédits photos, contenus SEO, Search Console et fiche Google, signature Gmail, vidéos YouTube ou Vimeo chargées au clic dans l'espace client.
- Test anti-débordement de l'espace client et de l'admin : il demande des comptes de démo ; à relancer sur un projet Supabase de test (`npm run test:e2e:isolated`), jamais sur la base de production.


## 10. Dernières retouches et mise en production (20/12/2026)

1. **Formulaire** : après l'envoi, la page remonte sur le bloc « Message envoyé ! », entièrement visible sous l'en-tête, et le focus y est placé (rôle `status`). En cas d'erreur, même chose sur le message d'erreur (rôle `alert`), les champs restent remplis. « Je vous répondrai ». Testé sur 390 et 1440 px, Chrome et Safari (`tests/public/menu-form.spec.ts`, réponse simulée).
2. **E-mail de confirmation** : mêmes éléments que celui d'Amandine (titres de rubrique foncés, carte beige, puces vertes), textes inchangés. Le bouton garde son vert dans les applis Gmail en mode sombre (fond doublé d'un dégradé uni, que Gmail n'inverse pas). Captures clair, Apple Mail sombre et simulation Gmail sombre : `captures/emails/confirmation-visiteur-clair-sombre.jpg` et `demande-amandine-clair-sombre.jpg`. Limite : pas de vraie boîte Gmail ni Apple Mail ouverte ici, le mode sombre Gmail est simulé (luminosité inversée, teinte conservée).
3. **Menu mobile** : un seul en-tête, le menu s'ouvre dessous. Le bouton du menu devient la croix, au même endroit. Logo, nom et baseline ne bougent pas d'un pixel (vérifié par test de 320 à 1024 px). Baseline « Comprendre votre chien, renforcer votre lien » sur une ligne dès 320 px (9,8 px à 320, 12 px au plus), sans toucher le bouton. Capture : `captures/en-tete-mobile-ferme-ouvert.jpg`.
4. **Photo « Séance individuelle »** : refaite depuis l'original (balance des blancs moins jaune, +10 % de lumière, saturation −14 %, léger contraste). Comparaison : `captures/seance-et-bilan-cote-a-cote.jpg`.
5. **FAQ sur téléphone** : marges latérales de 14 px, bulles à 16 px de marge intérieure, « + » en haut à droite sur la ligne de la question, réponse sur toute la largeur. Seligman et métaphore resserrés, cartes en une colonne sous 520 px. « Do you see the difference? 😉 » conservé.
6. **Carte** : un seul composant (`src/components/ZoneMap.tsx`, données dans `src/lib/zone.ts`) pour l'accueil, le contact et la nouvelle page. Saint-Julien ajouté au nord-est de Dijon (à l'est d'Ahuy, au nord de Saint-Apollinaire, au sud-ouest de Mirebeau), et dans la liste des communes. Aucun chevauchement : `captures/carte-zone-intervention.png`.
7. **Annulation** : 48 h partout. Le réglage en base disait déjà 48 heures, aucune donnée modifiée.
8. **Commune** au lieu d'Adresse : formulaire (obligatoire), e-mail d'Amandine, fiche de la demande dans l'admin, politique de confidentialité. Même colonne `address` en base, aucune migration. Les PDF n'affichent pas ce champ.
9. **Mentions légales** : « Dijon (21000) », SIRET conservé, TVA et immatriculation retirées, médiateur toujours masqué.
10. **« Après le commerce, l'évidence. »** : titre à gauche, les trois paragraphes à droite (une colonne sous 1024 px).

**Référencement local** : page `/zone-intervention` (« Éducatrice canine à Dijon et dans un rayon de 30 km ») avec la carte, 26 communes en texte classées en 5 secteurs, les lieux de séance, les frais au-delà de 30 km, les prestations avec liens et le bouton de contact. Textes repris du site. Liens dans le pied de page et sous les deux cartes, pas dans le menu. Titre, description, URL canonique, image de partage, fil d'Ariane, sitemap. `areaServed` contient toutes les communes affichées, dont Saint-Julien. Pas de page par commune.

**Vérifications** : tsc, lint (0 erreur), 76 tests unitaires, build, 274 tests des pages publiques (320 à 1920 px et paysage, Chrome et Safari : débordement, images, h1, menu, FAQ ouverte, formulaire). Le test d'isolation RLS échoue faute de comptes de démonstration (supprimés lors de la purge) : il n'est pas lié à ces retouches et l'isolation avait été vérifiée avant la purge.

### Mise en production (20/12/2026)

- Déploiement précédent, pour revenir en arrière : `dpl_F2QeBu5QfGajDW3ff1zBEYrWjYTs` (commit 573f4bd).
- `main` avancé sur `espace-prive` (avance rapide, sans conflit), déployé : `dpl_7BEY5jHBRNUkAWuaFBj4XSf9s2W8` (74d81c5), puis 753b220 (modèles d'e-mails seulement).
- Contrôles sur https://novalien.fr : 8 pages en 200, logo des e-mails et image de partage en 200, www → apex (308), novalien.vercel.app → novalien.fr (301), /tarifs → /services#tarifs (301), /admin et /espace → /connexion, robots.txt et sitemap (8 pages dont /zone-intervention), `index, follow`, aucun lien public vers l'espace privé. 274 tests des pages publiques passés sur le site en ligne (Chrome et Safari).
- Envoi réel du formulaire sur novalien.fr (visiteur : adresse de test Resend `delivered@resend.dev`, message « TEST ») : réponse 200, `email_status = sent`, bloc « Message envoyé ! » affiché. Demande supprimée ensuite.
- Demandes de test supprimées : « Ceci est un test » (18:12) et la demande « TEST Mise en ligne ». Laissée en base : la demande « Val Gir » du 20/12 à 17:21 (message « DEE… », sans le mot TEST).
- Modèles Supabase : essai à blanc (seuls les 4 modèles différaient), envoi, nouvelle comparaison : tout est à jour.
- Compte d'Amandine : `admin:create` lancé avec https://novalien.fr. Invitation envoyée, rôle administratrice.
