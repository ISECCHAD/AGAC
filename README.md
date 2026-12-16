# AGAC Intelligence

Infrastructure panafricaine d'intelligence et de gouvernance climatiques d'ISEC CHAD, née de l'Académie de Gouvernance et d'Activisme Climatique (AGAC).
A Pan-African Climate Intelligence and Governance Infrastructure by ISEC CHAD.

Cinq espaces : **AGAC Intelligence**, **AGAC Formation**, **AGAC Data Lab**, **AGAC Connect** et **AGAC Innovations, Opportunities and Market Place** (mécanisme de financement ; micro-subventions et financement catalytique en préparation, l'annuaire d'opportunités est en ligne). AGAC Connect comprend une sous-partie « L'intelligence artificielle au service de la gouvernance publique » (AGAC AI Policy Engine, Digital Twin for Climate and Youth in Africa, Digital Identity Framework, AGAC Diplomatic Corps), toutes en préparation. Ensemble, ils forment une architecture en boucle fermée : données, renforcement des capacités, réseau, innovation, financement. Le site est en français par défaut (`/fr`), en anglais (`/en`) et en arabe (`/ar`, de droite à gauche).

React 18 · TypeScript · Vite 7 · Tailwind CSS · React Router 7 · Supabase (PostgreSQL, Auth, Edge Functions).

- Aperçu public : https://isecchad.github.io/AGAC/ (mode local, sans comptes)
- Production prévue : https://agac-intelligence.org

## Démarrer

Node 20.19 ou plus récent.

```bash
npm ci
npm run dev        # http://localhost:5173 → /fr
npm run build      # vérification des types, build de production, en-têtes de pages pré-rendus
npm run build:pages   # aperçu GitHub Pages dans dist-pages/ (pages pré-rendues en entier)
```

Sans variables d'environnement, le site tourne en **mode local** : toutes les pages publiques fonctionnent, les comptes sont annoncés comme « pas encore ouverts » et l'administration des partenaires est un prototype limité au navigateur. Pour brancher Supabase, voir `docs/SUPABASE-SETUP.md`.

Outils de données :

```bash
npm run gen:geo         # régénère les tracés de la carte d'Afrique (Natural Earth)
npm run gen:seed        # régénère le SQL du registre des partenaires depuis src/content/partners.seed.ts
npm run data:emissions  # rafraîchit les données d'émissions (Our World in Data, commit épinglé, CC BY 4.0)
```

## Tests

| Commande | Ce qui est vérifié |
|---|---|
| `npm run test:db` | 247 tests de sécurité et de règles métier sur le vrai schéma SQL (PGlite) : RLS, publication, quiz notés côté serveur, certificats. |
| `npm run test:unit` | Les redirections après connexion ne mènent qu'à des pages du site ; chaque photo existe à toutes ses tailles. |
| `npm run test:assistant` | Types et logique de la fonction assistant, sans appel à l'API. La clé Anthropic est absente du site. |
| `npm run test:e2e` | Parcours en mode local, hero, pré-rendu, robots.txt (build sur le port 4173). |
| `npm run test:e2e:supabase` | 292 contrôles contre une API Supabase simulée : comptes, rôles, CMS, formation, quiz, certificats, communautés, assistant (build `dist-mock` sur le port 4174). |
| `npm run test:a11y` | axe (WCAG 2.2 AA) sur 32 pages, en bureau, en téléphone et en mouvement réduit. |
| `npm run test:csp` | 21 pages avec la politique de sécurité de production appliquée, sans violation. |
| `npm run test:hydration` | Les pages pré-rendues de l'aperçu s'hydratent sans écart (après `build:pages`). |
| `npm run test:responsive` | 31 pages de l'aperçu à 5 largeurs, de 320 à 1440 px : pas de débordement, cibles tactiles (après `build:pages`). |
| `npm run test:links` | Liens, ancres, images, langues, hreflang, sitemap, en-têtes, bascule FR ↔ EN (après `build:pages`). |
| `npm run perf` | Temps de chargement sur téléphone lent. |

Préparer les serveurs pour les tests navigateur :

```bash
npm run build && npx vite preview --port 4173 --strictPort
npm run build:supabase-mock && npx vite preview --outDir dist-mock --port 4174 --strictPort
```

Les tests navigateur utilisent Playwright avec Chromium.

## Documentation

| Fichier | Contenu |
|---|---|
| `docs/ARCHITECTURE.md` | Utilisateurs, parcours, pages, architecture technique, modèle de données, feuille de route. |
| `docs/DEPLOIEMENT.md` | Publier l'aperçu GitHub Pages et la production, revenir en arrière. |
| `docs/SUPABASE-SETUP.md` | Brancher le backend pas à pas, assistant compris. |
| `docs/LAUNCH-CHECKLIST.md` | Décisions, réglages et vérifications à faire avant le lancement. |
| `docs/AUDIT-PLATEFORME-2026-12.md` | Audit de décembre 2026 et étapes de mise en conformité. |
| `docs/VIDEO-ASSETS.md` | Vidéos d'arrière-plan recherchées, avec les règles de licence. |
| `docs/PHASE-*-REPORT.md`, `docs/REFONTE-R2-R3-REPORT.md` | Rapports des phases de construction. |

Repères dans le code :

- `src/content/` : tous les textes bilingues ; `partners.seed.ts` est le registre des partenaires, `photos.ts` le registre des photos et de leurs licences ;
- `src/i18n/routes.ts` : les adresses localisées ;
- `src/styles/tokens.css` : les jetons de design, avec les contrastes mesurés ;
- `supabase/migrations/` : le schéma avec Row Level Security, de `0001` à `0011` ;
- `supabase/functions/assistant/` : l'assistant documentaire (la clé Anthropic est un secret serveur).

## Règles du projet

- Aucune donnée, statistique, partenaire, logo, témoignage ou certification inventés.
- Une fonction prévue n'est jamais présentée comme disponible.
- Seuls les partenaires validés sont publics ; une participation ministérielle n'est pas un partenariat.
- Les logos ne sont ni modifiés ni recolorés.
- Aucune clé secrète dans le code du site ; la sécurité repose sur la base de données, pas sur l'interface.
- Aucune photo ou vidéo de tiers sans autorisation écrite.
