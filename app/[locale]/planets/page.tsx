import type { CSSProperties } from "react";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import {
  Body,
  EclipticGeoMoon,
  GeoVector,
  RotateVector,
  Rotation_EQJ_ECT,
  SunPosition,
} from "astronomy-engine";
import { Link } from "@/src/i18n/navigation";
import { normalizeDegrees, zodiacSign } from "@/src/lib/astro/zodiac";
import { localizeZodiacSign, type AppLocale } from "@/src/lib/i18n-format";
import { ArrowRight } from "lucide-react";
import { makeStaticMetadata } from "@/src/lib/seo";

const PLANET_SLUGS = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "pluto",
] as const;

type PlanetSlug = (typeof PLANET_SLUGS)[number];

const PLANET_BODIES: Record<PlanetSlug, Body> = {
  sun: Body.Sun,
  moon: Body.Moon,
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
  pluto: Body.Pluto,
};

const PLANET_SYMBOLS: Record<PlanetSlug, string> = {
  sun: "☉",
  moon: "☽",
  mercury: "☿",
  venus: "♀",
  mars: "♂",
  jupiter: "♃",
  saturn: "♄",
  uranus: "♅",
  neptune: "♆",
  pluto: "♇",
};

const PLANET_ENGLISH: Record<PlanetSlug, string> = {
  sun: "Sun",
  moon: "Moon",
  mercury: "Mercury",
  venus: "Venus",
  mars: "Mars",
  jupiter: "Jupiter",
  saturn: "Saturn",
  uranus: "Uranus",
  neptune: "Neptune",
  pluto: "Pluto",
};

const PLANET_IMAGES: Record<PlanetSlug, string> = {
  sun: "/art/planets/sun.webp",
  moon: "/art/moon/full-moon.webp",
  mercury: "/art/planets/mercury.webp",
  venus: "/art/planets/venus.webp",
  mars: "/art/planets/mars.webp",
  jupiter: "/art/planets/jupiter.webp",
  saturn: "/art/planets/saturn.webp",
  uranus: "/art/planets/uranus.webp",
  neptune: "/art/planets/neptune.webp",
  pluto: "/art/planets/pluto.webp",
};

const HEADER_PLANETS: PlanetSlug[] = [
  "sun",
  "venus",
  "mars",
  "jupiter",
  "saturn",
];

const CHIP_STYLES: CSSProperties[] = [
  { backgroundColor: "var(--accent-gold-soft)", color: "var(--accent-gold)" },
  { backgroundColor: "var(--surface-soft)", color: "var(--accent-teal)" },
  { backgroundColor: "var(--surface-cream-strong)", color: "var(--primary)" },
];

const CARD_BACKGROUNDS = [
  "var(--accent-gold-soft)",
  "var(--surface-soft)",
  "var(--surface-cream-strong)",
];

type PlanetCopy = {
  name: string;
  desc: string;
  keywords: string[];
};

type PlanetsCopy = {
  eyebrow: string;
  title: string;
  description: string;
  retroTitle: string;
  retroDesc: string;
  noRetro: string;
  allPlanets: string;
  currentSign: string;
  retrograde: string;
  aboutLabel: string;
  aboutTitle: string;
  aboutP1: string;
  aboutP2: string;
  exploreTitle: string;
  credit: string;
  links: {
    zodiac: string;
    moon: string;
    panjika: string;
    kundli: string;
    dreams: string;
  };
  planets: Record<PlanetSlug, PlanetCopy>;
};

