# AGAC Transformation numérique 2027 : audit et feuille de route

Décembre 2026. Ce document couvre les étapes 1 (audit) et 2 (architecture) du brief « AGAC Digital Transformation 2027 ».

Il décrit aussi l'étape 3 (textes du hero), réalisée sur la branche `hero-sous-titres-synchronises`.

Règle suivie : comprendre avant de modifier, intégrer avant de dupliquer, ne rien inventer.

## 1. État actuel

### 1.1 Pile et hébergement

- **Application** : Vite 7, React 18, TypeScript, Tailwind 3.4, React Router 7.
  - Toutes les pages publiques sont pré-rendues (87 pages), avec un `<head>` propre à chaque page.
  - Les dépendances d'exécution se limitent à React, React Router, supabase-js, lucide-react et quatre polices.
- **Données** : Supabase (PostgreSQL, Auth, Storage, Edge Functions).
  - 11 migrations, toutes non destructives, 28 tables.
  - Les accès sont filtrés par RLS (Row Level Security) côté base.
- **Rôles** : `learner`, `leader`, `researcher`, `expert`, `trainer`, `partner`, `editor`, `admin`.
  - Les écritures d'administration exigent `editor` ou `admin`, vérifié côté serveur par `has_role()`.
- **Hébergement**
  - Aperçu public : GitHub Pages, statique, sans Supabase. Un bandeau signale l'aperçu et la page n'est pas indexée.
  - Production prévue : un hôte statique avec réécritures (`vercel.json`, `_headers`, `_redirects`) et Supabase.
  - GitHub Pages ne peut pas exécuter de code serveur. Tout service dynamique passe donc par Supabase.
- **Langues** : français, anglais et arabe (de droite à gauche). Les adresses sont localisées et le changement de langue garde la page.
  - Le brief demande FR et EN. L'arabe, déjà livré, est conservé.
- **Qualité** : neuf suites de tests automatisés.
  - e2e : 81 tests
  - a11y : axe-core, WCAG 2.2 AA
  - csp : 24 tests
  - responsive : 450 vérifications
  - liens : environ 8 200 vérifications
  - hydratation : 175 tests
  - unitaires, base de données, assistant

### 1.2 Navigation existante

| Barre supérieure | Navigation principale |
|---|---|
| À propos, Partenaires, Actualités, Contact, Se connecter, Créer un compte, FR/EN/AR | Intelligence climatique, AGAC Formation, Data Lab, AGAC Connect, Innovations & Opportunités |

D'autres pages existent hors de ces menus :
- AGAC 2025 (archive) ;
- Explorer ;
- Assistant ;
- Certificats ;
- Confidentialité ;
- Espace personnel ;
- sept écrans d'administration ;
- Système de design.

### 1.3 Points d'attention relevés

- **Sécurité**
  - Aucune clé secrète dans le code client : la clé Anthropic de l'assistant n'existe que comme secret de la fonction Supabase.
  - L'assistant a un quota par utilisateur et un journal d'usage (`assistant_usage`).
  - La CSP est stricte, sans `unsafe-inline`.
- **Accessibilité**
  - Les tests axe passent sur 41 pages.
  - Les animations ont toutes un bouton pause et respectent la réduction des mouvements.
- **Performance**
  - Le paquet JS principal pèse environ 135 Ko gzip.
  - Les images sont en WebP avec `srcset`.
  - Le premier titre et le premier sous-titre du hero sont dans le HTML pré-rendu.

## 2. Correspondance du brief avec l'existant

Légende :
- **Conservé** : existe et répond déjà au besoin.
- **Amélioré** : existe, à enrichir.
- **Nouveau intégré** : nouvelle capacité placée dans une section existante.
- **Nouveau indépendant** : mérite sa propre entrée.
- **Différé** : dépend d'une donnée, d'une décision ou d'un service absent.

### 4. Hero

| Demande | État | Détail |
|---|---|---|
| Trois titres en rotation | Conservé | Déjà « Connecting African Minds. / Advancing Climate Intelligence. / Transforming Futures. » (FR et AR aussi). Mécanisme inchangé : montée, maintien, sortie vers le haut. |
| Trois sous-titres synchronisés | **Réalisé** | Avant, quatre phrases défilaient indépendamment des titres. Désormais, chaque sous-titre est tapé pendant que son titre est affiché, avec le même effet machine à écrire. |
| Réduction des mouvements, pas de décalage de mise en page | Conservé | Testé automatiquement. |

