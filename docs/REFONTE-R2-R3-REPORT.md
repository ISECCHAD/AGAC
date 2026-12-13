# Refonte — Rapport R2 (système de design) et R3 (transformation visuelle)

Branche : `refonte-r2-r3` (depuis `main`). Aucune migration de base de données, aucune donnée modifiée, aucune fonctionnalité retirée.

## R2 — Système de design

### Typographie
- **Manrope** (titres), **Inter** (texte) : inchangés.
- **Source Serif 4** ajoutée (auto-hébergée, axe optique) pour les éléments éditoriaux : chapôs des en-têtes de page, introduction du hero, textes d'accroche. Classe `font-editorial`.
- Nouvelle taille `text-hero` : `clamp(2.25rem → 4.25rem)`, interlignage 1,02, approche −0,035em.

### Mouvement (`src/components/motion.tsx` + `src/styles/index.css`)
| Composant | Rôle |
|---|---|
| `Reveal` (up / fade / mask) | Apparition au défilement, une seule fois (IntersectionObserver) |
| `Stagger` | Apparition échelonnée des enfants d'une liste |
| `SplitWords` | Titre révélé mot à mot (masque) |
| `Counter` | Compteur animé — **uniquement sur des chiffres réels** ; la valeur finale est toujours dans le DOM |
| `Typewriter` | Machine à écrire avec curseur clignotant et **bouton pause** (WCAG 2.2.2) |
| `ScrollProgress` | Barre de progression de lecture (3 px) |
| `useParallax` | Parallaxe légère, motifs décoratifs uniquement (facteur ≤ 0,12) |
| `useScrolled` | En-tête transparent puis solide |

Jetons : `--motion-fast` 180 ms, `--motion-base` 420 ms, `--motion-slow` 700 ms, `--ease-out`, `--ease-emph`.

Règles appliquées :
- Les états « avant » (opacité 0, décalage) n'existent **que** sous `prefers-reduced-motion: no-preference`. Avec « réduire les animations », tout s'affiche immédiatement, la machine à écrire devient un texte fixe, les compteurs affichent la valeur finale.
- Aucune bibliothèque de défilement (pas de GSAP, Lenis…) : défilement natif, poids JS maîtrisé.
- À l'impression, tout est visible.
- Documenté sur `/fr/design-system`, section « Mouvement ».

## R3 — Transformation visuelle

### Accueil
- **Hero monumental** : titre en trois phrases révélé mot à mot (« Relier les esprits africains. Faire progresser l'intelligence climatique. Transformer les avenirs. »), machine à écrire alternant les quatre messages de la directive (traductions FR validées par ISEC CHAD le 13 décembre 2026), chapô éditorial, deux appels à l'action (plateforme, programmes), indicateur de défilement.
- **En-tête adaptatif** : transparent au-dessus du hero, solide avec flou et ombre dès le défilement.
- Carte de l'Afrique révélée par masque, motif topographique en parallaxe légère.
- **Récit défilant « Cinq espaces, une plateforme »** : colonne gauche collante avec navigation qui suit l'espace actif ; colonne droite avec chaque espace, toutes ses capacités et leur statut honnête (Opérationnel / Prévu…). Remplace les anciennes sections « piliers » et « parcours ».
- Compteurs sur les chiffres réels 2025 (16 modules thématiques, chiffres de l'archive).

### Toutes les pages
- En-têtes de page : motif topographique, titre révélé mot à mot, chapô éditorial en serif, apparitions en fondu.
- En-têtes de section révélés au défilement.
- Transition douce entre les pages, barre de progression de lecture.
- Micro-interactions : soulignement animé de la navigation, élévation des cartes au survol (`lift`).

## Ce qui n'a pas été fait (volontairement)
- **Aucune photographie** : en attente de photos avec droits et consentement. Pas d'images générées ou de banque d'images suggérant de faux événements.
- Aucun indicateur ni visualisation inventés ; les espaces E (tableau d'impact), F (mentorat) et le tableau de bord personnel premium relèvent de R4/R5.

## Tests
| Suite | Résultat |
|---|---|
| e2e local | **43/43** (dont 9 nouveaux : en-tête transparent→solide, bouton pause et `aria-pressed`, arrêt de la frappe en pause, phrases exposées aux lecteurs d'écran, mouvement réduit : texte fixe, aucun contenu masqué, compteurs à leur valeur finale) |
| e2e Supabase simulé | 217/217 |
| Accessibilité (axe) | 30 pages × 3 modes (bureau, mobile, mouvement réduit) — OK |
| CSP | 21/21 |
| Unitaires | 24/24 |
| Base de données (RLS) | 197/197 |
| Assistant | 27/27 |

Les analyses axe attendent désormais la fin des animations (`tests/settle.cjs`) : sinon, axe mesure le contraste d'un texte en cours de fondu.

Lighthouse (`/fr`, mobile simulé) : performance 95–96, accessibilité / bonnes pratiques / SEO 100, **CLS 0**, LCP 2,2 s. `/fr/a-propos` : performance 99.

Correctifs trouvés pendant la vérification :
- La machine à écrire restait figée après un passage de l'onglet en arrière-plan → corrigé.
- La première phrase s'affiche maintenant entière à l'arrivée (lisible immédiatement, LCP stable : 2,9 s → 2,2 s).
- Le bouton pause garde un nom fixe ; seul `aria-pressed` indique l'état (évite « Reprendre…, enfoncé »).

## Décisions toujours attendues
1. ~~Validation des traductions FR du hero et de la machine à écrire~~ — validées le 13 décembre 2026.
2. Photographies (droits, consentement, crédits) — voir `docs/PHOTOS-PROPOSITION.md`.
3. Ordre de priorité des modules R5 (quiz et certificats, solutions, mentorat, notifications).
