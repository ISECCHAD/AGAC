# Guide de déploiement

Ce guide décrit comment mettre en ligne AGAC Intelligence. Il y a deux cibles :

| Cible | Adresse | À quoi elle sert | Données |
|---|---|---|---|
| **Aperçu public** | `https://isecchad.github.io/AGAC/` | Montrer l'avancement. Bandeau « aperçu », pas d'indexation. | Mode local, sans Supabase ni comptes. |
| **Production** | `https://agac-intelligence.org` | Le site officiel. | Supabase : comptes, CMS, formation, assistant. |

Prérequis communs : Node **20.19 ou plus récent** (Vite 7), puis `npm ci`.

## 1. Avant tout déploiement

Une version ne part en ligne que si toutes les vérifications passent.

```bash
npm run build
```
```bash
npx vite preview --port 4173 --strictPort
```

Dans un second terminal :

```bash
npm run test:db && npm run test:unit && npm run test:assistant
```
```bash
npm run test:e2e && npm run test:a11y && npm run test:csp
```

Pour les parcours connectés (API Supabase simulée) :

```bash
npm run build:supabase-mock
```
```bash
npx vite preview --outDir dist-mock --port 4174 --strictPort
```
```bash
npm run test:e2e:supabase
```

Les tests navigateur utilisent Playwright avec Chromium. `npm run test:hydration`, `npm run test:responsive` et `npm run test:links` portent sur la version d'aperçu : lancez-les après `npm run build:pages` (section 2).

## 2. Aperçu public (GitHub Pages)

GitHub Pages publie le contenu de la branche `gh-pages`. Aucune action GitHub n'est nécessaire : chaque envoi sur `gh-pages` déclenche la publication « pages build and deployment ».

### Construire

```bash
git checkout main && git pull
```
```bash
npm run build:pages
```

`scripts/build-pages.mjs` produit `dist-pages/` :

- le site sous le préfixe `/AGAC/`, en mode local, avec le bandeau d'aperçu ;
- une page HTML complète par page publique (contenu pré-rendu, visible avant le JavaScript) ;
- seulement les logos de partenaires dont l'usage est autorisé dans `src/content/partners.seed.ts` ;
- `404.html` (copie de l'application, car GitHub Pages n'a pas de réécriture d'URL), `robots.txt` qui interdit l'indexation et `.nojekyll`.

### Publier

Depuis la racine du dépôt, avec un arbre de travail séparé pour ne pas toucher à `main` :

```bash
git fetch origin gh-pages
```
```bash
git worktree add ../agac-gh-pages origin/gh-pages
```
```bash
cd ../agac-gh-pages && git rm -rq . && cp -r ../agac-intelligence/dist-pages/. . && rm -f _headers _redirects
```
```bash
git add -A && git commit -m "Publication : <résumé>, main <sha court>"
```
```bash
git push origin HEAD:gh-pages
```
```bash
cd ../agac-intelligence && git worktree remove --force ../agac-gh-pages
```

Remplacez `agac-intelligence` par le nom de votre dossier si besoin. `_headers` et `_redirects` sont retirés car GitHub Pages ne les lit pas.

### Vérifier

1. Dans l'onglet **Actions** du dépôt, l'exécution « pages build and deployment » du commit doit finir en succès. En cas d'erreur 500 de GitHub, renvoyez un commit vide sur `gh-pages`.
2. Ouvrez `https://isecchad.github.io/AGAC/fr` et `/AGAC/en`, en vidant le cache si l'ancienne version s'affiche.
3. Basculez FR ↔ EN sur deux ou trois pages et ouvrez une page profonde directement (par exemple `/AGAC/fr/partenaires`).

### Revenir en arrière

Chaque publication est un commit de `gh-pages`. Pour remettre la version précédente :

```bash
git fetch origin gh-pages && git log --oneline origin/gh-pages | head
```
```bash
git push origin <sha de la version voulue>:gh-pages --force-with-lease
```

## 3. Production

### Supabase

Suivez `SUPABASE-SETUP.md`. En résumé :

1. Créer le projet et appliquer **toutes** les migrations de `supabase/migrations/`, dans l'ordre, de `0001` à `0012`. Elles sont non destructives.
2. Régler l'authentification (URL du site, confirmation de l'adresse, mots de passe de 10 caractères, SMTP personnalisé).
3. Créer le premier administrateur, puis un second.
4. Si l'assistant est activé : clé Anthropic en **secret de fonction**, jamais dans le site, puis `supabase functions deploy assistant` avec la vérification JWT active.

### Hébergeur

Vercel, Netlify et Cloudflare Pages sont prêts :

| Fichier | Rôle |
|---|---|
| `vercel.json` | Vercel : en-têtes de sécurité, URL propres, renvoi des chemins inconnus vers l'application (sauf `assets/`, `brand/`, `partners/`, `photos/`). |
| `public/_headers` | Netlify, Cloudflare Pages : les mêmes en-têtes. |
| `public/_redirects` | Netlify, Cloudflare Pages : renvoi des chemins inconnus vers l'application. |

Réglages à faire chez l'hébergeur :

- commande de build : `npm run build` ; dossier publié : `dist` ;
- variables : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL=https://agac-intelligence.org` ;
- **jamais** la clé `service_role` dans une variable `VITE_` : elle serait envoyée à tous les navigateurs ;
- Chromium disponible au build pour pré-rendre les en-têtes de pages. Sans lui, le build réussit quand même et l'affiche dans le journal.

Sur un autre hébergeur, recopiez les valeurs de `public/_headers` dans ses réglages d'en-têtes.

### Après la mise en ligne

Suivez la section 4 de `LAUNCH-CHECKLIST.md` : `robots.txt`, `sitemap.xml`, en-têtes (`curl -I https://agac-intelligence.org/fr`), parcours de compte complet, Lighthouse.

### Revenir en arrière

Les hébergeurs gardent les versions précédentes : sur Vercel, « Promote to Production » sur un déploiement antérieur ; sur Netlify, « Publish deploy ». Les migrations Supabase ne se défont pas automatiquement : n'en appliquez une qu'après avoir lu son en-tête, et jamais de migration destructive sans accord écrit.

## 4. Mettre à jour les contenus sans redéployer

Avec Supabase, les actualités, la bibliothèque, les formations, les quiz, les opportunités, les communautés et les partenaires se gèrent depuis `/fr/admin/…`. Seuls ces éléments demandent un nouveau build :

- les textes fixes des pages (`src/content/`, `src/pages/`) ;
- les photos et vidéos (`public/photos/`, registre `src/content/photos.ts`, `docs/VIDEO-ASSETS.md`) ;
- les données d'émissions (`npm run data:emissions`, voir `SUPABASE-SETUP.md`).

Toute photo ou vidéo ajoutée doit avoir une licence vérifiée et un crédit dans le registre. Pas d'image d'un tiers sans autorisation écrite.
