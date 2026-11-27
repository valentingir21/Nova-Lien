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
- [ ] Dépendances (@supabase/ssr, supabase-js, lucide-react, motion, @react-pdf/renderer…)
- [ ] Variables d'env renommées + .env.example
- [ ] Migrations : schéma, RLS, storage, triggers audit / updated_at, index
- [ ] db push sur le projet distant
- [ ] Seed démo (npm run seed:demo) + purge (npm run seed:purge) + admin:create
- [ ] Tests RLS (isolation A/B, notes privées, brouillons)
- [ ] Clients Supabase (server, browser, admin), proxy.ts, gardes de rôle
- [ ] Auth : connexion, magic link, mot de passe oublié, définir mot de passe, déconnexion, première connexion
- [ ] Tokens + composants de base (Card, Button, Collapsible, AutosaveField, Badge, Slider, CheckboxGroup, Upload, EmptyState, Skeleton, Toast)

## Phase 3 : admin
- [ ] Tableau de bord
- [ ] Dossiers clients (liste, recherche, filtres)
- [ ] Création de dossier (assistant) + invitation
- [ ] Fiche du duo (A à E, autosave, historique)
- [ ] Forfaits, rendez-vous (calendrier), lieux
- [ ] Éditeur de compte rendu (modèles, devoirs, médias, publication, aperçu, PDF, notes privées)
- [ ] Ressources, modèles, témoignages, réglages, ajout rapide, voir comme le client

## Phase 4 : client
- [ ] Layout + nav (onglets bas mobile)
- [ ] Accueil (maquette ++)
- [ ] Mon duo, Rendez-vous (.ics, confirmer), Mes séances (devoirs, retour), Nos objectifs (+ frise), Mon forfait, Mes ressources, Mon compte

## Phase 5 : notifications, PDF, historique, témoignages
- [ ] sendNotification + templates e-mail + notification_log (skipped)
- [ ] Cron J-2 (vercel.json)
- [ ] PDF compte rendu + fiche duo
- [ ] Témoignages publiés sur le site public

## Phase 6 : RGPD, PWA, finitions
- [ ] /confidentialite mise à jour, RGPD.md, export / suppression
- [ ] PWA (manifest, icônes, hors-ligne)
- [ ] Tests unitaires + e2e
- [ ] Relecture textes
- [ ] RAPPORT_FIN.md
