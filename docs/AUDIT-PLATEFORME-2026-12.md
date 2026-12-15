# AGAC Intelligence : audit du dépôt et stratégie (étapes 1 et 2)

Date : 15 décembre 2026. Base auditée : `main` (merge de la PR 15).
La branche `quiz-certificats` est prête mais n'est pas encore fusionnée. Ce document en tient compte.

Rien n'a été modifié ni supprimé pour produire cet audit. Ce document est le seul fichier ajouté.

---

## Étape 1 : état actuel

### 1.1 Pile technique

| Élément | Choix actuel | Remarque |
|---|---|---|
| Build | Vite 7 | Rapide et stable. |
| Interface | React 18, React Router 7, TypeScript strict | 30 pages, chargées à la demande (une archive JS par page). |
| Style | Tailwind 3 avec des jetons en variables CSS | Thèmes clair et sombre, contraste élevé, mouvement réduit. |
| Données | Supabase (PostgreSQL, RLS sur chaque table) | 10 migrations, toutes non destructives. |
| Cartes | d3-geo et topojson, rendues en SVG au build | Aucune tuile externe, aucun coût réseau. |
| Graphiques | Composants SVG maison (`LineChart`, `EmissionsDashboard`) | Pas de bibliothèque de graphiques. |
| Animations | `motion.tsx` maison, environ 200 lignes | Respecte `prefers-reduced-motion`. |
| Polices | Inter, Manrope, Source Serif 4 (auto-hébergées) | Aucune requête vers Google Fonts. |
| Dépendances d'exécution | 7 au total | Peu de dépendances à maintenir. |

### 1.2 Hébergement

- **Aperçu public** : GitHub Pages (`npm run build:pages`). Il fonctionne sans Supabase, porte un bandeau « aperçu » et est exclu de l'indexation. La page 404 recharge l'application, qui route l'adresse elle-même.
- **Production prévue** : un hôte statique avec réécritures (`vercel.json`, `_headers`, `_redirects`) et Supabase.
  - Une politique CSP stricte est définie dans `_headers`.
  - Le script `scripts/prerender.mjs` écrit un `<head>` propre à chaque page (titre, description, hreflang, Open Graph).

### 1.3 Couverture fonctionnelle

Les six espaces demandés existent déjà, sous d'autres noms :

| Espace du brief | Existant | Adresse FR | État réel |
|---|---|---|---|
| 1. AGAC Intelligence (institutionnel) | Accueil, À propos, Partenaires, AGAC 2025, Actualités, Contact | `/fr`, `/fr/a-propos`… | En ligne |
| 2. Knowledge Hub | Data Lab (bibliothèque de recherche) | `/fr/data-lab` | En ligne, avec Supabase |
| 3. Climate Intelligence | Intelligence climatique | `/fr/intelligence-climatique` | Aperçu : tableau des émissions (données OWID) en ligne, indicateurs territoriaux prévus |
| 4. Pan-African Youth Network | AGAC Connect | `/fr/connect` | En ligne, avec Supabase (annuaire, communautés modérées) |
| 5. AGAC Academy | AGAC Formation, et quiz et certificats (branche en attente) | `/fr/formation` | En ligne, avec Supabase |
| 6. Innovation Lab | Innovation et opportunités | `/fr/innovation-opportunites` | En ligne, avec Supabase |

Outils transverses existants :
- recherche ;
- espace personnel ;
- CMS d'administration (partenaires, actualités, bibliothèque, formations, communautés, opportunités, utilisateurs) ;
- assistant documentaire (aperçu) ;
- système de design publié sur `/fr/systeme-de-design`.

### 1.4 Qualité : tests en place

| Suite | Ce qu'elle vérifie |
|---|---|
| `test:db` | Sécurité RLS, droits et fonctions SQL, sur une vraie base PostgreSQL (PGlite) |
| `test:e2e` | Parcours publics, liens, changement de langue |
| `test:e2e:supabase` | Parcours connectés, sur une API Supabase simulée |
| `test:a11y` | axe-core sur chaque page, en trois modes (clair, sombre, contraste élevé) |
| `test:csp` | Aucune violation de la politique de sécurité du contenu |
| `test:unit`, `test:assistant` | Fonctions pures et assistant |

