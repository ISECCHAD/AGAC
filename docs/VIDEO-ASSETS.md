# Arrière-plans cinématiques : vidéos à fournir

Concept : **Le Sahel. Notre avenir.** Cinq scènes d'arrière-plan, définies dans
`src/content/backdrops.ts`. Chacune a une photographie (déjà autorisée et créditée) et un
emplacement vidéo, vide tant qu'aucune séquence sous licence vérifiée n'a été fournie.
Le site n'invente aucune adresse et ne télécharge aucune vidéo au hasard : sans vidéo, la
photographie reste affichée, avec un lent mouvement de caméra.

| Scène | Thème | Où | Photographie actuelle |
|---|---|---|---|
| `sahel` | A. Le Sahel : savane, acacias, lac Tchad, vues aériennes | Accueil (bannière), À propos | Lac Tchad depuis l'ISS, NASA, domaine public |
| `challenges` | B. Défis climatiques : sécheresse, eau, dégradation des terres | Intelligence climatique, Data Lab | Lac Tchad, Landsat 8, NASA, domaine public |
| `youth` | C. La jeunesse en action : formation, plantation, engagement | Accueil (AGAC 2025 en chiffres), Formation, AGAC 2025 | Forum AGAC 2025, Mahamat Araiya |
| `solutions` | D. Solutions : reboisement, agriculture durable, énergie, innovation locale | Innovation, Connect | Forum AGAC 2025, ISEC CHAD |
| `futures` | E. Avenirs climatiques africains : paysages, villes, coopération | Pied de page, Partenaires, Explorer | Lac Iro depuis l'ISS, NASA, domaine public |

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
