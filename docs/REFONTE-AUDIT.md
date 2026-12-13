# Refonte AGAC Intelligence — Phase 1 : audit

Audit de la plateforme telle qu'elle est sur `main` (13 décembre 2026), au regard de la
« Master Creative & Technical Directive ». Conclusion : la base technique et graphique est
saine et proche de la direction demandée. La refonte peut se faire **par évolution**, sans
changer de technologie ni toucher aux données. Trois points demandent une décision d'AGAC
avant de commencer (section 5).

## 1. Architecture actuelle

| Élément | Existant |
|---|---|
| Front-end | React 18, TypeScript strict, Vite 7, Tailwind CSS 3, React Router 7. Pages chargées à la demande. Bundle principal 105 kB compressé. |
| Back-end | Supabase : PostgreSQL avec Row Level Security sur toutes les tables, authentification, fonctions serveur. 6 migrations, 197 tests de sécurité. |
| IA | Fonction serveur `assistant` (Claude, Anthropic). La clé reste côté serveur. |
| Données climatiques | Our World in Data, version figée, CC BY 4.0. Carte de l'Afrique dessinée à partir de Natural Earth. |
| Hébergement | Pas encore choisi. Aperçu public sur GitHub Pages (sans base de données). En-têtes de sécurité prêts pour Netlify, Cloudflare et Vercel. |
| Langues | Français par défaut, anglais. Adresses traduites (`/fr/formation`, `/en/learning`). |
| Accessibilité | WCAG 2.2 AA vérifié sur 30 pages, sur ordinateur et téléphone. Contrastes mesurés dans `src/styles/tokens.css`. |
| Tests | 7 suites automatiques : base de données, unitaires, assistant, deux suites navigateur, accessibilité, politique de sécurité. |

**Identité visuelle existante.** Verts canopée (#123B2A) et forêt, ivoire, graphite, sable, accents lime et ocre réservés aux données. Titres en Manrope, textes en Inter, auto-hébergés. Cela correspond déjà à la section 9 de la directive. Il manque Source Serif 4 et un système d'animation.

**Animation aujourd'hui.** Quasi aucune : transitions de survol, et respect de `prefers-reduced-motion`. Aucune bibliothèque d'animation.

**Photographies.** Le dépôt n'en contient **aucune**. Seuls existent le logo AGAC, les logos des partenaires (autorisation à confirmer) et des visuels générés à partir de données (carte, courbes de niveau).

## 2. Les espaces demandés face à l'existant

| Espace (directive §6–7) | Déjà opérationnel | Partiel | Absent |
|---|---|---|---|
| **A. Learning Intelligence** | Catalogue des formations, modules, inscription, progression par module, recherche | Historique (dans Mon espace) | Quiz et évaluations ; certificats (règle : seulement après une réussite vérifiée) ; parcours enchaînant plusieurs formations |
| **B. Climate Knowledge Hub** | Bibliothèque (Data Lab) avec filtres par type, thème et région ; actualités ; assistant documentaire avec citations ; tableau de bord des émissions | Téléchargements (liens vers la source officielle, pas de dépôt de fichiers) | Recherche avancée combinant tous les contenus (la recherche Ctrl/⌘ K est simple) |
| **C. Community & Network** | Profils, annuaire avec consentement explicite, communautés modérées, badge expert vérifié | Experts (rôle existant, sans page dédiée) | Réseau des alumni ; espaces de collaboration (documents partagés, projets) |
| **D. Climate Solutions & Innovation** | Annuaire d'opportunités vérifiées (appels, bourses, prix…), enregistrement des opportunités | Défis et appels (comme type d'opportunité externe) | Soumission de solutions ; vitrine de projets ; équipes ; suivi des résultats |
| **E. Intelligence & Impact Dashboard** | Tableau de bord des émissions africaines (données externes réelles) | — | Indicateurs de la plateforme : participants, pays, progression, engagement. Aucune donnée réelle n'existe encore : le site n'est pas en service. |
| **F. Mentorship & Expert Network** | — | Rôle « expert » et badge | Profils de mentors, mise en relation, historique |
| **G. Administration** | Utilisateurs et rôles, formations, actualités, bibliothèque, opportunités, communautés, partenaires, journal d'audit | Inscriptions (ouverture et fermeture par formation, sans liste des inscrits) | Certificats, statistiques, communications (e-mails groupés) |
| **Mon espace (§7)** | Bienvenue, profil, formations suivies et progression, opportunités enregistrées, raccourcis selon le rôle, suppression du compte | — | Activité récente ; notifications ; recommandations ; certificats |

## 3. Ce que la refonte peut faire sans nouvelle fonctionnalité métier