### 1.5 Mesures de performance (aperçu GitHub Pages)

Conditions de mesure :
- mobile Pixel 5 ;
- 4G lente simulée : 1,6 Mb/s et 150 ms de latence ;
- processeur ralenti 4 fois.

| Page | FCP | LCP | CLS |
|---|---|---|---|
| Accueil FR | 3,3 s | 5,3 s | 0 |
| Intelligence climatique EN | 2,5 s | 6,0 s | 0 |
| AGAC 2025 | 2,5 s | 5,0 s | 0,018 |
| Partenaires | 2,5 s | 4,9 s | 0 |

Lecture des résultats :
- **La stabilité visuelle est excellente** : CLS proche de 0.
- **Le LCP est mauvais** : au-dessus de 4 s, le seuil de Google pour une « bonne » valeur est 2,5 s. C'est le point faible principal, et il compte pour les connexions lentes visées par le brief.

Causes identifiées (le client Supabase, lui, est déjà chargé à la demande et ne pèse pas sur le démarrage) :
1. **La page est vide tant que le JavaScript n'a pas tourné.** Le corps HTML ne contient que l'application. L'archive principale fait environ 112 Ko gzip, soit 334 Ko décompressés, à télécharger, analyser et exécuter avant le premier affichage.
2. **La photo du hero fait 213 Ko** : sur un écran mobile haute densité, le navigateur choisit la version 1600 px. Il manque une taille intermédiaire.
3. **Source Serif 4 « optical size » pèse 120 Ko** pour quelques titres.

---

## Étape 2 : stratégie

### 2.1 Faut-il migrer vers Astro ?

**Recommandation : non, pas maintenant.** Il vaut mieux appliquer à la pile actuelle ce qui fait la force d'Astro.

Ce qu'Astro apporterait :
- du HTML statique servi tout de suite ;
- du JavaScript seulement là où il faut.

C'est exactement ce qui manque au LCP.

Ce que la migration coûterait :
- **Réécrire le routage et la mise en page de 30 pages**, dont 15 sont des applications connectées (espace, CMS, formation, communautés) qui resteraient de toute façon des îlots React complets.
- **Reconstruire la langue par adresse localisée**, la recherche, l'authentification et la redirection de la page 404 sur GitHub Pages.
- **Réécrire ou adapter les 7 suites de tests**, qui protègent aujourd'hui la sécurité et l'accessibilité.
- **Un risque réel de régression** sur ces mêmes protections.

Le même gain s'obtient en restant sur Vite et React :

| Action | Gain attendu | Risque |
|---|---|---|
| **Pré-rendu complet** : `prerender.mjs` écrit déjà le `<head>`, il écrirait aussi le `<body>` des pages publiques, puis React reprend la main (`hydrateRoot`) | Le texte et le hero s'affichent sans attendre le JS. C'est le gain principal sur le LCP, et un gain SEO. | Moyen. Le contenu Supabase reste chargé côté client, avec un état d'attente propre. |
| Ajouter une taille 1200 px aux photos | Environ 90 Ko de moins sur mobile pour le hero | Faible |
| Précharger l'image du hero et la police des titres | Découverte plus précoce | Faible |
| Remplacer Source Serif « opsz » par la coupe standard limitée au latin | Environ 80 Ko de moins | Faible. Le rendu est à valider à l'œil. |

**Objectif :** LCP sous 2,5 s sur l'accueil, dans les mêmes conditions de mesure.

**Retour arrière :** chaque action fait l'objet d'une PR séparée et réversible.

Si le pré-rendu complet ne suffit pas, une migration vers Astro pourra être réévaluée avec des chiffres. Dans ce cas, elle se ferait page par page sur les pages éditoriales seulement.

### 2.2 MapLibre, Motion et bibliothèques de graphiques

