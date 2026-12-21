# Anciennes icônes : la patte

Jusqu'au 21/12/2026, l'onglet du navigateur et les résultats Google montraient une patte blanche sur un rond vert. Ces deux fichiers sont gardés ici, hors du site (le dossier `docs/` n'est pas servi aux visiteurs) :

- `favicon.ico` : 16, 32 et 48 px ;
- `icon.png` : 96 px.

Depuis, toutes les icônes montrent le logo rond complet de Nova Lien (script `scripts/generate-icons.mjs`).

## Remettre la patte si Amandine préfère cette version

```bash
cp docs/icones-patte/favicon.ico src/app/favicon.ico
cp docs/icones-patte/icon.png src/app/icon.png
```

Puis build, commit et mise en production comme d'habitude. Seuls l'onglet et Google changent ainsi.

Les autres icônes (`src/app/apple-icon.png` et les fichiers de `public/icons/`, utilisés par l'iPhone et par l'application installée) n'ont jamais montré la patte : elles montraient le logo en carré plein. Pour les remettre aussi telles qu'elles étaient :

```bash
git checkout 8506463 -- src/app/apple-icon.png public/icons/
```
