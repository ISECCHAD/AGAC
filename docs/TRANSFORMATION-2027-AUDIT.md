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
| Mentorat, annuaire des anciens | Différé | Consentement explicite requis, à concevoir avec AGAC Connect |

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
| Anciens, mentorat, compétences, consultations des jeunes | Différé | Même modèle de consentement. Protection renforcée pour les mineurs et les personnes déplacées. |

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
| 3 | Intelligence climatique : carte du Tchad (provinces, zones écologiques), fiches d'observatoire supplémentaires, page « Sources et méthodologie » | Aucune (données ouvertes) |
| 4 | Data Lab, ou dépôt de connaissances : nouveaux types, filtres pays et institution | Aucune |
| 5 | Climate Solutions Lab et suivi des projets, avec statut de vérification | Aucune pour la structure ; projets réels pour le contenu |
| 6 | À propos : théorie du changement, objectifs, gouvernance et redevabilité | Documents officiels d'ISEC CHAD |
| 7 | Cadre de résultats (suivi et évaluation) | Cibles et responsables validés |
| 8 | Anciens et mentorat | Politique de consentement et de protection de l'enfance validée |

Chaque lot fait l'objet d'une PR séparée et testée. Elle est publiée seulement après accord.

## 5. Ce que le site ne fera pas

- Afficher une mesure environnementale sans source connectée.
- Présenter une projection comme un événement observé.
- Laisser entendre un soutien de la Banque mondiale, du PNUD, de l'UNICEF, de l'OIM, du HCR, de l'AFD ou de l'Union européenne sans accord documenté.
- Publier une politique comme adoptée sans validation.
- Exposer des données personnelles de participants.