- **MapLibre : pas d'ajout pour l'instant.**
  - Les cartes actuelles sont des SVG générés au build, sans requête réseau.
  - MapLibre coûte environ 200 Ko gzip et a besoin d'un serveur de tuiles. Il faudrait donc un hôte externe, une ouverture de la CSP et un coût réseau incompatible avec la faible bande passante.
  - À reconsidérer quand un jeu de données réel demandera zoom et déplacement, par exemple des indicateurs par région ou par commune.
- **Motion : pas d'ajout.** Le module maison couvre les besoins et respecte déjà le mouvement réduit.
- **Graphiques : pas d'ajout.** Les composants SVG maison sont légers et accessibles (tableau de données associé).

### 2.3 Architecture de l'information : six espaces

La structure existe. La question qui reste est celle des **noms affichés**. Les adresses actuelles seraient conservées, avec des redirections si elles changent.

| Espace | Nom actuel | Nom proposé par le brief |
|---|---|---|
| 1 | Accueil et pages institutionnelles | AGAC Intelligence |
| 2 | Data Lab | Knowledge Hub / Pôle de connaissances |
| 3 | Intelligence climatique | Climate Intelligence / Intelligence climatique |
| 4 | AGAC Connect | Pan-African Youth Network / Réseau panafricain des jeunes |
| 5 | AGAC Formation | AGAC Academy / Académie AGAC |
| 6 | Innovation et opportunités | Innovation Lab |

Point d'attention : « Académie » répète le premier mot du nom de l'institution (Académie de Gouvernance et d'Activisme Climatique). « AGAC Academy » donnerait en français « Académie AGAC ». C'est une décision institutionnelle.

### 2.4 Accueil : écart avec le brief

| Demandé | Existant | À faire |
|---|---|---|
| Navigation premium | En place : barre institutionnelle, barre principale, tiroir mobile | Adapter aux six espaces si les noms changent |
| Hero paysage africain cinématique | En place (lac Tchad vu de l'ISS, voile animé ; vidéo prête dès qu'un fichier sous licence est fourni) | Accélérer l'affichage (2.1) |
| Positionnement institutionnel | En place | Aucun changement |
| Appels à l'action | En place | Aucun changement |
| Écosystème AGAC | En place, cinq espaces racontés au défilement | Passer à six espaces si validé |
| Indicateurs d'impact vérifiés | Chiffres AGAC 2025 marqués « déclarés » | **Garder la mention « déclaré »** tant qu'aucune pièce ne les vérifie. Aucun chiffre ne sera inventé. |
| Programmes phares | Partiellement, via AGAC 2025 et Formation | Une section « Programmes », alimentée **uniquement** par les formations publiées |
| Savoirs et recherche | Absent de l'accueil | Une section alimentée par les publications du Data Lab, avec un état vide honnête s'il n'y en a aucune |
| Innovation des jeunes | Absent de l'accueil | Une section alimentée par les opportunités vérifiées, avec un état vide honnête |
| Partenaires stratégiques | En place, bandeau de logos autorisés | Aucun changement |
| Pied de page institutionnel | En place | Aucun changement |

Règle d'intégrité : une section sans contenu publié affiche un état vide explicite. Elle ne montre jamais de faux exemples.

### 2.5 Système de design

Le système R2 est déjà aligné sur la palette du brief : vert forêt profond, vert africain, sauge, or sahélien, ivoire chaud et graphite. Il est documenté sur `/fr/systeme-de-design`. Aucune refonte n'est nécessaire.

Ajustements proposés :
- appliquer à toutes les sections de l'accueil la même grille éditoriale que celle du hero ;
- vérifier les contrastes de l'or sahélien sur ivoire (texte uniquement en graphite, l'or réservé aux accents non textuels ou aux grands titres).

### 2.6 Plan des étapes suivantes

Chaque étape fait l'objet d'une PR séparée, testée et publiée après accord.

| Étape | Contenu |
|---|---|
| 3 | Performance : pré-rendu complet, allègement de l'archive principale, images, polices. Navigation adaptée aux six espaces (selon la décision sur les noms). |
| 4 | Accueil : sections Programmes, Savoirs et recherche, Innovation des jeunes, toutes alimentées par du contenu réel. |
| 5 | Comportement responsive et composants interactifs, page par page. |
| 6 | Vérification complète : performance (objectif LCP < 2,5 s), accessibilité, liens, langues, déploiement. |
| 7 | Mise à jour de `ARCHITECTURE.md` et du guide de déploiement. |

