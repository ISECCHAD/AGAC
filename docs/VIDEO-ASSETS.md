# Arrière-plans cinématiques : vidéos à fournir

Concept : **Le Sahel. Notre avenir.** Cinq scènes d'arrière-plan, définies dans
`src/content/backdrops.ts`. Chacune a une photographie (déjà autorisée et créditée) et un
emplacement vidéo, vide tant qu'aucune séquence sous licence vérifiée n'a été fournie.
Le site n'invente aucune adresse et ne télécharge aucune vidéo au hasard : sans vidéo, la
photographie reste affichée, avec un lent mouvement de caméra.

| Scène | Thème | Où | Photographie actuelle |
|---|---|---|---|
| `sahel` | A. Le Sahel : savane, acacias, lac Tchad, vues aériennes | Accueil (bannière), À propos | Lac Tchad vu d'avion (avec autorisation) |
| `challenges` | B. Défis climatiques : sécheresse, eau, dégradation des terres | Intelligence climatique, Data Lab | Rive asséchée, sol craquelé (avec autorisation) |
| `youth` | C. La jeunesse en action : formation, plantation, engagement | Accueil (AGAC 2025 en chiffres), Formation, AGAC 2025 | Forum AGAC 2025, Mahamat Araiya |
| `solutions` | D. Solutions : reboisement, agriculture durable, énergie, innovation locale | Innovation, Connect | Forum AGAC 2025, ISEC CHAD |
| `futures` | E. Avenirs climatiques africains : paysages, villes, coopération | Pied de page, Partenaires, Explorer | Lac Iro depuis l'ISS, NASA, domaine public |

## Bannière de l'accueil : séquence cinématique

La bannière de l'accueil enchaîne plusieurs scènes en fondu lent, une toutes les 8 secondes
(`HERO_SEQUENCE` dans `src/content/backdrops.ts`, composant `src/components/HeroMedia.tsx`).
Aujourd'hui : lac Tchad depuis l'ISS, forum AGAC 2025, lac Iro depuis l'ISS, échanges du forum.
Chaque scène lit sa vidéo dès qu'elle est renseignée, sinon sa photographie.

Séquences documentaires recherchées pour cette bannière, tournées en Afrique, sans effets :

| Plan | Contenu | Scène à renseigner |
|---|---|---|
| 1 | Ennedi (arches, falaises) et Sahara tchadien, vues larges ou aériennes | `sahel` |
| 2 | Lac Tchad : eaux, îles, pêche, roselières | `challenges` |
| 3 | Paysages sahéliens et communautés rurales, avec leur accord | `futures` |
| 4 | Villes et infrastructures africaines (N'Djamena et autres capitales) | `futures` |
| 5 | Jeunes chercheurs et leaders climatiques africains au travail | `youth` |
| 6 | Innovation climatique et développement durable (solaire, reboisement, agriculture) | `solutions` |

Pour ajouter un plan absent de la séquence (Ennedi, villes), il suffit d'ajouter une scène avec
sa photographie d'affiche et sa vidéo, puis son identifiant dans `HERO_SEQUENCE`.

Comportement propre à la bannière : seules la scène affichée et la suivante sont chargées ;
la séquence s'arrête hors de l'écran et dans un onglet masqué ; un bouton permet de la mettre
en pause. Avec « moins d'animations » ou l'économie de données, seule la première photographie
est chargée et rien ne bouge.

### Vidéo en place

| Scène | Contenu | Source | Licence |
|---|---|---|---|
| `orbit` | Côte libyenne, Sahara, Nil et lac Nasser vus depuis la Station spatiale internationale (2021), 20 s | NASA, *Earth from Space in 4K, Expedition 65 Edition* (`jsc2022m000172`, extrait de 25:42 à 26:02), images.nasa.gov | Domaine public (NASA), vérifié le 15 décembre 2026 |

Fichiers : `public/video/sahara-iss-1920.mp4` (H.264, 3,5 Mo), `sahara-iss-1920.webm` (VP9, 1,2 Mo),
`sahara-iss-960.mp4` (mobile, 0,8 Mo) ; affiche `public/photos/sahara-nil-iss-*.webp` (première image de l'extrait).

## Fichiers attendus (dans `public/video/`)

Pour chaque scène `<scene>` :

- `<scene>-1920.mp4` : H.264 (High), 1920×1080, 16:9, 24 ou 25 i/s, sans piste audio,
  boucle sans coupure visible, 12 à 25 s, environ 3 à 5 Mbit/s (moins de 8 Mo),
  `-movflags +faststart`.
- `<scene>-1920.webm` (facultatif) : VP9, même montage.
- `<scene>-960.mp4` (facultatif) : version légère pour mobile, 960×540 ou verticale 720×1280,
  environ 1 Mbit/s. Sans elle, les téléphones gardent la photographie.

Exemple d'encodage :

```bash
ffmpeg -i source.mov -an -vf "scale=1920:-2,fps=25" -c:v libx264 -profile:v high -crf 26 -preset slow -pix_fmt yuv420p -movflags +faststart sahel-1920.mp4
```

Puis renseigner la scène dans `src/content/backdrops.ts` :

```ts
video: {
  mp4: "/video/sahel-1920.mp4",
  webm: "/video/sahel-1920.webm",
  mobileMp4: "/video/sahel-960.mp4",
  credit: "Nom du réalisateur ou de l'institution",
  licence: "Licence exacte ou autorisation écrite",
  licenceCheckedOn: "AAAA-MM-JJ",
},
```

## Droits

- Une séquence n'est ajoutée qu'avec une licence ou une autorisation écrite vérifiée, et
  le consentement des personnes reconnaissables.
- Sources à privilégier : les images tournées par ISEC CHAD ou ses photographes (par exemple
  pendant AGAC 2025), les séquences du domaine public de la NASA, et les médiathèques
  d'institutions partenaires, avec leur accord écrit.
- Pas d'images générées par IA présentées comme réelles, pas de paysages non africains.

## Comportement

- Lecture automatique muette, en boucle, `playsinline`, `preload="metadata"`, affiche
  (`poster`) toujours présente.
- La vidéo n'est jamais lue si le visiteur a demandé moins d'animations, a activé
  l'économie de données, ou est sur un écran de moins de 768 px sans version mobile.
- Elle se met en pause hors de l'écran, et un bouton permet de l'arrêter (WCAG 2.2.2).
- En cas d'échec de lecture, la photographie reste affichée.