Ces éléments relèvent du design et de l'expérience. Ils ne touchent ni aux données ni aux droits d'accès :
- **Page d'accueil immersive** : titre monumental, texte machine à écrire alternant les messages, sous-titres progressifs, indicateur de défilement, narration « collante » présentant les cinq espaces, carte de l'Afrique animée.
- **En-tête** transparent sur l'accueil, puis opaque au défilement. Barre de progression de lecture sur les pages longues.
- **Système d'animation** : apparitions au défilement, révélations par masque, compteurs animés (sur des chiffres réels uniquement), micro-interactions, transitions entre pages.
- **Typographie** : Source Serif 4 pour les citations, chapôs et textes éditoriaux longs.
- **Navigation** regroupée selon les espaces A à E. Les adresses ne changent pas, pour ne casser aucun lien.
- **Mon espace** plus riche, à partir des données qui existent déjà : progression visuelle, formations en cours et terminées, opportunités enregistrées dont la date limite approche.
- **Page « Design system »** mise à jour avec les nouveaux composants et animations.

## 4. Contraintes techniques retenues pour l'animation

| Demande | Mise en œuvre proposée | Raison |
|---|---|---|
| Smooth scrolling | Défilement natif du navigateur, avec un défilement doux pour les ancres. **Pas** de bibliothèque qui détourne la molette. | Ces bibliothèques gênent la navigation au clavier, les lecteurs d'écran et les téléphones d'entrée de gamme. |
| Animations au défilement, parallaxe, masques | CSS et `IntersectionObserver`, sans GSAP ni autre bibliothèque | Le bundle principal reste vers 105 kB compressés, ce qui compte avec des connexions lentes. |
| Texte machine à écrire | Bouton pause visible ; texte complet lu par les lecteurs d'écran ; texte fixe si l'utilisateur a réduit les animations | WCAG 2.2.2 : tout contenu qui change seul pendant plus de 5 secondes doit pouvoir être mis en pause. |
| Compteurs animés | Uniquement sur des chiffres documentés. Le chiffre final est présent dès le chargement. | Ne jamais inventer d'indicateur ; lisible sans JavaScript. |
| Toutes les animations | Désactivées avec `prefers-reduced-motion`. Durées de 150 à 700 ms. Aucune ne bloque un clic. | Accessibilité, et la directive : « Animate with restraint ». |

## 5. Décisions nécessaires

1. **Photographies.** Les « révélations cinématographiques d'images » ont besoin de vraies photos : AGAC 2025, participants, terrains au Tchad. Il faut les droits d'usage et le consentement des personnes visibles. Sans photos, la refonte utilise des visuels issus des données (cartes, courbes, typographie). Je n'utiliserai pas de photos de banque d'images ni d'images générées qui feraient croire à des événements réels.
2. **Messages d'accueil.** La directive les donne en anglais, alors que le site est en français par défaut. Proposition (à valider ou corriger) :

   | Anglais (directive) | Français proposé |
   |---|---|
   | Connecting African Minds. Advancing Climate Intelligence. Transforming Futures. | Relier les esprits africains. Faire progresser l'intelligence climatique. Transformer les avenirs. |
   | Learn. Understand. Transform. | Apprendre. Comprendre. Transformer. |
   | Knowledge into Climate Action. | Du savoir à l'action climatique. |
   | Empowering Africa's Next Climate Leaders. | Former la prochaine génération de leaders climatiques africains. |
   | From Collective Intelligence to Collective Impact. | De l'intelligence collective à l'impact collectif. |

3. **Nouvelles fonctionnalités.** Quiz et certificats, soumission de solutions, mentorat, notifications et indicateurs d'impact demandent chacun du travail en base de données (tables, règles d'accès, tests). Je propose de les traiter **après** la refonte visuelle, une par une, chacune avec un rapport. Indiquez l'ordre de priorité.

## 6. Plan proposé

| Phase | Contenu | Touche aux données ? |
|---|---|---|
| R1 Audit | Ce document | Non |
| R2 Design system | Source Serif 4, jetons d'animation, composants (apparition, compteur, machine à écrire, progression, en-tête adaptatif), page Design system mise à jour | Non |
| R3 Transformation visuelle | Accueil immersif, navigation par espaces, en-têtes des sections, pages des espaces | Non |
| R4 Expérience utilisateur | Mon espace premium ; tableau de bord d'impact (agrégats anonymes, chiffres masqués sous un seuil, états vides tant qu'il n'y a pas de données) | Lecture seule, nouvelles vues agrégées |
| R5 Nouveaux modules | Dans l'ordre choisi : quiz et certificats, solutions et projets, mentorat, notifications | Oui, nouvelles migrations non destructives |
| R6 Tests et déploiement | Suites existantes, plus tests d'animation (pause, animations réduites), budgets de poids, mise à jour de l'aperçu | — |

Chaque phase garde tous les tests existants au vert, sans perdre aucune fonctionnalité.