L'étape 4 du brief (migration du contenu) est sans objet : tout le contenu existant est déjà sur la plateforme et sera conservé tel quel.

---

## Étape 3 : réalisé (branche `etape-3-accueil-navigation`)

Les adresses n'ont pas changé : aucun lien existant n'est cassé.

### 3.1 Vitesse d'affichage

Conditions de mesure, avec `npm run perf` :
- mobile Pixel 5 ;
- 1,6 Mb/s et 150 ms de latence ;
- processeur ralenti 4 fois ;
- compression gzip, comme sur GitHub Pages.

| Page | LCP avant | LCP après | FCP avant | FCP après |
|---|---|---|---|---|
| Accueil FR | 3,7 s | **2,4 s** | 1,6 s | 0,9 s |
| Intelligence climatique EN | 4,1 s | **2,5 s** | 1,2 s | 0,9 s |
| AGAC 2025 | 3,7 s | **1,3 s** | 1,2 s | 0,9 s |
| Partenaires | 3,6 s | **1,2 s** | 1,2 s | 0,8 s |
| À propos EN | 4,1 s | **2,1 s** | 1,2 s | 0,8 s |

Ces chiffres sont mesurés avec compression, comme sur GitHub Pages. Ceux de l'étape 1 avaient été mesurés sans compression : ils ne sont pas directement comparables.

Ce qui a changé :
1. **Pré-rendu complet.** Chaque page publique de l'aperçu est rendue au build par React (`src/entry-server.tsx`), puis reprise par le navigateur (`hydrateRoot` dans `src/main.tsx`).
   - Le texte et l'image d'ouverture s'affichent avant le JavaScript.
   - Les valeurs propres au navigateur (mouvement réduit, défilement) passent par `useSyncExternalStore`, pour que la reprise se fasse sans écart.
   - `npm run test:hydration` vérifie les 58 pages, avec et sans animations.
2. **Images.** Une variante 1200 px a été ajoutée pour les photos de 1600 px.
   - Sur téléphone, les photos de fond utilisent la version 800 px, car elles sont recouvertes d'un voile épais.
   - `npm run test:unit` vérifie que chaque fichier existe.
3. **Police.** Source Serif 4 est désormais chargée sans axe optique : 51 Ko au lieu de 122 Ko.

La production (avec Supabase) garde pour l'instant le pré-rendu du seul `<head>`. Un pré-rendu complet y figerait des contenus publiés au moment du build.

### 3.2 Navigation : cinq espaces sous AGAC Intelligence

| Ordre | Espace | FR (menu) | EN (menu) | Adresse inchangée |
|---|---|---|---|---|
| 1 | Knowledge Hub | Pôle de connaissances | Knowledge Hub | `/fr/data-lab` |
| 2 | Climate Intelligence | Intelligence climatique | Climate Intelligence | `/fr/intelligence-climatique` |
| 3 | Pan-African Youth Network | Réseau des jeunes (nom complet : Réseau panafricain des jeunes) | Youth Network (Pan-African Youth Network) | `/fr/connect` |
| 4 | AGAC Academy | AGAC Academy | AGAC Academy | `/fr/formation` |
| 5 | Innovation Lab | Innovation Lab | Innovation Lab | `/fr/innovation-opportunites` |

- « AGAC Intelligence » désigne la plateforme elle-même : logo, accueil et pages institutionnelles.
- Les noms se modifient à deux endroits : `src/content/ui.ts` (menu) et `src/content/pillars.ts` (noms complets).
- Le texte « AGAC Intelligence » à côté du logo était illisible sur l'ouverture sombre de l'accueil. Il est corrigé.

### 3.3 Accueil : section « Sur la plateforme »

La section a trois colonnes :
- Programmes (AGAC Academy) ;
- Savoirs et recherche (Pôle de connaissances) ;
- Innovation des jeunes (Innovation Lab).

