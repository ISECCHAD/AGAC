import { AGAC_2025_PHOTOS, CHAD_PHOTOS, ISEC_PHOTOS, THIRD_PARTY_PHOTOS, type PhotoRecord } from "@/content/photos";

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

export type SceneId = "sahel" | "challenges" | "youth" | "solutions" | "futures" | "circles" | "gathering" | "team" | "action" | "ennedi" | "lakeAerial" | "savanna"
  | "lakeYoa" | "ennediCamels" | "zakoumaTiang" | "gueltaMaya" | "ouniangaSerir" | "zakoumaGiraffes" | "ennediSunset" | "zakoumaGiraffe";

export type Scene = {
  id: SceneId;
  poster: PhotoRecord;
  /** Focal point of the poster for object-position (keeps the subject in frame when cropped). */
  focus: string;
  /** Focal point on phones (portrait crop), when it differs. */
  mobileFocus?: string;
  video: VideoSources | null;
};

export const SCENES: Record<SceneId, Scene> = {
  // A. Le Sahel: Lake Chad from the air
  sahel: { id: "sahel", poster: THIRD_PARTY_PHOTOS.lakeChadAerial, focus: "50% 50%", video: null },
  // B. Défis climatiques: a receding shore, cracked soil
  challenges: { id: "challenges", poster: THIRD_PARTY_PHOTOS.dryShore, focus: "55% 60%", video: null },
  // C. La jeunesse en action: AGAC 2025 forum, N'Djamena
  youth: { id: "youth", poster: AGAC_2025_PHOTOS.forumJyEtais, focus: "50% 35%", video: null },
  // D. Solutions: AGAC 2025 forum exchanges
  solutions: { id: "solutions", poster: AGAC_2025_PHOTOS.forumEchange, focus: "50% 40%", video: null },
  // E. Avenirs climatiques africains: the Ennedi massif, Chad
  futures: { id: "futures", poster: THIRD_PARTY_PHOTOS.ennedi, focus: "50% 55%", video: null },
  // ISEC CHAD's own activities (home hero)
  circles: { id: "circles", poster: ISEC_PHOTOS.circles, focus: "50% 50%", video: null },
  gathering: { id: "gathering", poster: ISEC_PHOTOS.arcades, focus: "50% 40%", video: null },
  team: { id: "team", poster: ISEC_PHOTOS.greenShirts, focus: "55% 45%", video: null },
  action: { id: "action", poster: ISEC_PHOTOS.action, focus: "50% 45%", video: null },
  // Third-party photographs, used with permission (credits in src/content/photos.ts)
  ennedi: { id: "ennedi", poster: THIRD_PARTY_PHOTOS.ennedi, focus: "50% 55%", video: null },
  lakeAerial: { id: "lakeAerial", poster: THIRD_PARTY_PHOTOS.lakeChadAerial, focus: "50% 50%", video: null },
  savanna: { id: "savanna", poster: THIRD_PARTY_PHOTOS.savanna, focus: "40% 45%", video: null },
  // Chad, from Wikimedia Commons (home hero)
  lakeYoa: { id: "lakeYoa", poster: CHAD_PHOTOS.lakeYoa, focus: "50% 55%", mobileFocus: "35% 55%", video: null },
  ennediCamels: { id: "ennediCamels", poster: CHAD_PHOTOS.ennediCamels, focus: "50% 50%", mobileFocus: "62% 50%", video: null },
  zakoumaTiang: { id: "zakoumaTiang", poster: CHAD_PHOTOS.zakoumaTiang, focus: "50% 50%", mobileFocus: "55% 50%", video: null },
  gueltaMaya: { id: "gueltaMaya", poster: CHAD_PHOTOS.gueltaMaya, focus: "50% 45%", video: null },
  ouniangaSerir: { id: "ouniangaSerir", poster: CHAD_PHOTOS.ouniangaSerir, focus: "50% 50%", mobileFocus: "30% 50%", video: null },
  zakoumaGiraffes: { id: "zakoumaGiraffes", poster: CHAD_PHOTOS.zakoumaGiraffes, focus: "50% 55%", mobileFocus: "24% 55%", video: null },
  ennediSunset: { id: "ennediSunset", poster: CHAD_PHOTOS.ennediSunset, focus: "55% 55%", mobileFocus: "58% 55%", video: null },
  zakoumaGiraffe: { id: "zakoumaGiraffe", poster: CHAD_PHOTOS.zakoumaGiraffe, focus: "50% 50%", mobileFocus: "60% 50%", video: null },
};

/**
 * Home hero: photographs of Chad only (no video), shown one after another with a crossfade:
 * the Lakes of Ounianga, the Ennedi, Zakouma and Lake Chad. The first one is the image seen on
 * arrival, in the static HTML and whenever motion is reduced or data saving is on.
 * Every file is at least 1920 px wide, except Lake Chad from the air (1600 px).
 */
export const HERO_SEQUENCE: SceneId[] = ["lakeYoa", "ennediCamels", "zakoumaTiang", "lakeAerial", "gueltaMaya", "zakoumaGiraffes", "ouniangaSerir", "ennediSunset", "zakoumaGiraffe"];