const copy: Record<AppLocale, PlanetsCopy> = {
  bn: {
    eyebrow: "গ্রহের অবস্থান",
    title: "গ্রহের অবস্থান",
    description:
      "এই মুহূর্তে রাশিচক্রে প্রতিটি গ্রহ কোথায় অবস্থান করছে এবং প্রতিটি গ্রহ কী প্রভাব ফেলে। প্রতিদিন আপডেট।",
    retroTitle: "বর্তমানে রেট্রোগ্রেড",
    retroDesc:
      "রেট্রোগ্রেড গ্রহ আপনাকে গতি কমিয়ে পুনর্বিবেচনা করতে বলে। বুধের জন্য যোগাযোগ, শুক্রের জন্য প্রেম, মঙ্গলের জন্য উচ্চাকাঙ্ক্ষা।",
    noRetro: "এই মুহূর্তে কোনো গ্রহ রেট্রোগ্রেড নয়।",
    allPlanets: "সমস্ত গ্রহ",
    currentSign: "বর্তমান রাশি",
    retrograde: "রেট্রোগ্রেড",
    aboutLabel: "পরিচয়",
    aboutTitle: "গ্রহের গতিবিধি",
    aboutP1:
      "গ্রহগুলো আকাশে চলাচল করে এবং বিভিন্ন রাশিতে প্রবেশ করে। প্রতিটি গ্রহের গতিবিধি আমাদের জীবনে বিভিন্ন প্রভাব ফেলে।",
    aboutP2:
      "রেট্রোগ্রেড হল যখন একটি গ্রহ পিছনের দিকে চলতে দেখা যায়। এই সময়ে গ্রহের প্রভাব ভিন্ন হতে পারে এবং আমাদের জীবনে বিভিন্ন চ্যালেঞ্জ নিয়ে আসতে পারে।",
    exploreTitle: "আরও দেখুন",
    credit: "গ্রহের ছবি: নাসা, পাবলিক ডোমেইন।",
    links: {
      zodiac: "রাশিচক্র",
      moon: "চাঁদের অবস্থান",
      panjika: "পঞ্জিকা",
      kundli: "কুণ্ডলী",
      dreams: "স্বপ্নের ব্যাখ্যা",
    },
    planets: {
      sun: {
        name: "সূর্য",
        desc: "অহং, পরিচয় এবং মূল স্বভাবকে প্রতিনিধিত্ব করে",
        keywords: ["পরিচয়", "অহং", "জীবনীশক্তি", "নেতৃত্ব"],
      },
      moon: {
        name: "চাঁদ",
        desc: "আবেগ, প্রবৃত্তি এবং অভ্যন্তরীণ স্বভাবকে প্রতিনিধিত্ব করে",
        keywords: ["আবেগ", "প্রবৃত্তি", "অন্তর্দৃষ্টি", "যত্ন"],
      },
      mercury: {
        name: "বুধ",
        desc: "যোগাযোগ, বুদ্ধিমত্তা এবং যুক্তিকে প্রতিনিধিত্ব করে",
        keywords: ["যোগাযোগ", "বুদ্ধিমত্তা", "শিক্ষা", "ভ্রমণ"],
      },
      venus: {
        name: "শুক্র",
        desc: "ভালোবাসা, সৌন্দর্য এবং সম্পর্ককে প্রতিনিধিত্ব করে",
        keywords: ["ভালোবাসা", "সৌন্দর্য", "সম্পর্ক", "মূল্যবোধ"],
      },
      mars: {
        name: "মঙ্গল",
        desc: "শক্তি, কর্ম এবং ইচ্ছাকে প্রতিনিধিত্ব করে",
        keywords: ["শক্তি", "কর্ম", "ইচ্ছা", "সাহস"],
      },
      jupiter: {
        name: "বৃহস্পতি",
        desc: "সম্প্রসারণ, ভাগ্য এবং জ্ঞানকে প্রতিনিধিত্ব করে",
        keywords: ["সম্প্রসারণ", "ভাগ্য", "জ্ঞান", "দর্শন"],
      },
      saturn: {
        name: "শনি",
        desc: "শৃঙ্খলা, দায়িত্ব এবং কাঠামোকে প্রতিনিধিত্ব করে",
        keywords: ["শৃঙ্খলা", "দায়িত্ব", "কাঠামো", "সীমাবদ্ধতা"],
      },
      uranus: {
        name: "ইউরেনাস",
        desc: "উদ্ভাবন, বিপ্লব এবং পরিবর্তনকে প্রতিনিধিত্ব করে",
        keywords: ["উদ্ভাবন", "বিপ্লব", "পরিবর্তন", "স্বাধীনতা"],
      },
      neptune: {
        name: "নেপচুন",
        desc: "স্বপ্ন, বিভ্রম এবং আধ্যাত্মিকতাকে প্রতিনিধিত্ব করে",
        keywords: ["স্বপ্ন", "বিভ্রম", "আধ্যাত্মিকতা", "সৃজনশীলতা"],
      },
      pluto: {
        name: "প্লুটো",
        desc: "রূপান্তর, শক্তি এবং পুনর্জন্মকে প্রতিনিধিত্ব করে",
        keywords: ["রূপান্তর", "শক্তি", "পুনর্জন্ম", "তীব্রতা"],
      },
    },
  },
  en: {
    eyebrow: "Planet positions",
    title: "Planet positions",
    description:
      "See where each planet is currently placed in the zodiac and what each planet influences. Updated daily.",
    retroTitle: "Currently retrograde",
    retroDesc:
      "A retrograde planet asks you to slow down and reconsider. For Mercury, communication; for Venus, love; for Mars, ambition.",
    noRetro: "No planets are retrograde right now.",
    allPlanets: "All planets",
    currentSign: "Current sign",
    retrograde: "Retrograde",
    aboutLabel: "Overview",
    aboutTitle: "Planetary motion",
    aboutP1:
      "Planets move across the sky and enter different signs. The motion of each planet influences different areas of our lives.",
    aboutP2:
      "Retrograde is when a planet appears to move backward. During this time, a planet's influence can feel different and may bring various challenges into our lives.",
    exploreTitle: "Explore more",
    credit: "Planet images: NASA, public domain.",
    links: {
      zodiac: "Zodiac signs",
      moon: "Moon position",
      panjika: "panjika elements",
      kundli: "kundli",
      dreams: "dreams",
    },
    planets: {
      sun: {
        name: "Sun",
        desc: "Represents ego, identity, and core nature",
        keywords: ["Identity", "Ego", "Vitality", "Leadership"],
      },
      moon: {
        name: "Moon",
        desc: "Represents emotion, instinct, and inner nature",
        keywords: ["Emotion", "Instinct", "Intuition", "Care"],
      },
      mercury: {
        name: "Mercury",
        desc: "Represents communication, intellect, and reasoning",
        keywords: ["Communication", "Intellect", "Learning", "Travel"],
      },
      venus: {
        name: "Venus",
        desc: "Represents love, beauty, and relationships",
        keywords: ["Love", "Beauty", "Relationships", "Values"],
      },
      mars: {
        name: "Mars",
        desc: "Represents energy, action, and desire",
        keywords: ["Energy", "Action", "Desire", "Courage"],
      },
      jupiter: {
        name: "Jupiter",
        desc: "Represents expansion, fortune, and wisdom",
        keywords: ["Expansion", "Fortune", "Wisdom", "Philosophy"],
      },
      saturn: {
        name: "Saturn",
        desc: "Represents discipline, responsibility, and structure",
        keywords: ["Discipline", "Responsibility", "Structure", "Limits"],
      },
      uranus: {
        name: "Uranus",
        desc: "Represents innovation, revolution, and change",
        keywords: ["Innovation", "Revolution", "Change", "Freedom"],
      },
      neptune: {
        name: "Neptune",
        desc: "Represents dreams, illusion, and spirituality",
        keywords: ["Dreams", "Illusion", "Spirituality", "Creativity"],
      },
      pluto: {
        name: "Pluto",
        desc: "Represents transformation, power, and rebirth",
        keywords: ["Transformation", "Power", "Rebirth", "Intensity"],
      },
    },
  },
  hi: {
    eyebrow: "ग्रहों की स्थिति",
    title: "ग्रहों की स्थिति",
    description:
      "देखें कि इस समय राशिचक्र में हर ग्रह कहाँ स्थित है और हर ग्रह क्या प्रभाव डालता है। प्रतिदिन अपडेट।",
    retroTitle: "अभी वक्री",
    retroDesc:
      "वक्री ग्रह आपको गति धीमी करके पुनर्विचार करने के लिए कहता है। बुध के लिए संचार, शुक्र के लिए प्रेम, मंगल के लिए महत्वाकांक्षा।",
    noRetro: "इस समय कोई ग्रह वक्री नहीं है।",
    allPlanets: "सभी ग्रह",
    currentSign: "वर्तमान राशि",
    retrograde: "वक्री",
    aboutLabel: "परिचय",
    aboutTitle: "ग्रहों की गति के बारे में",
    aboutP1:
      "ग्रह आकाश में चलते हैं और विभिन्न राशियों में प्रवेश करते हैं। हर ग्रह की गति हमारे जीवन के विभिन्न क्षेत्रों को प्रभावित करती है।",
    aboutP2:
      "वक्री तब होता है जब कोई ग्रह पीछे की ओर चलता दिखाई देता है। इस समय ग्रह का प्रभाव अलग हो सकता है और हमारे जीवन में विभिन्न चुनौतियाँ ला सकता है।",
    exploreTitle: "और देखें",
    credit: "ग्रहों की छवियाँ: NASA, सार्वजनिक डोमेन।",
    links: {
      zodiac: "राशिचक्र",
      moon: "चंद्रमा की स्थिति",
      panjika: "पंचांग",
      kundli: "कुण्डली",
      dreams: "स्वप्न अर्थ",
    },
    planets: {
      sun: {
        name: "सूर्य",
        desc: "अहं, पहचान और मूल स्वभाव का प्रतिनिधित्व करता है",
        keywords: ["पहचान", "अहं", "जीवनशक्ति", "नेतृत्व"],
      },
      moon: {
        name: "चंद्रमा",
        desc: "भावना, प्रवृत्ति और आंतरिक स्वभाव का प्रतिनिधित्व करता है",
        keywords: ["भावना", "प्रवृत्ति", "अंतर्ज्ञान", "देखभाल"],
      },
      mercury: {
        name: "बुध",
        desc: "संचार, बुद्धि और तर्क का प्रतिनिधित्व करता है",
        keywords: ["संचार", "बुद्धि", "शिक्षा", "यात्रा"],
      },
      venus: {
        name: "शुक्र",
        desc: "प्रेम, सौंदर्य और संबंधों का प्रतिनिधित्व करता है",
        keywords: ["प्रेम", "सौंदर्य", "संबंध", "मूल्य"],
      },
      mars: {
        name: "मंगल",
        desc: "ऊर्जा, कर्म और इच्छा का प्रतिनिधित्व करता है",
        keywords: ["ऊर्जा", "कर्म", "इच्छा", "साहस"],
      },
      jupiter: {
        name: "बृहस्पति",
        desc: "विस्तार, भाग्य और ज्ञान का प्रतिनिधित्व करता है",
        keywords: ["विस्तार", "भाग्य", "ज्ञान", "दर्शन"],
      },
      saturn: {
        name: "शनि",
        desc: "अनुशासन, जिम्मेदारी और संरचना का प्रतिनिधित्व करता है",
        keywords: ["अनुशासन", "जिम्मेदारी", "संरचना", "सीमाएँ"],
      },
      uranus: {
        name: "यूरेनस",
        desc: "नवाचार, क्रांति और परिवर्तन का प्रतिनिधित्व करता है",
        keywords: ["नवाचार", "क्रांति", "परिवर्तन", "स्वतंत्रता"],
      },
      neptune: {
        name: "नेपच्यून",
        desc: "सपने, भ्रम और आध्यात्मिकता का प्रतिनिधित्व करता है",
        keywords: ["सपने", "भ्रम", "आध्यात्मिकता", "रचनात्मकता"],
      },
      pluto: {
        name: "प्लूटो",
        desc: "रूपांतरण, शक्ति और पुनर्जन्म का प्रतिनिधित्व करता है",
        keywords: ["रूपांतरण", "शक्ति", "पुनर्जन्म", "तीव्रता"],
      },
    },
  },
};