Règles d'affichage :
- Uniquement des contenus publiés, du plus récent au plus ancien, trois au maximum par colonne. Les opportunités dont la date limite est passée sont écartées.
- Les données ne sont chargées qu'à l'approche de la section, pour garder le premier écran léger.
- **Sans backend** (aperçu GitHub Pages), la section l'indique clairement et n'affiche jamais de faux exemples.
- **Sans contenu publié**, chaque colonne l'indique.

### 3.4 Tests

| Suite | Résultat |
|---|---|
| e2e local | 48 réussis |
| e2e Supabase simulé | 223 réussis, dont 6 nouveaux pour l'accueil |
| Accessibilité (3 modes) | toutes les pages conformes |
| CSP | 21/21 |
| Unitaires | 31/31 |
| Hydratation | 117/117 |
| Déploiement GitHub Pages | 13/13 |

## Étape 5 : réalisé (composants et comportement responsive)

Contrôle automatisé `npm run test:responsive` : 31 pages publiques, aux largeurs 320, 375, 768, 1024 et 1440 px. Il vérifie l'absence de défilement horizontal et la taille des cibles tactiles selon WCAG 2.2 (critère 2.5.8, 24 px, avec les deux exceptions prévues : lien dans une phrase et espacement suffisant).

Corrections :

- Accueil à 320 px : le bouton « Découvrir tous les partenaires AGAC 2025 » dépassait de 41 px. Les boutons passent désormais à la ligne sur mobile.
- Boutons : hauteur minimale fixée par taille (32, 40 et 48 px).
- Cibles de 17 à 23 px portées à 24 px minimum : sélecteur de langue, barre utilitaire de l'en-tête, liens « Ouvrir », export CSV, liens de sources, case de consentement du formulaire de contact.
- Espaces d'administration à 375 px : les tableaux défilaient bien dans leur cadre, mais les libellés réservés aux lecteurs d'écran (`sr-only`, positionnés en absolu) sortaient de ce cadre et élargissaient la page de 376 à 436 px. Les cadres de défilement sont maintenant positionnés (`relative`), dans les sept pages du CMS et dans le panneau latéral d'édition.
- Liste des modules d'une formation : la ligne passe à la ligne sur mobile au lieu de déborder du panneau.

Le test e2e connecté (`test:e2e:supabase`) vérifie aussi, à chaque contrôle d'accessibilité, l'absence de défilement horizontal à 375 px.

Résultats : responsive 310/310, e2e 48, e2e connecté 292, a11y toutes pages, CSP 21, unitaires 31, assistant 27, hydratation 117, base de données 247.

## Retour aux noms d'origine des espaces (décembre 2026)

À la demande de l'équipe, les cinq espaces reprennent leurs noms, leur ordre et leurs descriptions d'origine : AGAC Intelligence (01), AGAC Formation (02), AGAC Data Lab (03), AGAC Connect (04), Innovation & Opportunités (05). Le menu affiche de nouveau « Intelligence climatique, AGAC Formation, Data Lab, AGAC Connect, Innovation & Opportunités ».

Le renommage proposé à l'étape 2 (Pôle de connaissances, Réseau panafricain des jeunes, AGAC Academy, Innovation Lab) est donc abandonné. Les adresses n'avaient jamais changé.

Vérification : aucune route, page, section d'accueil ni fonction n'avait été retirée par les étapes 1 à 5. Les ajouts restent en place : quiz et certificats (signalés « Opérationnel » dans AGAC Formation), section « Sur la plateforme » de l'accueil, pré-rendu, images allégées, cibles tactiles et affichage mobile.

## Étape 6 : audits finaux

Audits menés sur `main` après le retour aux noms d'origine des espaces.

### Performance

Mesure `npm run perf` sur l'aperçu GitHub Pages, dans les conditions d'un téléphone lent : Pixel 5, 1,6 Mb/s, 150 ms de latence, processeur ralenti 4 fois, compression gzip.

