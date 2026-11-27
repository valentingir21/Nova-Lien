# PLAN : modifs du site + espace privé NOVA LIEN

> Si le contexte est compacté : relire ce fichier et DECISIONS.md avant de reprendre.
> Branches : `modifs-site` (phase 1), `espace-prive` (phases 2 à 6, créée depuis `modifs-site`). Jamais `main`.

## Phase 0 : cadrage
- [x] Analyse de l'existant, questions, réponses reçues
- [x] Lien Supabase vérifié (projet NovaLien, eu-west-1, aucune migration)
- [x] .gitignore (dossier sans titre, settings.local, prompt, images)

## Phase 1 : site public (branche `modifs-site`)
- [x] Constante SITE_URL + EMAIL_FROM (src/lib/site.ts), metadataBase, sitemap, robots, e-mails
- [x] Annexe A : Accueil
- [x] Annexe A : À propos (dont carte MILA, Hasko, Laska, Tango)
- [x] Annexe A : Services (forfaits, paiement, acompte, photo Valérie)
- [x] Annexe A : FAQ
- [x] Annexe A : Contact
- [x] Passes globales : vouvoiement, « dog parent », tirets cadratins / demi-cadratins
- [x] « éducatrice canin » visible, « canine » en SEO
- [x] Sitemap sans /tarifs ; robots Disallow /espace /admin /connexion
- [x] Build + tsc + lint + captures desktop / mobile
- [x] Push `modifs-site`

## Phase 2 : fondations (branche `espace-prive`)
- [x] Dépendances (@supabase/ssr, supabase-js, lucide-react, motion, @react-pdf/renderer…)
- [x] Variables d'env renommées + .env.example
- [x] Migrations : schéma, RLS, storage, triggers audit / updated_at, index
- [x] db push sur le projet distant
- [x] Seed démo (npm run seed:demo) + purge (npm run seed:purge) + admin:create
- [x] Tests RLS (isolation A/B, notes privées, brouillons)
- [x] Clients Supabase (server, browser, admin), proxy.ts, gardes de rôle
- [x] Auth : connexion, magic link, mot de passe oublié, définir mot de passe, déconnexion, première connexion
- [x] Tokens + composants de base (Card, Button, Collapsible, AutosaveField, Badge, Slider, CheckboxGroup, Upload, EmptyState, Skeleton, Toast)

## Phase 3 : admin
- [x] Tableau de bord
- [x] Dossiers clients (liste, recherche, filtres)
- [x] Création de dossier (assistant) + invitation
- [x] Fiche du duo (A à E, autosave, historique)
- [x] Forfaits, rendez-vous (calendrier), lieux
- [x] Éditeur de compte rendu (modèles, devoirs, médias, publication, aperçu, PDF, notes privées)
- [x] Ressources, modèles, témoignages, réglages, ajout rapide, voir comme le client

## Phase 4 : client
- [x] Layout + nav (onglets bas mobile)
- [x] Accueil (maquette ++)
- [x] Mon duo, Rendez-vous (.ics, confirmer), Mes séances (devoirs, retour), Nos objectifs (+ frise), Mon forfait, Mes ressources, Mon compte

## Phase 5 : notifications, PDF, historique, témoignages
- [x] sendNotification + templates e-mail + notification_log (skipped)
- [x] Cron J-2 (vercel.json)
- [x] PDF compte rendu + fiche duo
- [x] Témoignages publiés sur le site public

## Phase 6 : RGPD, PWA, finitions
- [x] /confidentialite mise à jour, RGPD.md, export / suppression
- [x] PWA (manifest, icônes, hors-ligne)
- [x] Tests unitaires + e2e
- [x] Relecture textes
- [x] RAPPORT_FIN.md
