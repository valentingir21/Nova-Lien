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

## Procédures
- **Demande d'accès** : Admin > dossier > « Export » (JSON complet, notes privées incluses) ; réponse sous un mois.
- **Demande d'effacement** : Admin > dossier > zone « Supprimer définitivement le dossier » (nom à retaper). Supprime la base (cascade), les fichiers du Storage et le compte de connexion.
- **Violation de données** : notifier la CNIL sous 72 h si risque pour les personnes (notifications.cnil.fr), informer les clients concernés si risque élevé.