| Page | FCP | LCP | CLS |
|---|---|---|---|
| Accueil FR | 1,5 s | 1,7 s | 0,000 |
| Accueil EN | 0,9 s | 2,3 s | 0,001 |
| Climate Intelligence | 0,9 s | 2,5 s | 0,013 |
| AGAC 2025 | 0,9 s | 1,3 s | 0,018 |
| Partenaires | 0,8 s | 1,1 s | 0,000 |
| About | 0,7 s | 2,1 s | 0,018 |
| Formation | 0,7 s | 1,8 s | 0,000 |

Toutes les pages mesurées respectent le budget : LCP de 2,5 s au plus et CLS de 0,1 au plus. Au démarrage, une page charge 112 Ko de JavaScript et 13 Ko de CSS une fois compressés. Les autres écrans sont chargés à la demande, en 50 fichiers. Supabase ne se charge qu'au premier appel.

### Accessibilité

- `test:a11y` : axe (WCAG 2.2 AA) sur 97 pages publiques, sans violation.
- `test:e2e:supabase` : axe et contrôle d'affichage à 375 px sur les écrans connectés (espace membre, formations, quiz, certificats, CMS).
- `test:responsive` : 310 contrôles de débordement et de cibles tactiles.

### Liens et changement de langue

Nouveau contrôle `npm run test:links`, 4 722 vérifications.

- **Build de production :** les 58 pages ont la bonne langue, une URL canonique, des liens hreflang fr, en et x-default réciproques, et le sitemap ne liste que des pages existantes.
- **Aperçu, dans un navigateur :** à partir des deux accueils, 66 pages atteintes en suivant les liens. Aucun lien interne cassé, aucune image manquante, aucune ancre absente, aucune erreur de script. Chaque bouton FR/EN mène à la même page dans l'autre langue, et le retour ramène à la page de départ.
- **Liens externes :** les 17 sites externes liés utilisent tous https et s'ouvrent de façon sûre. Ils sont listés par le contrôle, mais pas visités, car le réseau de test ne les autorise pas.

Défaut trouvé et corrigé : l'espace membre en anglais (`/en/workspace`), affiché tant que les comptes ne sont pas ouverts, gardait la langue française dans `<html lang>` et n'avait pas de titre d'onglet. La langue du document est maintenant fixée pour toutes les pages par le fournisseur de langue, et la page a son titre.

### Déploiement

- **En-têtes de sécurité :** ils sont identiques dans `public/_headers` et `vercel.json`. Le contrôle des liens le vérifie désormais.
- **Pages pré-rendues :** `vercel.json` sert chaque page depuis son propre fichier grâce à `cleanUrls`.
- **Dossier `photos/` :** il était réécrit vers la page d'accueil sur Vercel. Une photo manquante y aurait été servie comme une page HTML. Il est maintenant exclu de la réécriture, comme `assets/`, `brand/` et `partners/`.
- **Aperçu GitHub Pages :** 13 contrôles passent, dont l'accès direct aux pages profondes et la page 404.
- **Point ouvert, non corrigé :** sur Netlify et Cloudflare Pages, `_redirects` renvoie la page d'accueil, avec le statut 200, pour un fichier manquant sous `/assets/`. C'est sans effet pour les visiteurs. À traiter au choix de l'hébergeur définitif.

### Résultats

| Suite | Résultat |
|---|---|
| e2e | 48 |
| e2e connecté | 292 |
| a11y | 97 pages |
| CSP | 21 |
| unitaires | 31 |
| assistant | 27 |
| hydratation | 117 |
| responsive | 310 |
| liens et langues | 4 722 |
| base de données | 247 |

## Étape 7 : documentation finale

- `README.md` réécrit en français : espaces, démarrage, tableau des tests à jour, règles du projet.
- Nouveau `docs/DEPLOIEMENT.md` : aperçu GitHub Pages et production, vérifications, retour en arrière.
- `docs/ARCHITECTURE.md` : pages et adresses à jour (formation, certificats, espace, administration), programme de décembre 2026, nouvelle section d'architecture technique.
- `docs/SUPABASE-SETUP.md` : migrations 0007 à 0010 et vérification des certificats.
- `docs/LAUNCH-CHECKLIST.md` : migration 0010, quiz requis pour les certificats, vidéo sous licence, chiffres des tests à jour.
