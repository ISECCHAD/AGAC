import { AGAC_2025_PHOTOS, ISEC_PHOTOS, PHOTOS, THIRD_PARTY_PHOTOS, type PhotoRecord } from "@/content/photos";

/**
 * Cinematic backgrounds, "Le Sahel. Notre avenir."
 *
 * Each scene has a poster photograph (always shown first, and kept whenever video is not
 * appropriate) and an optional video. Video slots stay `null` until ISEC CHAD supplies footage
 * whose licence has been checked: no URL is ever invented and no footage is downloaded at random.
 * The expected files and encoding settings are listed in docs/VIDEO-ASSETS.md.
 */
export type VideoSources = {
  /** H.264 MP4, 1920×1080 (16:9), muted, seamless loop. */
  mp4: string;
  /** Optional WebM (VP9) alternative of the same cut. */
  webm?: string;
  /** Optional lighter cut for screens under 768 px (960×540 or vertical 720×1280). Without it, phones keep the photo. */
  mobileMp4?: string;
  credit: string;
  licence: string;
  licenceCheckedOn: string;
};

export type SceneId = "sahel" | "challenges" | "youth" | "solutions" | "futures" | "circles" | "gathering" | "team" | "action" | "ennedi" | "lakeAerial" | "savanna" | "orbit";

export type Scene = {
  id: SceneId;
  poster: PhotoRecord;
  /** Focal point of the poster for object-position (keeps the subject in frame when cropped). */
  focus: string;
  /** The poster carries printed annotations (NASA labels): soften it so they do not read as text. */
  annotated?: boolean;
  video: VideoSources | null;
};

export const SCENES: Record<SceneId, Scene> = {
  // A. Le Sahel: Lake Chad seen from the ISS
  sahel: { id: "sahel", annotated: true, poster: PHOTOS.lakeChadIss2025, focus: "55% 45%", video: null },
  // B. Défis climatiques: the lake's water and vegetation, Landsat 8
  challenges: { id: "challenges", annotated: true, poster: PHOTOS.lakeChadLandsat2017, focus: "50% 50%", video: null },
  // C. La jeunesse en action: AGAC 2025 forum, N'Djamena
  youth: { id: "youth", poster: AGAC_2025_PHOTOS.forumJyEtais, focus: "50% 35%", video: null },
  // D. Solutions: AGAC 2025 forum exchanges
  solutions: { id: "solutions", poster: AGAC_2025_PHOTOS.forumEchange, focus: "50% 40%", video: null },
  // E. Avenirs climatiques africains: Lake Iro, southern Chad, from the ISS
  futures: { id: "futures", annotated: true, poster: PHOTOS.lakeIroIss2024, focus: "50% 50%", video: null },
  // ISEC CHAD's own activities (home hero)
  circles: { id: "circles", poster: ISEC_PHOTOS.circles, focus: "50% 50%", video: null },
  gathering: { id: "gathering", poster: ISEC_PHOTOS.arcades, focus: "50% 40%", video: null },
  team: { id: "team", poster: ISEC_PHOTOS.greenShirts, focus: "55% 45%", video: null },
  action: { id: "action", poster: ISEC_PHOTOS.action, focus: "50% 45%", video: null },
  // Third-party photographs, used with permission (credits in src/content/photos.ts)
  ennedi: { id: "ennedi", poster: THIRD_PARTY_PHOTOS.ennedi, focus: "50% 55%", video: null },
  lakeAerial: { id: "lakeAerial", poster: THIRD_PARTY_PHOTOS.lakeChadAerial, focus: "50% 50%", video: null },
  savanna: { id: "savanna", poster: THIRD_PARTY_PHOTOS.savanna, focus: "40% 45%", video: null },
  // NASA footage from the ISS (2021): Libyan coast, the Sahara, the Nile and Lake Nasser. Public domain.
  orbit: {
    id: "orbit", poster: PHOTOS.saharaNileIss2021, focus: "50% 60%",
    video: {
      mp4: "/video/sahara-iss-1920.mp4", webm: "/video/sahara-iss-1920.webm", mobileMp4: "/video/sahara-iss-960.mp4",
      credit: "NASA", licence: "Public domain (NASA)", licenceCheckedOn: "2026-12-15",
    },
  },
};

/**
 * Home hero: the scenes shown one after another, with a slow crossfade. Each plays its licensed
 * video when one exists, otherwise its photograph. The first one is the poster seen on arrival,
 * in the static HTML and whenever motion is reduced or data saving is on. It alternates ISEC CHAD's
 * own photographs of its activities with landscapes: the Ennedi, Lake Chad, the savanna, and a
 * NASA view of Lake Chad. Footage wanted for this
 * sequence (Ennedi, Sahara, Lake Chad, Sahel communities, African cities, young researchers,
 * climate innovation) is listed in docs/VIDEO-ASSETS.md.
 */
export const HERO_SEQUENCE: SceneId[] = ["circles", "orbit", "ennedi", "gathering", "lakeAerial", "action", "savanna", "team", "sahel"];