### A. À propos

| Demande | État | Détail |
|---|---|---|
| Mandat, vision, mission, approche, ambition régionale | Conservé | Section AGAC de la page À propos |
| Positionnement institutionnel (ISEC CHAD → AGAC → AGAC Intelligence) | Conservé | Livré en décembre 2026 (PR 39) |
| Piliers stratégiques | Conservé | `src/content/pillars.ts`, accueil |
| Théorie du changement, objectifs stratégiques, portée géographique | Amélioré (étape 4) | Rédaction à partir des documents d'ISEC CHAD |
| Gouvernance, direction, historique, responsabilité | **Différé** | Exige les documents officiels d'ISEC CHAD : statuts, organes, responsables. Rien ne sera inventé. |

### B. Formation

| Demande | État | Détail |
|---|---|---|
| Catalogue, inscription, progression, quiz, certificats vérifiables | Conservé | Tables `courses`, `enrolments`, `module_progress`, `quizzes`, `certificates`. L'espace personnel affiche la progression. |
| Parcours structurés et thèmes (données, SIG, IA responsable, politiques, adaptation, entrepreneuriat vert) | Amélioré (étape 4) | Les parcours s'ajoutent par le CMS. Il faut des contenus réels. |
| Supports téléchargeables | Amélioré | Le champ média existe. Ajouter un lien de téléchargement par module. |
| Mentorat, annuaire des anciens | Structure prête (lot 8) | Fermé tant qu'ISEC CHAD n'a pas validé sa politique de consentement et sa politique de protection de l'enfance. Voir la section 11. |

### C. Intelligence climatique

La section existe déjà dans la navigation principale : aucune nouvelle entrée n'est nécessaire.

| Demande | État | Détail |
|---|---|---|
| Fiches d'indicateurs (nom, définition, unité, couverture, période, source, méthode, limites, mise à jour) | Conservé | Six indicateurs du Tchad, sans valeurs tant que les sources ne sont pas connectées |
| Distinction observation, réanalyse, projection, prévision | Conservé | `CLASS_LABEL` dans `indicators.ts` |
| Tableau sourcé des émissions (54 pays, Our World in Data) | Conservé | En ligne |
| Observatoire : sécheresse, inondation, dégradation des terres, vulnérabilité agricole | Nouveau intégré (étape 5) | Fiches de métadonnées, sans valeurs inventées |
| Carte interactive du Tchad | Nouveau intégré (étape 5) | Voir 3.2 |
| Recherche climatique, sources et méthodologie | Nouveau intégré (étape 5) | Page « Sources et méthodologie » commune à l'observatoire |

### D. Data Lab, ou dépôt de connaissances climatiques

| Demande | État | Détail |
|---|---|---|
| Fiche de métadonnées par document, filtres par type, thème, langue et année | Conservé | Table `publications`. Publication bloquée sans thème ni métadonnées. |
| Types supplémentaires : note politique, document de travail, rapport de consultation des jeunes, ressource éducative libre | Amélioré | Ajout de valeurs à l'énum `publication_type` : migration additive |
| Filtres pays et institution ou auteur | Amélioré | Colonnes existantes, à exposer dans l'interface |

### E. Politiques et recommandations

| Demande | État | Détail |
|---|---|---|
| CDN, PNA, finance climat, gouvernance environnementale | Nouveau intégré | Thèmes du Data Lab et de l'Intelligence climatique, pas de nouvelle entrée de menu |
| « Policy Intelligence & Recommendations » avec statut et preuves | **Différé** | Aucune recommandation publiée à ce jour. Le module sera créé avec les premières recommandations réelles : statut « formulée », « transmise » ou « adoptée », preuve obligatoire pour « adoptée ». |

### F. Innovations et opportunités

