# Proposition photographique — AGAC Intelligence

Objectif : des images de l'Afrique subsaharienne réelle, au niveau éditorial des Nations Unies (dignité, exactitude, crédits), sans jamais suggérer une activité, un partenariat ou un participant AGAC qui n'existe pas.

## 1. Principes (non négociables)

1. **Aucune image générée par IA** et aucune image retouchée pour changer ce qu'elle montre.
2. **Chaque photo a une légende vraie** : lieu, année, auteur, source et licence. Exemple : « Maraîchage près de Bol, Tchad, 2019 — Photo : N. Nom / CGIAR — CC BY-NC-SA 2.0 ».
3. **Pas d'amalgame** : une photo externe n'est jamais légendée ni placée de façon à faire croire qu'elle montre l'AGAC, ses apprenants ou ses partenaires. Les pages Formation, Connect et AGAC 2025 n'utilisent **que** des photos d'ISEC CHAD, avec consentement écrit.
4. **Dignité** : des personnes qui agissent (mesurent, cultivent, construisent, décident), pas de misère mise en scène. Pas d'enfant identifiable sans consentement parental. Parité femmes/hommes visible.
5. **Licences compatibles** : CC0, domaine public, CC BY, CC BY-SA en priorité. Éviter les licences **ND** (« pas de modification ») : elles interdisent le recadrage dont la mise en page a besoin.
6. **Bas débit** : WebP/AVIF, ≤ 120 ko en mobile, chargement différé sous la ligne de flottaison, texte alternatif descriptif en FR et EN.

## 2. Sources proposées

| Source | Ce qu'on y trouve | Licence habituelle | Usage proposé |
|---|---|---|---|
| **NASA Earth Observatory** | Images satellite : lac Tchad, Sahel, feux, inondations | Domaine public (crédit NASA) | Hero, Intelligence climatique — réel, sans enjeu de consentement |
| **Copernicus Sentinel (ESA)** | Images satellite récentes, haute résolution | Libre avec mention « Contains modified Copernicus Sentinel data [année] » | Data Lab, cartes, comparaisons avant/après |
| **Wikimedia Commons** | Paysages, villes (N'Djamena, Chari), agriculture | Variable, souvent CC BY / CC BY-SA | Bandeaux éditoriaux, À propos |
| **CGIAR / ILRI / ICRISAT (Flickr)** | Agriculture et élevage au Sahel, recherche de terrain | Souvent CC BY-NC-SA | Mission, Innovation — usage non commercial uniquement |
| **UN Photo / PNUD / Banque mondiale** | Photographie de haut niveau, institutionnelle | Conditions propres ; souvent NC-ND | Seulement après vérification image par image ; l'ND empêche le recadrage |
| **ISEC CHAD (programme 2025)** | Les vrais ateliers, intervenants et participants | Propriété ISEC CHAD + consentements | Formation, Connect, AGAC 2025, Accueil (bloc « réalisations ») |
| **Commande à un·e photographe tchadien·ne** | Série originale : terrain, jeunes leaders, données | Cession de droits écrite | Meilleure option à moyen terme : authentique et exclusive |

## 3. Liste de prises de vue par section

| Section | Sujet proposé | Source prioritaire |
|---|---|---|
| Accueil — hero | Lac Tchad vu par satellite, en bichromie vert Canopy, sous le titre (lisibilité conservée) | NASA / Copernicus |
| Accueil — mission | Agricultrice dans un périmètre maraîcher sahélien, irrigation goutte-à-goutte | CGIAR / Commons |
| Accueil — cinq espaces | Une vignette par espace (voir ci-dessous) | Mixte |
| Intelligence climatique | Station météo automatique au Sahel ; image satellite de végétation (NDVI) | Commons / Copernicus |
| AGAC Formation | Atelier AGAC 2025 réel | ISEC CHAD uniquement |
| Data Lab | Comparaison satellite avant/après (crue du Chari, rives du lac) | Copernicus |
| AGAC Connect | Photo de groupe AGAC 2025 | ISEC CHAD uniquement |
| Innovation & Opportunités | Mini-réseau solaire rural ; plantation Grande Muraille Verte | Commons / CGIAR |
| À propos | N'Djamena, fleuve Chari au coucher du soleil | Commons |

## 4. Intégration technique prévue

- Un composant `Photo` qui **exige** `src`, `alt` (FR/EN), `credit`, `licence`, `lieu`, `année` : impossible de publier une image sans crédit.
- Un registre `src/content/photos.ts`, comme celui des partenaires, avec le lien vers la page source et la date de vérification de la licence.
- Révélation par masque (déjà disponible), traitement bichrome optionnel pour l'unité visuelle, sans altérer le contenu.
- Le hero garde le motif topographique tant qu'aucune image satellite n'est validée.

## 5. Ce qu'il faut pour avancer

1. **Accès réseau** : l'environnement de développement bloque actuellement Wikimedia Commons, Flickr, NASA et UN Photo. Il faut autoriser ces sites, ou me transmettre les fichiers.
2. **Photos AGAC 2025** d'ISEC CHAD, avec les formulaires de consentement des personnes reconnaissables.
3. Confirmer que l'usage est **non commercial** (requis pour les licences NC).

## 6. Premières images intégrées (branche `photos-nasa`)

Trois images NASA, domaine public, licence vérifiée le 13 décembre 2026, registre `src/content/photos.ts`, composant `Photo` (crédit et licence obligatoires) :

| Image | Date | Emplacement |
|---|---|---|
| Lac Tchad depuis l'ISS (ISS072-E-571857) | 24 janv. 2025 | Accueil, bandeau après la mission |
| Lac Tchad en fausses couleurs, Landsat 8 | mars 2017 | Intelligence climatique, « Le territoire vu depuis l'espace » |
| Lac Iro, sud-est du Tchad (ISS072-E-400084) | 21 déc. 2024 | Intelligence climatique |

Les annotations incrustées par la NASA sont en anglais ; la légende le signale.

Pas encore de photographies de personnes : Wikimedia Commons limite les requêtes venant de l'environnement de développement (erreur 429) et Flickr refuse les requêtes automatisées. Les photos de terrain devront être choisies à la main sur ces sites, ou venir d'ISEC CHAD (programme 2025, avec consentements) ou d'une commande à un·e photographe tchadien·ne.
