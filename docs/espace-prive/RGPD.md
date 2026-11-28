# Registre des traitements (mini-registre RGPD) : NOVA LIEN

Responsable de traitement : Amandine Pinto, NOVA LIEN, Dijon (21000). Contact : amandine.novalien@gmail.com.
Statut : micro-entreprise, pas de DPO obligatoire. Dernière mise à jour : novembre 2026.

## Traitement 1 : demandes de premier contact (site public)
| Élément | Contenu |
|---|---|
| Finalité | Répondre aux demandes, proposer un bilan |
| Base légale | Consentement (case du formulaire) |
| Personnes | Prospects |
| Données | Identité, téléphone, e-mail, commune, informations sur le chien, description de la situation, disponibilités |
| Destinataires | Amandine Pinto ; sous-traitants : Vercel (hébergement), Resend (e-mails) |
| Conservation | 3 ans après le dernier échange |
| Sécurité | HTTPS, aucune base de données (envoi direct par e-mail), échappement HTML des saisies |

## Traitement 2 : suivi de l'accompagnement (espace privé)
| Élément | Contenu |
|---|---|
| Finalités | Suivi éducatif (fiche du duo, comptes rendus, exercices, progression), organisation des rendez-vous, communication |
| Bases légales | Exécution du contrat (suivi, rendez-vous) ; consentement (notifications e-mail, publication d'un avis) ; intérêt légitime (sécurité) |
| Personnes | Clients et membres de leur foyer mentionnés |
| Catégories de données | Coordonnées ; composition du foyer (dont âges des enfants) ; informations sur le chien (y compris santé déclarée du chien) ; observations de séance ; objectifs et ressentis exprimés par le client ; photos et vidéos ; forfaits et modes de paiement (aucune donnée bancaire) ; données de connexion ; journal des modifications |
| Données sensibles (art. 9) | Aucune collectée volontairement. Les ressentis (« inquiet, coupable… ») portent sur la relation au chien. Consigne : ne pas consigner d'informations de santé de l'humain dans les notes |
| Notes privées | Invisibles dans l'application pour le client mais **communicables sur demande d'accès** : à rédiger de façon factuelle et professionnelle (rappel affiché dans l'interface) |
| Destinataires | Amandine Pinto (administratrice) ; le client pour son propre dossier |
| Sous-traitants | Supabase (base, authentification, stockage) : UE, Irlande (eu-west-1) ; Vercel (hébergement, fonctions `cdg1` Paris) ; Resend (e-mails, encadré par des clauses contractuelles types) |
| Transferts hors UE | Possibles pour Vercel et Resend (sociétés américaines) : encadrés par le Data Privacy Framework et/ou des clauses contractuelles types. À vérifier dans les DPA de chaque prestataire |
| Conservation | Durée de l'accompagnement + 3 ans après la fin (archivage), puis suppression ou anonymisation. Réglable dans Admin > Réglages ; liste « Dossiers à purger ». **À valider par Amandine** |
| Consentement | Case non précochée à la première connexion, horodatée, avec version du texte (`client_preferences.rgpd_consent_at` et `rgpd_consent_version`) |
| Droits | Accès et portabilité (export JSON client depuis « Mon compte », export complet admin) ; rectification (sur demande, ou objectifs modifiables directement) ; effacement (demande depuis « Mon compte », suppression en cascade côté admin : base, fichiers, compte) ; opposition ; retrait du consentement (préférences de notification) |
| Sécurité | RLS sur toutes les tables, tests d'isolation automatisés ; buckets privés et URLs signées (1 h) ; clé secrète uniquement côté serveur ; mots de passe de 10 caractères minimum ; `noindex` et `X-Robots-Tag` sur les routes privées ; journal des modifications |

## Traitement 3 : avis clients (témoignages)
| Élément | Contenu |
|---|---|
| Finalité | Publier des avis sur le site |
| Base légale | Consentement (dépôt volontaire, publication après validation) |
| Données publiées | Prénom (ou signature choisie), nom du chien, texte |
| Conservation | Jusqu'au retrait demandé par le client ou par Amandine |

## Traitement 4 : « Mes exercices » (suivi entre les séances)
| Élément | Contenu |
|---|---|
| Finalités | Aider le client à s'entraîner entre deux séances ; permettre à Amandine de suivre l'assiduité, les ressentis et les blocages ; rappels d'entraînement |
| Bases légales | Exécution du contrat (exercices, coches, échanges) ; consentement (rappels par notification ou e-mail, choisis et coupables à tout moment dans « Mon compte ») |
| Données | Coches datées (jour, créneau), ressenti (facile, mitigé, difficile), notes libres, prénom de la personne qui a fait l'exercice (« Fait par », saisi par Amandine dans la fiche du duo), photos et vidéos envoyées, messages, demandes de niveau, pauses (dates et motif facultatif, par exemple « chien malade »), jours choisis, heure et jours de rappel, abonnement push (adresse technique du service de notification, clés de chiffrement, navigateur) |
| Minimisation | Le contenu d'une notification push ne contient que le nom du chien et le titre des exercices. Aucune géolocalisation : les photos sont réencodées dans le navigateur (EXIF supprimé) ; les vidéos ne sont pas réencodées, mais leurs métadonnées (dont la position) sont neutralisées avant l'envoi (traitement 6) |
| Destinataires | Amandine ; le client pour son propre duo ; services push (Apple, Google, Mozilla) pour l'acheminement chiffré, uniquement si le client active les notifications |
| Conservation | Comme le dossier (traitement 2). Un abonnement push est supprimé dès qu'il est refusé par le service (appareil désabonné) ou à la demande du client (« Couper sur cet appareil ») |
| Droits | Inclus dans l'export (`exercises`, `exercise_logs`, `exercise_threads`, `exercise_messages`, `pauses`, `reminder_preferences`) ; suppression en cascade avec le dossier |
| Sécurité | RLS sur les 13 nouvelles tables (tests automatisés) ; le client ne peut ni modifier un niveau, ni une consigne, ni un modèle ; les médias vont dans `media/{duo}/exercises/`, bucket privé, URLs signées |

## Traitement 5 : demandes de contact du site
| Élément | Contenu |
|---|---|
| Finalité | Répondre aux demandes envoyées depuis le formulaire de contact du site, puis, si la personne le souhaite, ouvrir son dossier |
| Base légale | Mesures précontractuelles prises à la demande de la personne (case de consentement cochée et horodatée) |
| Données | Nom, téléphone, e-mail, adresse ou commune, chien (nom, race, âge, sexe, stérilisation), prestations souhaitées, message, disponibilités, statut et notes d'Amandine, date du dernier échange, état de l'envoi de l'e-mail |
| Destinataires | Amandine seulement (table `contact_requests` sans aucune règle d'accès pour les clients ni les visiteurs : écriture par la route serveur, lecture par l'admin) ; Resend pour l'e-mail de notification |
| Conservation | 3 ans après le dernier échange (réglable dans Admin > Réglages), puis listée dans « À purger ». Une demande transformée en dossier suit ensuite la durée du dossier. **À valider par Amandine** |
| Information | Mention ajoutée dans la page Confidentialité du site |

## Traitement 6 : notifications, demandes et suivi dans l'espace client
| Élément | Contenu |
|---|---|
| Finalité | Prévenir le client (cloche, e-mail selon sa préférence, push s'il l'a activé) ; lui permettre de signaler une correction, d'annoncer une absence, de demander une suite, de réévaluer sa charge mentale, de mettre à jour ses coordonnées |
| Base légale | Exécution du contrat ; consentement pour l'e-mail et le push (réglables dans « Mon compte ») |
| Données | `client_notifications` (titre, texte, lien, lu le) ; `client_requests` (type, message, disponibilités, statut et issue côté admin) ; `problem_checkins` (note de 0 à 10, date) ; `resource_favorites` ; préférence de contact ; dates de visite guidée et de dernière visite des ressources ; « Votre ressenti » (attitude de l'humain), masqué par défaut au client (`duo_problem_private`) |
| Destinataires | Le client pour son propre duo, Amandine ; jamais un autre client (tests d'isolation automatisés) |
| Conservation | Comme le dossier (traitement 2), suppression en cascade |
| Droits | Inclus dans l'export du dossier |
| Agenda d'Amandine (ICS) | Le flux d'abonnement ne contient que prénom, nom du chien, type et lieu du rendez-vous, jamais e-mail ni téléphone. Adresse secrète (jeton de 48 caractères, régénérable) |
| Vidéos | Les métadonnées des vidéos (position GPS, modèle, date) sont désormais neutralisées dans le navigateur avant l'envoi |

## Procédures
- **Demande d'accès** : Admin > dossier > « Export » (JSON complet, notes privées incluses) ; réponse sous un mois.
- **Demande d'effacement** : Admin > dossier > zone « Supprimer définitivement le dossier » (nom à retaper). Supprime la base (cascade), les fichiers du Storage et le compte de connexion.
- **Violation de données** : notifier la CNIL sous 72 h si risque pour les personnes (notifications.cnil.fr), informer les clients concernés si risque élevé.
