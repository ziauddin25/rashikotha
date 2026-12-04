import type { ZodiacSign } from "@/src/constants/signs";

export interface ZodiacImageAsset {
  slug: ZodiacSign["slug"];
  src: string;
  width: number;
  height: number;
  orientation: "landscape" | "portrait";
}

const ZODIAC_IMAGE_MAP: Record<ZodiacSign["slug"], ZodiacImageAsset> = {
  aries: {
    slug: "aries",
    src: "/rashi-imgs/aries.webp",
    width: 1200,
    height: 839,
    orientation: "landscape",
  },
  taurus: {
    slug: "taurus",
    src: "/rashi-imgs/taurus.webp",
    width: 1200,
    height: 844,
    orientation: "landscape",
  },
  gemini: {
    slug: "gemini",
    src: "/rashi-imgs/gemini.webp",
    width: 1200,
    height: 839,
    orientation: "landscape",
  },
  cancer: {
    slug: "cancer",
    src: "/rashi-imgs/cancer.webp",
    width: 839,
    height: 1200,
    orientation: "portrait",
  },
  leo: {
    slug: "leo",
    src: "/rashi-imgs/leo.webp",
    width: 842,
    height: 1200,
    orientation: "portrait",
  },
  virgo: {
    slug: "virgo",
    src: "/rashi-imgs/virgo.webp",
    width: 1200,
    height: 843,
    orientation: "landscape",
  },
  libra: {
    slug: "libra",
    src: "/rashi-imgs/libra.webp",
    width: 1200,
    height: 839,
    orientation: "landscape",
  },
  scorpio: {
    slug: "scorpio",
    src: "/rashi-imgs/scorpio.webp",
    width: 838,
    height: 1200,
    orientation: "portrait",
  },
  sagittarius: {
    slug: "sagittarius",
    src: "/rashi-imgs/sagittarius.webp",
    width: 1200,
    height: 839,
    orientation: "landscape",
  },
  capricorn: {
    slug: "capricorn",
    src: "/rashi-imgs/capricorn.webp",
    width: 1200,
    height: 839,
    orientation: "landscape",
  },
  aquarius: {
    slug: "aquarius",
    src: "/rashi-imgs/aquarius.webp",
    width: 1200,
    height: 840,
    orientation: "landscape",
  },
  pisces: {
    slug: "pisces",
    src: "/rashi-imgs/pisces.webp",
    width: 1200,
    height: 840,
    orientation: "landscape",
  },
};

/** Returns the mapped custom zodiac artwork metadata from `public/rashi-imgs/`. */
export function getZodiacImage(slug: string): ZodiacImageAsset | null {
  return ZODIAC_IMAGE_MAP[slug as ZodiacSign["slug"]] ?? null;
}

export const zodiacImageSlugs = Object.keys(
  ZODIAC_IMAGE_MAP,
) as ZodiacSign["slug"][];