const pageStyle = {
  "--ink": "#14110d",
  "--body": "#2f2a25",
  "--muted": "#57514a",
  "--muted-soft": "#7a7468",
  "--hairline": "#d9cfbe",
  "--primary": "#5a3d8b",
  "--accent-gold": "#c69b3c",
  "--accent-teal": "#5b9aa0",
  "--canvas": "#faf7f0",
  "--surface-soft": "#f4ede0",
  "--surface-cream-strong": "#e3d8bf",
  "--surface-dark": "#1a1530",
  "--surface-dark-elevated": "#251f3f",
  "--on-dark": "#faf7f0",
  "--on-dark-soft": "#a09989",
  "--accent-gold-soft": "#f3e7c7",
  "--body-strong": "#221e19",
  "--on-primary": "#ffffff",
} as CSSProperties;

const darkCardStyle: CSSProperties = {
  backgroundColor: "var(--surface-dark)",
  color: "var(--on-dark)",
  backgroundImage:
    "radial-gradient(circle at 12% 18%, rgba(90,61,139,0.18) 1px, transparent 1.5px), radial-gradient(circle at 78% 32%, rgba(198,155,60,0.22) 1px, transparent 1.5px), radial-gradient(circle at 42% 78%, rgba(90,61,139,0.14) 1px, transparent 1.5px), radial-gradient(circle at 88% 88%, rgba(198,155,60,0.18) 1px, transparent 1.5px)",
  backgroundRepeat: "no-repeat",
  backgroundSize: "100% 100%",
};