| Demande | État | Détail |
|---|---|---|
| Opportunités publiées, modérées, enregistrables | Conservé | Table `opportunities` |
| Fonds climat présenté comme en préparation | Conservé | Sans montants ni bailleurs |
| AGAC Climate Solutions Lab et suivi des solutions des jeunes | Nouveau intégré (étape 4) | Nouvelle table `projects` (additive) : stade (proposé, actif, terminé) distinct de la vérification (déclaré, vérifié indépendamment). Un impact non vérifié n'est jamais présenté comme un résultat. |

### G. IA et innovation numérique

| Demande | État | Détail |
|---|---|---|
| Assistant documentaire : recherche dans les documents AGAC, réponses citées, quota, clé côté serveur | Conservé | Edge Function `assistant`. Il répond « pas de source » plutôt que d'inventer. |
| Distinguer information vérifiée, interprétation et recommandation, signaler l'incertitude | Amélioré | Ajustement des consignes et de l'affichage des réponses |
| Gouvernance de l'IA (Connect) | Conservé | Section existante |

### H. Communauté

| Demande | État | Détail |
|---|---|---|
| Annuaire avec consentement, communautés modérées, signalements | Conservé | Consentement explicite et visibilité au choix. Aucune adresse e-mail ni aucun numéro n'est exposé. |
| Anciens et mentorat | Structure prête (lot 8) | Réservé aux adultes dans cette version. Fermé jusqu'à la validation des deux politiques. |
| Compétences, consultations des jeunes | Différé | Même modèle de consentement. Protection renforcée pour les mineurs et les personnes déplacées. |

### I. Partenaires

| Demande | État | Détail |
|---|---|---|
| Partenaires validés par édition, logos autorisés, preuves internes | Conservé | Les ministères ne sont pas partenaires par défaut |
| Catégories : partenaire, contributeur technique, partenaire potentiel, ressource citée | Amélioré | Champ de catégorie à ajouter. Un partenaire potentiel n'est jamais affiché avec un logo. |

### 6. Gouvernance, éthique et protection des données

Page « Confidentialité » existante (comptes, assistant, accès, suppression).

Proposition : un **centre de gouvernance**, relié depuis le pied de page et la page À propos, qui liste les dix politiques demandées avec leur état réel (« en préparation », « projet soumis à revue juridique » ou « adoptée le … »).

Seule la déclaration d'accessibilité peut être rédigée tout de suite à partir des tests. Les autres politiques sont des textes institutionnels qui demandent une validation d'ISEC CHAD et une revue juridique : elles ne seront pas présentées comme adoptées.

### 7. Suivi, évaluation et résultats

| Demande | État | Détail |
|---|---|---|
| Chiffres 2025 présentés comme activités et participation, avec état de validation | Conservé | Archive AGAC 2025 |
| Cadre complet par indicateur (définition, base de référence, cible, valeur, période, vérification, source, responsable) et distinction réalisations, effets, impact | Nouveau intégré | Dans l'archive, renommée « Résultats et redevabilité ». Une valeur n'apparaît que validée. Il faut les cibles d'ISEC CHAD. |

## 3. Décisions d'architecture

1. **Aucune nouvelle entrée de menu pour l'instant.** Chaque capacité du brief a une place dans un espace existant : l'Intelligence climatique existe déjà, Policy & Action se répartit entre le Data Lab et l'Intelligence climatique, et le Solutions Lab va dans Innovations & Opportunités.
2. **Carte du Tchad sans service de tuiles.** MapLibre ou Leaflet chargeraient des fonds de carte depuis un service externe : coût, dépendance, données mobiles et CSP à ouvrir.
   - Proposition : limites administratives en GeoJSON simplifié (geoBoundaries, CC BY 4.0) dessinées en SVG avec `d3-geo`, déjà utilisé pour la carte d'Afrique.
   - Le résultat est léger, fonctionne hors ligne une fois chargé et reste accessible au clavier.
   - MapLibre pourra venir plus tard pour des couches raster (CHIRPS, NDVI), lorsqu'elles seront traitées côté serveur.
3. **Pas de migration de framework.** Next.js ou un CMS headless n'apporteraient rien que Supabase et le pré-rendu actuel ne couvrent déjà.
4. **Migrations additives uniquement.** Elles ajoutent des types, des colonnes ou des tables et ne suppriment jamais de données.

## 4. Feuille de route proposée

