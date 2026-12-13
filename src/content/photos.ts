import type { L as Localized } from "@/i18n/locale";

/**
 * Photo register. Every image shown on the site is listed here with its source, author,
 * licence and the date the licence was checked. No AI-generated or stock image that could
 * suggest an AGAC activity: external photos are captioned as what they are.
 */
export type PhotoRecord = {
  id: string;
  /** Base path in public/photos without width suffix; files exist at -800.webp and -1600.webp. */
  file: string;
  width: number;
  height: number;
  alt: Localized;
  caption: Localized;
  place: Localized;
  date: string; // acquisition date, ISO
  credit: string;
  licence: Localized;
  source: string;
  licenceCheckedOn: string;
};

const NASA_PD: Localized = {
  fr: "Domaine public (NASA). Annotations NASA en anglais.",
  en: "Public domain (NASA). Annotations by NASA.",
};

export const PHOTOS = {
  lakeChadIss2025: {
    id: "lakeChadIss2025",
    file: "/photos/lac-tchad-iss-2025",
    width: 1600, height: 1066,
    alt: {
      fr: "Photographie du lac Tchad prise depuis l'espace : eaux libres sombres au nord-ouest, vaste zone de végétation verte et de dunes immergées, à la frontière du Tchad, du Niger, du Nigeria et du Cameroun ; N'Djamena au sud-est.",
      en: "Photograph of Lake Chad taken from space: dark open water to the northwest, a wide area of green vegetation and drowned dunes where Chad, Niger, Nigeria and Cameroon meet; N'Djamena to the southeast.",
    },
    caption: {
      fr: "Le lac Tchad, ses eaux, ses zones humides et ses dunes, vus depuis la Station spatiale internationale.",
      en: "Lake Chad — its water, wetlands and dunes — seen from the International Space Station.",
    },
    place: { fr: "Bassin du lac Tchad", en: "Lake Chad Basin" },
    date: "2025-01-24",
    credit: "NASA Earth Observatory — astronaut photograph ISS072-E-571857, ISS Crew Earth Observations Facility, NASA Johnson Space Center",
    licence: NASA_PD,
    source: "https://science.nasa.gov/earth/earth-observatory/lake-chads-water-wetlands-and-dunes-154407/",
    licenceCheckedOn: "2026-12-13",
  },
  lakeChadLandsat2017: {
    id: "lakeChadLandsat2017",
    file: "/photos/lac-tchad-landsat-2017",
    width: 1600, height: 1334,
    alt: {
      fr: "Image satellite en fausses couleurs du lac Tchad : la végétation apparaît en rouge, l'eau libre en bleu-vert, entourées de sable clair.",
      en: "False-colour satellite image of Lake Chad: vegetation shows in red, open water in blue-green, surrounded by pale sand.",
    },
    caption: {
      fr: "Le lac Tchad en fausses couleurs (Landsat 8, mars 2017) : l'infrarouge distingue l'eau (bleu) de la végétation (rouge), difficiles à séparer à l'œil nu.",
      en: "Lake Chad in false colour (Landsat 8, March 2017): infrared separates water (blue) from vegetation (red), which are hard to tell apart by eye.",
    },
    place: { fr: "Lac Tchad", en: "Lake Chad" },
    date: "2017-03",
    credit: "NASA Earth Observatory image by Jesse Allen, using Landsat 8 OLI data from the U.S. Geological Survey",
    licence: { fr: "Domaine public (NASA / USGS).", en: "Public domain (NASA / USGS)." },
    source: "https://science.nasa.gov/earth/earth-observatory/lake-chad/",
    licenceCheckedOn: "2026-12-13",
  },
  lakeIroIss2024: {
    id: "lakeIroIss2024",
    file: "/photos/lac-iro-iss-2024",
    width: 1600, height: 1066,
    alt: {
      fr: "Photographie depuis l'espace du lac Iro, cercle clair éclairé par le reflet du soleil, au milieu de zones humides vertes et de savane brune, avec des panaches de fumée de feux.",
      en: "Photograph from space of Lake Iro, a bright circle lit by sunglint, among green wetlands and brown savanna, with smoke plumes from fires.",
    },
    caption: {
      fr: "Le lac Iro, dans le sud-est du Tchad : zones humides, savane, déboisement autour de Boum Kabir et fumées de feux.",
      en: "Lake Iro, south-eastern Chad: wetlands, savanna, clearing around Boum Kabir and smoke from fires.",
    },
    place: { fr: "Lac Iro, Tchad", en: "Lake Iro, Chad" },
    date: "2024-12-21",
    credit: "NASA Earth Observatory — astronaut photograph ISS072-E-400084, ISS Crew Earth Observations Facility, NASA Johnson Space Center",
    licence: NASA_PD,
    source: "https://science.nasa.gov/earth/earth-observatory/gleaming-waters-in-the-sahel-154134/",
    licenceCheckedOn: "2026-12-13",
  },
} satisfies Record<string, PhotoRecord>;