function Sparkle({
  size = 10,
  color = "var(--accent-gold)",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 0 L13.2 10.8 L24 12 L13.2 13.2 L12 24 L10.8 13.2 L0 12 L10.8 10.8 Z"
        fill={color}
      />
    </svg>
  );
}

function bodyLongitude(body: Body, date: Date): number {
  if (body === Body.Sun) return SunPosition(date).elon;
  if (body === Body.Moon) return EclipticGeoMoon(date).lon;
  const eclipticVector = RotateVector(
    Rotation_EQJ_ECT(date),
    GeoVector(body, date, true),
  );
  return normalizeDegrees(
    (Math.atan2(eclipticVector.y, eclipticVector.x) * 180) / Math.PI,
  );
}

function isRetrograde(body: Body, date: Date): boolean {
  if (body === Body.Sun || body === Body.Moon) return false;
  const before = bodyLongitude(
    body,
    new Date(date.getTime() - 12 * 60 * 60 * 1000),
  );
  const after = bodyLongitude(
    body,
    new Date(date.getTime() + 12 * 60 * 60 * 1000),
  );
  const difference = ((after - before + 540) % 360) - 180;
  return difference < -0.0001;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  const c = copy[appLocale];
  if (!c) return {};
  return makeStaticMetadata({
    locale: appLocale,
    path: "/planets",
    title: c.title,
    description: c.description,
  });
}