| Lot | Contenu | Dépend de |
|---|---|---|
| 1 (fait) | Hero synchronisé et cet audit | – |
| 2 | Centre de gouvernance (dix politiques avec état réel), déclaration d'accessibilité, mécanisme de retour et de réclamation par le formulaire de contact | Liste des politiques déjà adoptées par ISEC CHAD |
| 3 (fait) | Intelligence climatique : carte du Tchad (23 provinces, lac Tchad, cours d'eau), fiches sécheresse, inondations et dégradation des terres, section « Sources et méthodologie ». Zones écologiques reportées : voir 6. | – |
| 4 (fait) | Data Lab, ou dépôt de connaissances : nouveaux types, filtres année et institution ou auteur, référence permanente | – |
| 5 | Climate Solutions Lab et suivi des projets, avec statut de vérification | Aucune pour la structure ; projets réels pour le contenu |
| 6 | À propos : théorie du changement, objectifs, gouvernance et redevabilité | Documents officiels d'ISEC CHAD |
| 7 (fait, structure) | Cadre de résultats (suivi et évaluation) | Cibles et responsables validés pour le contenu |
| 8 (fait, structure) | Anciens et mentorat | Politique de consentement et de protection de l'enfance validée, pour ouvrir le réseau |

Chaque lot fait l'objet d'une PR séparée et testée. Elle est publiée seulement après accord.

## 5. Ce que le site ne fera pas

- Afficher une mesure environnementale sans source connectée.
- Présenter une projection comme un événement observé.
- Laisser entendre un soutien de la Banque mondiale, du PNUD, de l'UNICEF, de l'OIM, du HCR, de l'AFD ou de l'Union européenne sans accord documenté.
- Publier une politique comme adoptée sans validation.
- Exposer des données personnelles de participants.

## 6. Lot 3 : réalisé (branche `carte-tchad`)

### Carte du Tchad

La carte se trouve sur la page Intelligence climatique, section `#carte-tchad`.

**Données**
- **Provinces** : geoBoundaries `TCD-ADM1-23847190`, 23 provinces, construit le 12 décembre 2023. Les données viennent d'OpenStreetMap, sous licence ODbL 1.0.
- **Lac Tchad et cours d'eau** (Chari, Logone, Ouham, Bahr Aouk) : Natural Earth 1:10m, domaine public.
- **Pays voisins** : Natural Earth 1:50m.
- Les fichiers sources sont gardés dans `scripts/data/`. La commande `npm run gen:chad` régénère `src/data/chad.generated.ts`.

**Technique**
- Les tracés sont des chemins SVG calculés une fois, au moment de la construction du site.
- Aucune bibliothèque de cartographie et aucun service de tuiles.
- Les données (24 Ko compressés) se chargent après l'affichage de la page. Le HTML pré-rendu reste léger.

**Usage**
- On choisit une province en cliquant sur la carte ou dans une liste déroulante, accessible au clavier et au lecteur d'écran.
- Deux couches peuvent être masquées : l'eau et les noms des provinces.
- Un tableau des 23 provinces donne la même information sans la carte.

**Contenu affiché par province**
- Nom et code ISO 3166-2.
- Superficie calculée à partir des limites. Elle est signalée comme approximative et concorde avec les métadonnées geoBoundaries : 387 à 217 185 km².
- La mention « aucune donnée connectée » pour les indicateurs climatiques.
- Aucune valeur climatique n'est affichée.

**Mention sur les frontières** : les limites n'impliquent aucune prise de position. L'étendue du lac Tchad est une référence cartographique.

**Correction technique** : d3 lit le sens des polygones à l'inverse de la norme GeoJSON. Le script réoriente les polygones concernés, et un test vérifie qu'aucune province n'occupe tout le cadre.

### Catalogue

Trois fiches s'ajoutent. Elles n'ont pas de valeurs, comme les six autres.

| Fiche | Source |
|---|---|
| Indice de sécheresse (SPI) | CHIRPS v2.0, méthode McKee et al. 1993, classes de l'OMM |
| Surfaces inondées observées | Global Flood Database, Tellman et al., *Nature* 2021, période 2000 à 2018 |
| Proportion des terres dégradées (ODD 15.3.1) | Trends.Earth, méthode de la CNULCD |

### Sources et méthodologie

La section `#sources-methodologie` contient :
- quatre règles : nature de chaque donnée, aucune valeur sans source connectée, citation de chaque jeu de données, publication des limites ;
- le tableau des jeux de données utilisés, avec leur licence et leur état.

### Reporté

**Zones écologiques.** La source de référence (RESOLVE Ecoregions 2017, CC BY 4.0) est un fichier mondial lourd. Il faut le découper et le simplifier pour le Tchad, puis vérifier le résultat. Ce sera un lot à part.

**Couches de données sur la carte** (pluie, NDVI, eau de surface). Elles demandent une chaîne de traitement côté serveur : extraction depuis les sources, puis moyenne par province. Elles arriveront quand cette chaîne existera.

## 7. Lot 4 : réalisé (branche `data-lab-depot`)

### Types de documents

La migration `0012_publication_types.sql` ajoute six valeurs à l'énum `publication_type`. Elle ne modifie aucune table, aucune ligne et aucune valeur existante.

Les six nouveaux types :
- document technique ;
- évaluation climatique ;
- étude environnementale ;
- rapport institutionnel ;
- rapport de consultation des jeunes ;
- ressource éducative libre.

Les notes de politique et les documents de travail existaient déjà. Le libellé « Rapport » est conservé pour les documents déjà classés ainsi. Le type « Article de recherche » s'affiche désormais « Article scientifique ».

### Filtres

| Filtre | État |
|---|---|
| Recherche, type, thème, langue | Existants |
| Pays ou région | Existant, renommé. Ajouts : bassin du lac Tchad, Cameroun, Niger, Nigeria, République centrafricaine, Soudan. |
| Année de publication | Nouveau |
| Institution ou auteur | Nouveau : une liste regroupée, avec les éditeurs d'un côté et les auteurs de l'autre |

Un bouton « Effacer les filtres » apparaît dès qu'un filtre est actif.

La section s'intitule désormais « Dépôt de connaissances climatiques ».

### Référence permanente

La fiche de chaque document affiche son adresse sur AGAC Intelligence, sous la citation.

### Correction

Le test unitaire des photos exigeait une version de 800 px même pour des photos plus petites, que le site n'agrandit jamais. C'était le cas des deux photos d'illustration ajoutées en décembre. Le test est corrigé.

### Non fait

Le téléversement de PDF dans la bibliothèque n'est pas fait : les documents pointent vers leur adresse d'origine. Un stockage de fichiers demande une politique de droits d'auteur et des contrôles de sécurité sur les fichiers déposés.

## 8. Lot 5 : réalisé (branche `solutions-lab`)

Climate Solutions Lab et Youth Climate Solutions Tracker, intégrés à l'espace 5 (`#solutions-lab`), sans nouvelle entrée de menu ni nouvelle adresse publique.

### Base de données

Migration `0013_climate_projects.sql`, non destructive : deux types (`project_stage`, `project_verification`) et une table `climate_projects`. Aucune table existante n'est modifiée.

Règles appliquées par le serveur au moment de la publication :

| Règle | Contrôle |
|---|---|
| Titres et résumés FR et EN | Obligatoires |
| Équipe ou organisation, pays ou région, thème | Obligatoires |
| Étape | Proposé, en cours ou achevé. Un projet achevé a une date de fin, un projet proposé n'en a pas. |
| Accord de l'équipe | Date obligatoire, jamais dans le futur. Elle n'est pas envoyée aux visiteurs. |
| Vérification indépendante | Organisme, date passée et document public en https. Impossible pour un projet proposé. |
| Résultats | Publiables seulement avec une vérification indépendante complète |
| Publication | Administrateurs seulement. Toutes les modifications sont journalisées. |

Lecture publique limitée aux projets publiés. Écriture réservée à l'équipe éditoriale, suppression aux administrateurs. Aucune coordonnée personnelle n'est stockée.

### Page publique

Explication des trois étapes, règles de publication, lien « Proposer un projet » vers la page de contact, puis le suivi : filtres par étape, vérification, thème et pays, fiches dépliables.

L'interface applique les mêmes règles une seconde fois : un projet marqué « vérifié » sans preuve est affiché comme « déclaré par l'équipe », et un texte de résultat non vérifié n'est jamais affiché. Les résultats attendus sont présentés comme les objectifs de l'équipe.

Sans serveur, la section l'indique et n'affiche aucun projet fictif.

### Administration

Page `/fr/admin/projets` (CMS), accessible à l'équipe éditoriale, avec la liste des éléments manquants avant publication.

### À faire côté production

Appliquer la migration `0013` sur le projet Supabase.

## 9. Zones écologiques : réalisé (branche `zones-ecologiques`)

### Source

RESOLVE Ecoregions 2017 (Dinerstein et al. 2017, *BioScience*, doi:10.1093/biosci/bix014), licence CC BY 4.0, vérifiée sur la fiche STAC du catalogue Earth Engine (`scripts/data/resolve-ecoregions-2017-stac.json`). Le fichier mondial a été découpé sur le Tchad et simplifié avec mapshaper (outil utilisé une fois, pas ajouté aux dépendances). Les commandes exactes sont en tête de `scripts/gen-chad.mjs`.

### Contenu

Sept écorégions couvrent le Tchad : Sahara oriental, Sahara méridional, Tibesti et Djebel Uweinat, montagnes du Sahara oriental, savane sahélienne à acacias, savane soudanienne orientale, savane inondée du lac Tchad. Les superficies et les parts par province sont calculées à partir des limites simplifiées et affichées comme approximatives. Les noms officiels anglais restent affichés dans le tableau, les noms français et arabes sont des traductions descriptives.

### Carte

Sur la carte du Tchad, un choix « Fond de carte » bascule entre provinces et écorégions. En mode écorégions : couleurs par biome (sable pour les déserts, vert pour les savanes, bleu pour la savane inondée), écorégions numérotées sur la carte, légende groupée par biome, limites des provinces toujours cliquables. La fiche d'une province indique sa répartition par écorégion. Un tableau donne numéro, nom, nom officiel, biome, superficie et part du Tchad. La palette a été contrôlée avec le validateur de couleurs (séparation pour les daltoniens ≥ 8,4 entre écorégions voisines) ; comme les teintes claires ont un faible contraste sur fond blanc, l'identification ne repose jamais sur la couleur seule (numéros, légende, tableau).

La source est citée sous la carte et dans « Sources et méthodologie ».

## 10. Lot 7 : réalisé (branche `cadre-resultats`)

### Base de données

Migration `0014_results_framework.sql`, additive : une table `results_indicators` (un indicateur par ligne).

| Champ | Règle de publication |
|---|---|
| Code, niveau (réalisation, effet, impact), noms, définitions, unité, calcul et vérification FR et EN | Obligatoires |
| Équipe ou fonction responsable | Obligatoire, jamais une adresse e-mail |
| Base de référence | Avec son année et sa source |
| Cible | Publiée seulement avec l'instance d'ISEC CHAD qui l'a validée et une date passée |
| Dernière valeur | Avec une période achevée, un statut et une source |
| Valeur d'un effet ou d'un impact | Seulement vérifiée de façon indépendante : organisme, date passée, document public en https |
| Valeur d'une réalisation | Peut être « déclarée », et elle est affichée comme telle |
| Publication | Administrateurs seulement. Toutes les modifications sont journalisées. |

### Page publique

Section « Cadre de résultats » sur la page Archive AGAC 2025 (`#cadre-resultats`) : la chaîne de résultats (réalisations, effets, impact), les règles de publication, puis les indicateurs publiés par niveau, avec une fiche dépliable (définition, unité, calcul et vérification, source, fréquence, responsable, base de référence, cible, dernière valeur et sa vérification).

L'interface applique les règles une seconde fois : une cible non validée s'affiche « à définir », une valeur d'effet ou d'impact non vérifiée n'est jamais affichée. Sans serveur, la section l'indique et n'affiche aucun indicateur fictif.

### Administration

Page `/fr/admin/resultats` (CMS), accessible à l'équipe éditoriale, avec la liste des éléments manquants avant publication.

### À faire

- Côté production : appliquer la migration `0014` sur le projet Supabase.
- Côté ISEC CHAD : fournir la liste des indicateurs retenus, leurs cibles validées et les équipes responsables. Aucun indicateur n'a été saisi à leur place.

## 11. Lot 8 : réalisé en structure (branche `anciens-mentorat`)

### Principe

Le réseau des anciens et le mentorat sont construits mais **fermés**. Ils ouvrent seulement quand un administrateur enregistre deux documents validés par ISEC CHAD : une politique de consentement pour le réseau des anciens et une politique de protection de l'enfance et de sauvegarde. Tant qu'il en manque un, la base de données refuse toute inscription, toute offre et toute demande, et les listes restent vides. Aucune donnée personnelle n'est collectée avant que les règles existent.

### Base de données

Migration `0015_alumni_mentoring.sql`, additive : cinq tables, quatre vues, quelques fonctions. Aucune table existante n'est modifiée.

| Table | Rôle | Règles |
|---|---|---|
| `programme_policies` | Politiques validées | Instance validante (jamais une adresse e-mail), date passée, document public en https. Un enregistrement n'est jamais réécrit : une nouvelle version retire la précédente. Une seule version ouverte par politique. Lecture publique. |
| `alumni_members` | Appartenance au réseau | Statut confirmé par un administrateur, jamais auto-déclaré. Attestation d'âge (18 ans ou plus) obligatoire. L'accord pour apparaître dans la liste est donné ou retiré par le membre seul, et rattaché à la version de la politique en vigueur. Un accord donné sous une version retirée devient caduc. |
| `mentor_profiles` | Offres de mentorat | Approuvées par un administrateur. Le mentor doit être un ancien confirmé ou avoir le rôle expert ou formateur, et s'engager sur la politique de protection en vigueur. Une offre modifiée revient à l'examen. Aucune coordonnée dans la présentation. |
| `mentorship_requests` | Demandes de mentorat | Attestation d'âge, aucune adresse e-mail ni numéro de téléphone dans le message, trois demandes en attente au plus, une seule demande ouverte par paire, capacité du mentor respectée. Transitions contrôlées (acceptée ou déclinée par le mentor, retirée par la personne qui demande, terminée par l'une ou l'autre ou par un administrateur). Conservées pour le suivi de la protection, effacées avec le compte. |
| `safeguarding_reports` | Signalements | Déposés par tout membre, liés ou non à une demande. Lus et traités par les administrateurs seulement. Jamais réécrits. |

Les vues `alumni_directory` et `mentor_directory` ne renvoient des lignes qu'aux membres connectés, seulement quand le réseau est ouvert, sans identifiant de compte ni adresse e-mail. La vue `programme_status` dit publiquement si le réseau est ouvert. Les données personnelles sont visibles par la personne concernée et par les administrateurs, pas par les éditeurs. Toutes les modifications sont journalisées.

### Pages

- **AGAC Connect** (`/fr/connect#anciens-mentorat`) : les sept règles du réseau, l'état des deux politiques (en vigueur avec lien vers le document, ou en attente de validation), puis, une fois ouvert et pour les membres connectés, la liste des anciens et celle des mentors, avec un formulaire de demande.
- **Mon espace** : demande d'adhésion (édition, attestation d'âge, accord facultatif), retrait de l'accord, départ du réseau, offre de mentorat, suivi des demandes, signalement.
- **Administration** (`/fr/admin/anciens`, administrateurs seulement) : enregistrement et retrait des politiques, confirmation des participations, approbation des mentors, suivi des demandes, traitement des signalements.

Après l'acceptation d'une demande, aucune coordonnée n'est échangée par la plateforme : l'équipe AGAC fait la mise en relation.

### Limites de cette version

- Réservée aux adultes. L'accueil de mineurs demande que la politique de protection définisse le consentement parental et l'encadrement.
- Pas de messagerie entre membres.
- Le journal d'audit conserve l'historique des lignes, y compris après suppression d'un compte. La durée de conservation doit être fixée par la politique de consentement.

### À faire

- Côté production : appliquer la migration `0015` sur le projet Supabase.
- Côté ISEC CHAD : faire valider et publier en ligne les deux politiques, puis demander à un administrateur de les enregistrer. Le réseau ouvrira à ce moment-là.