export default async function PlanetsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(locale);
  await connection();

  const c = copy[appLocale];
  const now = new Date();

  const computed = PLANET_SLUGS.map((slug) => {
    const tropical = bodyLongitude(PLANET_BODIES[slug], now);
    return {
      slug,
      sign: zodiacSign(tropical),
      retrograde: isRetrograde(PLANET_BODIES[slug], now),
    };
  });

  const planetInfo = Object.fromEntries(
    computed.map((item) => [item.slug, item]),
  ) as Record<PlanetSlug, (typeof computed)[number]>;

  const retrogradePlanets = computed.filter((item) => item.retrograde);

  const exploreLinks = [
    // { href: "/zodiac", label: c.links.zodiac },
    { href: "/moon", label: c.links.moon },
    { href: "/panjika", label: c.links.panjika },
    { href: "/kundli", label: c.links.kundli },
    { href: "/dreams", label: c.links.dreams },
  ];

  return (
    <article
      className="mx-auto max-w-4xl px-4 py-10 sm:py-14"
      style={pageStyle}
    >
      <section className="mx-auto max-w-4xl py-4 text-center">
        {/* <div className="mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--muted)]">
          <Sparkle />
          <span>{c.eyebrow}</span>
          <Sparkle />
        </div> */}
        {/* <div
          className="mb-5 flex items-center justify-center gap-2"
          aria-hidden="true"
        >
          {HEADER_PLANETS.map((slug, index) => (
            <span
              key={slug}
              className="grid h-8 w-8 place-items-center rounded-full text-base sm:h-9 sm:w-9 sm:text-lg"
              style={CHIP_STYLES[index % CHIP_STYLES.length]}
            >
              {PLANET_SYMBOLS[slug]}
            </span>
          ))}
        </div> */}
        <h1 className="text-5xl leading-[1.05] font-semibold tracking-[-0.02em] text-[var(--ink)]">
          {c.title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--body)] sm:mt-4 sm:text-base">
          {c.description}
        </p>
      </section>

      <section className="py-8">
        <div
          className="relative overflow-hidden rounded-3xl px-6 py-9 sm:px-12 sm:py-12"
          style={darkCardStyle}
        >
          <div className="relative mx-auto max-w-4xl text-center">
            <div
              className="mb-5 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em]"
              style={{ color: "var(--accent-gold-soft)" }}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--accent-gold)" }}
              />
              {c.retroTitle}
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--accent-gold)" }}
              />
            </div>
            {retrogradePlanets.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
                {retrogradePlanets.map((item) => (
                  <a
                    key={item.slug}
                    href={`#planet-${item.slug}`}
                    className="group flex flex-col items-center"
                  >
                    <span
                      className="mb-2 flex items-center justify-center mt-2 place-items-center rounded-full text-3xl transition-transform group-hover:scale-105 sm:h-16 sm:w-16 sm:text-4xl"
                      style={{
                        width: '55px', height: '55px',
                        backgroundColor: "var(--surface-dark-elevated)",
                        color: "var(--accent-gold-soft)",
                        boxShadow:
                          "0 0 0 1px rgba(243,231,199,0.18), 0 0 24px rgba(198,155,60,0.15)",
                      }}
                    >
                      <span>{PLANET_SYMBOLS[item.slug]}</span>
                    </span>
                    <span className="text-base tracking-[-0.01em] text-[var(--on-dark)] sm:text-lg">
                      {c.planets[item.slug].name}
                    </span>
                    <span className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[var(--on-dark-soft)]">
                      {PLANET_ENGLISH[item.slug]}
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-[15px] text-[var(--on-dark-soft)]">
                {c.noRetro}
              </p>
            )}
            <p
              className="mx-auto mt-7 max-w-2xl text-[14px] leading-[1.7] sm:text-[15px]"
              style={{ color: "var(--on-dark-soft)" }}
            >
              {c.retroDesc}
            </p>
          </div>
        </div>
      </section>

      <section className="py-8">
        <h2 className="text-center text-3xl tracking-tight text-[var(--ink)]">
          {c.allPlanets}
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
          {PLANET_SLUGS.map((slug, index) => {
            const info = planetInfo[slug];
            const planet = c.planets[slug];
            const isRetro = info.retrograde;
            return (
              <div
                key={slug}
                id={`planet-${slug}`}
                className="scroll-mt-24 rounded-2xl p-5 sm:p-6"
                style={{
                  backgroundColor:
                    CARD_BACKGROUNDS[index % CARD_BACKGROUNDS.length],
                  outline: isRetro
                    ? "1.5px solid var(--accent-gold)"
                    : "none",
                  outlineOffset: "-1.5px",
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <Image
                      src={PLANET_IMAGES[slug]}
                      alt={PLANET_ENGLISH[slug]}
                      width={64}
                      height={64}
                      className="h-12 w-12 shrink-0 rounded-full bg-black object-cover sm:h-16 sm:w-16"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xl leading-tight tracking-[-0.015em] text-[var(--ink)] sm:text-2xl">
                        {planet.name}
                      </h3>
                      <div className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        {PLANET_ENGLISH[slug]}
                      </div>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1 rounded-xl bg-[var(--canvas)] px-3 py-2"
                    style={{ border: "1px solid rgba(20,17,13,0.06)" }}
                  >
                    <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
                      {c.currentSign}
                    </span>
                    :
                    <span className="text-base tracking-tight text-[var(--ink)]">
                      {localizeZodiacSign(info.sign, appLocale)}
                    </span>
                </div>
                  {isRetro ? (
                    <span
                      className="whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--on-primary)]"
                      style={{ backgroundColor: "var(--accent-gold)" }}
                    >
                      ℞ {c.retrograde}
                    </span>
                  ) : null}
                </div>
                <p className="mt-4 text-[14px] leading-[1.7] text-[var(--body)] sm:text-[15px]">
                  {planet.desc}
                </p>
                <div className="flex flex-wrap gap-2 mt-4">
                  {planet.keywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="rounded-full bg-[var(--canvas)] px-3 py-1 text-[12px] text-[var(--body)]"
                      style={{ border: "1px solid rgba(20,17,13,0.06)" }}
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-3xl text-center tracking-tight text-[var(--ink)]">
            {c.aboutTitle}
          </h2>
          <div className="space-y-4 mt-4 text-base leading-[1.8] text-[var(--body)] sm:text-[16px]">
            <p>{c.aboutP1}</p>
            <p>{c.aboutP2}</p>
          </div>
        </div>
      </section>

      <section className="py-8">
        <p className="text-center text-[11px] text-[var(--muted-soft)]">
          {c.credit}
        </p>
      </section>

      <section className="py-8">
        <div className="max-w-3xl m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2 className="text-center text-3xl tracking-tight text-[var(--ink)] sm:mb-6">
            {c.exploreTitle}
          </h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {exploreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                locale={appLocale}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-small font-semibold text-primary-foreground transition-colors"
                style={{background:'#010736'}}
              >
                {link.label}{" "} <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
