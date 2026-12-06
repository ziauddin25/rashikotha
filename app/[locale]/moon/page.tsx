import type { CSSProperties } from "react";
import { setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { SearchMoonPhase } from "astronomy-engine";
import { Link } from "@/src/i18n/navigation";
import { calculateSkyFacts } from "@/src/lib/astro/sky";
import {
  formatDate,
  formatNumber,
  type AppLocale,
} from "@/src/lib/i18n-format";
import { ArrowRight, Dot } from "lucide-react";
import { translatedPageMetadata } from "@/src/lib/seo";

const PHASE_SLUGS = [
  "new-moon",
  "waxing-crescent",
  "first-quarter",
  "waxing-gibbous",
  "full-moon",
  "waning-gibbous",
  "last-quarter",
  "waning-crescent",
] as const;

type PhaseArt = {
  circle: "dark" | "gold";
  path?: string;
};

const PHASE_ART: PhaseArt[] = [
  { circle: "dark" },
  {
    circle: "dark",
    path: "M 0,-0.96 A 0.96,0.96 0 0 1 0,0.96 A 0.6788225099390857,0.96 0 0 0 0,-0.96 Z",
  },
  {
    circle: "dark",
    path: "M 0,-0.96 A 0.96,0.96 0 0 1 0,0.96 A 5.878304635907295e-17,0.96 0 0 0 0,-0.96 Z",
  },
  {
    circle: "dark",
    path: "M 0,-0.96 A 0.96,0.96 0 0 1 0,0.96 A 0.6788225099390855,0.96 0 0 1 0,-0.96 Z",
  },
  { circle: "gold" },
  {
    circle: "dark",
    path: "M 0,-0.96 A 0.96,0.96 0 0 0 0,0.96 A 0.6788225099390858,0.96 0 0 0 0,-0.96 Z",
  },
  {
    circle: "dark",
    path: "M 0,-0.96 A 0.96,0.96 0 0 0 0,0.96 A 1.7634913907721884e-16,0.96 0 0 1 0,-0.96 Z",
  },
  {
    circle: "dark",
    path: "M 0,-0.96 A 0.96,0.96 0 0 0 0,0.96 A 0.6788225099390854,0.96 0 0 1 0,-0.96 Z",
  },
];

const CARD_BACKGROUNDS = [
  "var(--accent-gold-soft)",
  "var(--surface-soft)",
  "var(--surface-cream-strong)",
  "var(--accent-gold-soft)",
  "var(--surface-soft)",
  "var(--surface-cream-strong)",
  "var(--accent-gold-soft)",
  "var(--surface-soft)",
];

type PhaseCopy = {
  name: string;
  english: string;
  subtitle: string;
  bullets: string[];
};

type MoonCopy = {
  eyebrow: string;
  title: string;
  currentLabel: string;
  effectsTitle: string;
  calendarLabel: string;
  nextFullMoonTitle: string;
  nextFullMoonDesc: string;
  phasesTitle: string;
  nowLabel: string;
  aboutLabel: string;
  aboutTitle: string;
  aboutP1: string;
  aboutP2: string;
  exploreTitle: string;
  illuminated: string;
  daysLater: (days: string) => string;
  links: {
    planets: string;
    lucky: string;
    glossary: string;
  };
  phases: PhaseCopy[];
};

const moonCopy: Record<AppLocale, MoonCopy> = {
  bn: {
    eyebrow: "চাঁদের অবস্থান",
    title: "আজকের চাঁদের অবস্থা",
    currentLabel: "বর্তমান চাঁদের অবস্থা",
    effectsTitle: "এই সময়ের প্রভাব",
    calendarLabel: "চান্দ্র ক্যালেন্ডার",
    nextFullMoonTitle: "পরবর্তী পূর্ণিমা",
    nextFullMoonDesc:
      "পরবর্তী পূর্ণিমার তারিখ, চাঁদ এই সময়ে সম্পূর্ণ আলোকিত হবে। জ্যোতিষশাস্ত্র অনুসারে পূর্ণিমা সম্পূর্ণতা ও মুক্তির মুহূর্ত: যা রাখতে চান এবং যা ছেড়ে দিতে চান, সেই বিষয়ে সৎ চিন্তার সময়।",
    phasesTitle: "চাঁদের ৮টি অবস্থা",
    nowLabel: "এখন",
    aboutLabel: "পরিচয়",
    aboutTitle: "চাঁদের অবস্থা সম্পর্কে",
    aboutP1:
      "চাঁদের অবস্থা আমাদের জীবনে গুরুত্বপূর্ণ প্রভাব ফেলে। প্রতিটি অবস্থার নিজস্ব শক্তি এবং অর্থ রয়েছে যা আমাদের কাজ, সম্পর্ক এবং ব্যক্তিগত উন্নতিকে প্রভাবিত করতে পারে।",
    aboutP2:
      "পূর্ণিমা সম্পূর্ণতা ও মুক্তির সময়, অমাবস্যা নতুন শুরুয়ের সময়। চাঁদের বিভিন্ন অবস্থা বুঝলে আপনি আপনার জীবনের বিভিন্ন ঘটনাকে আরও ভালোভাবে বুঝতে পারবেন।",
    exploreTitle: "আরও দেখুন",
    illuminated: "আলোকিত",
    daysLater: (days) => `${days} দিন পরে`,
    links: {
      planets: "গ্রহের অবস্থান",
      lucky: "ভাগ্যবান উপাদান",
      glossary: "জ্যোতিষ পরিভাষা",
    },
    phases: [
      {
        name: "অমাবস্যা",
        english: "New Moon",
        subtitle: "নতুন শুরু এবং লক্ষ্য নির্ধারণের সময়",
        bullets: [
          "নতুন প্রকল্প শুরু করার উপযুক্ত সময়",
          "লক্ষ্য এবং উদ্দেশ্য নির্ধারণ করুন",
          "ব্যক্তিগত উন্নতির উপর ফোকাস করুন",
        ],
      },
      {
        name: "শুক্লপক্ষের প্রথম দিকে",
        english: "Waxing Crescent",
        subtitle: "আপনার লক্ষ্যে কাজ করার সময়",
        bullets: ["কংক্রিট পদক্ষেপ নিন", "গতি তৈরি করুন", "পরিকল্পনা করুন"],
      },
      {
        name: "প্রথম চতুর্থাংশ",
        english: "First Quarter",
        subtitle: "চ্যালেঞ্জ মোকাবেলা করার সময়",
        bullets: ["বাধা মোকাবেলা করুন", "সামঞ্জস্য করুন", "প্রতিশ্রুতিবদ্ধ থাকুন"],
      },
      {
        name: "শুক্লপক্ষের শেষ দিকে",
        english: "Waxing Gibbous",
        subtitle: "পরিমার্জন এবং সামঞ্জস্যের সময়",
        bullets: [
          "আপনার পদ্ধতি পরিমার্জন করুন",
          "উন্নতি করুন",
          "সম্পূর্ণতার জন্য প্রস্তুত হন",
        ],
      },
      {
        name: "পূর্ণিমা",
        english: "Full Moon",
        subtitle: "সম্পূর্ণতা এবং মুক্তির সময়",
        bullets: [
          "অর্জন উদযাপন করুন",
          "যা আর কাজে আসে না তা ছেড়ে দিন",
          "কৃতজ্ঞতা প্রকাশ করুন",
        ],
      },
      {
        name: "কৃষ্ণপক্ষের প্রথম দিকে",
        english: "Waning Gibbous",
        subtitle: "শেয়ার এবং কৃতজ্ঞতা প্রকাশের সময়",
        bullets: [
          "আপনার জ্ঞান শেয়ার করুন",
          "অন্যদের সাহায্য করুন",
          "শেখা পাঠের উপর চিন্তা করুন",
        ],
      },
      {
        name: "শেষ চতুর্থাংশ",
        english: "Last Quarter",
        subtitle: "ক্ষমা এবং ছেড়ে দেওয়ার সময়",
        bullets: [
          "নিজেকে এবং অন্যদের ক্ষমা করুন",
          "বিদ্বেষ ছেড়ে দিন",
          "নেতিবাচক শক্তি মুক্ত করুন",
        ],
      },
      {
        name: "কৃষ্ণপক্ষের শেষ দিকে",
        english: "Waning Crescent",
        subtitle: "বিশ্রাম এবং চিন্তার সময়",
        bullets: [
          "বিশ্রাম এবং রিচার্জ করুন",
          "চক্রের উপর চিন্তা করুন",
          "নতুন শুরুয়ের জন্য প্রস্তুত হন",
        ],
      },
    ],
  },
  en: {
    eyebrow: "Moon position",
    title: "Today's Moon phase",
    currentLabel: "Current Moon phase",
    effectsTitle: "Influence of this phase",
    calendarLabel: "Lunar calendar",
    nextFullMoonTitle: "Next full moon",
    nextFullMoonDesc:
      "On the next full moon, the Moon will be fully illuminated. In astrology, the full moon is a moment of completion and release: an honest time to reflect on what to keep and what to let go.",
    phasesTitle: "The 8 Moon phases",
    nowLabel: "Now",
    aboutLabel: "Overview",
    aboutTitle: "About the Moon's phases",
    aboutP1:
      "The Moon's phases carry a meaningful rhythm in our lives. Each phase has its own energy and meaning that can influence our work, relationships, and personal growth.",
    aboutP2:
      "The full moon is a time of completion and release; the new moon is a time of fresh beginnings. Understanding the Moon's phases can help you see the events of your life with greater clarity.",
    exploreTitle: "Explore more",
    illuminated: "illuminated",
    daysLater: (days) => `in ${days} days`,
    links: {
      planets: "Planets",
      lucky: "Lucky elements",
      glossary: "Glossary",
    },
    phases: [
      {
        name: "New Moon",
        english: "New Moon",
        subtitle: "A time for new beginnings and setting intentions",
        bullets: [
          "Start a new project",
          "Set goals and intentions",
          "Focus on personal growth",
        ],
      },
      {
        name: "Waxing Crescent",
        english: "Waxing Crescent",
        subtitle: "A time to work toward your goals",
        bullets: ["Take concrete steps", "Build momentum", "Make a plan"],
      },
      {
        name: "First Quarter",
        english: "First Quarter",
        subtitle: "A time to face challenges",
        bullets: ["Overcome obstacles", "Adjust and adapt", "Stay committed"],
      },
      {
        name: "Waxing Gibbous",
        english: "Waxing Gibbous",
        subtitle: "A time to refine and adjust",
        bullets: [
          "Refine your approach",
          "Improve and polish",
          "Prepare for completion",
        ],
      },
      {
        name: "Full Moon",
        english: "Full Moon",
        subtitle: "A time of completion and release",
        bullets: [
          "Celebrate your achievements",
          "Let go of what no longer serves you",
          "Express gratitude",
        ],
      },
      {
        name: "Waning Gibbous",
        english: "Waning Gibbous",
        subtitle: "A time to share and express gratitude",
        bullets: [
          "Share your knowledge",
          "Help others",
          "Reflect on lessons learned",
        ],
      },
      {
        name: "Last Quarter",
        english: "Last Quarter",
        subtitle: "A time to forgive and let go",
        bullets: [
          "Forgive yourself and others",
          "Release resentment",
          "Clear negative energy",
        ],
      },
      {
        name: "Waning Crescent",
        english: "Waning Crescent",
        subtitle: "A time to rest and reflect",
        bullets: [
          "Rest and recharge",
          "Reflect on the cycle",
          "Prepare for new beginnings",
        ],
      },
    ],
  },
  hi: {
    eyebrow: "चंद्रमा की स्थिति",
    title: "आज चंद्रमा की स्थिति",
    currentLabel: "वर्तमान चंद्र कला",
    effectsTitle: "इस समय का प्रभाव",
    calendarLabel: "चंद्र कैलेंडर",
    nextFullMoonTitle: "अगली पूर्णिमा",
    nextFullMoonDesc:
      "अगली पूर्णिमा पर चंद्रमा पूरी तरह से प्रकाशित होगा। ज्योतिष में पूर्णिमा पूर्णता और मुक्ति का क्षण है: क्या रखना है और क्या छोड़ना है, इस पर ईमानदारी से विचार करने का समय।",
    phasesTitle: "चंद्रमा की 8 कलाएँ",
    nowLabel: "अभी",
    aboutLabel: "परिचय",
    aboutTitle: "चंद्रमा की कलाओं के बारे में",
    aboutP1:
      "चंद्रमा की कलाओं का हमारे जीवन में महत्वपूर्ण प्रभाव होता है। हर कला की अपनी ऊर्जा और अर्थ होता है जो हमारे काम, रिश्तों और व्यक्तिगत विकास को प्रभावित कर सकता है।",
    aboutP2:
      "पूर्णिमा पूर्णता और मुक्ति का समय है, अमावस्या नई शुरुआत का। चंद्रमा की विभिन्न कलाओं को समझकर आप अपने जीवन की घटनाओं को बेहतर ढंग से समझ सकते हैं।",
    exploreTitle: "और देखें",
    illuminated: "प्रकाशित",
    daysLater: (days) => `${days} दिन बाद`,
    links: {
      planets: "ग्रह",
      lucky: "भाग्यशाली तत्व",
      glossary: "शब्दावली",
    },
    phases: [
      {
        name: "अमावस्या",
        english: "New Moon",
        subtitle: "नई शुरुआत और संकल्प का समय",
        bullets: [
          "नया कार्य शुरू करने का अच्छा समय",
          "लक्ष्य और उद्देश्य तय करें",
          "व्यक्तिगत विकास पर ध्यान दें",
        ],
      },
      {
        name: "शुक्ल पक्ष का आरंभ",
        english: "Waxing Crescent",
        subtitle: "अपने लक्ष्यों की ओर काम करने का समय",
        bullets: ["ठोस कदम उठाएँ", "गति बनाएँ", "योजना बनाएँ"],
      },
      {
        name: "प्रथम चतुर्थांश",
        english: "First Quarter",
        subtitle: "चुनौतियों का सामना करने का समय",
        bullets: ["बाधाओं पर विजय पाएँ", "समायोजन करें", "प्रतिबद्ध रहें"],
      },
      {
        name: "शुक्ल पक्ष का उत्तरार्ध",
        english: "Waxing Gibbous",
        subtitle: "परिष्कार और समायोजन का समय",
        bullets: ["अपने तरीके को निखारें", "सुधार करें", "पूर्णता के लिए तैयार हों"],
      },
      {
        name: "पूर्णिमा",
        english: "Full Moon",
        subtitle: "पूर्णता और मुक्ति का समय",
        bullets: [
          "उपलब्धियाँ मनाएँ",
          "जो अब काम नहीं आता उसे छोड़ें",
          "कृतज्ञता व्यक्त करें",
        ],
      },
      {
        name: "कृष्ण पक्ष का आरंभ",
        english: "Waning Gibbous",
        subtitle: "साझा करने और कृतज्ञता का समय",
        bullets: [
          "अपना ज्ञान साझा करें",
          "दूसरों की मदद करें",
          "सीखे गए पाठों पर विचार करें",
        ],
      },
      {
        name: "अंतिम चतुर्थांश",
        english: "Last Quarter",
        subtitle: "क्षमा और त्याग का समय",
        bullets: ["स्वयं और दूसरों को क्षमा करें", "द्वेष छोड़ें", "नकारात्मक ऊर्जा मुक्त करें"],
      },
      {
        name: "कृष्ण पक्ष का अंत",
        english: "Waning Crescent",
        subtitle: "विश्राम और चिंतन का समय",
        bullets: [
          "आराम करें और ऊर्जा भरें",
          "चक्र पर विचार करें",
          "नई शुरुआत के लिए तैयार हों",
        ],
      },
    ],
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

function MoonDisc({
  index,
  size,
  className,
  outlined = false,
}: {
  index: number;
  size: number;
  className?: string;
  outlined?: boolean;
}) {
  const art = PHASE_ART[index];
  return (
    <svg
      viewBox="-1 -1 2 2"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="0"
        cy="0"
        r="0.96"
        fill={
          art.circle === "gold"
            ? "var(--accent-gold-soft)"
            : "var(--surface-dark)"
        }
        stroke={outlined || index === 0 ? "var(--on-dark-soft)" : undefined}
        strokeWidth={outlined ? 0.02 : index === 0 ? 0.04 : undefined}
      />
      {art.path ? <path d={art.path} fill="var(--accent-gold-soft)" /> : null}
    </svg>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  "use cache";
  const { locale } = await params;
  return translatedPageMetadata({
    locale,
    path: "/moon",
    namespace: "moon",
  });
}

export default async function MoonPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(locale);
  await connection();

  const copy = moonCopy[appLocale];
  const now = new Date();
  const facts = calculateSkyFacts(now);
  const phaseIndex = Math.floor((facts.moonPhase.angle + 22.5) / 45) % 8;
  const current = copy.phases[phaseIndex];
  const illumination = Math.round(facts.moonPhase.illumination * 100);

  const nextFullMoonTime = SearchMoonPhase(180, now, 40);
  const nextFullMoonDate = nextFullMoonTime?.date ?? now;
  const daysUntilFullMoon = Math.max(
    0,
    Math.ceil((nextFullMoonDate.getTime() - now.getTime()) / 86_400_000),
  );

  const dateLabel = formatDate(now, appLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const fullMoonDateLabel = formatDate(nextFullMoonDate, appLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const exploreLinks = [
    // { href: "/zodiac", label: copy.links.zodiac },
    { href: "/planets", label: copy.links.planets },
    { href: "/lucky", label: copy.links.lucky },
    { href: "/glossary", label: copy.links.glossary },
  ];

  return (
    <article
      className="mx-auto max-w-5xl px-4"
      style={pageStyle}
    >
      <section className="mx-auto max-w-3xl py-6 text-center">
        <div className="mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--muted)]">
          <MoonDisc index={phaseIndex} size={18} className="block" />
          <span>{copy.eyebrow}</span>
          <Sparkle />
        </div>
        <h1 className="text-5xl leading-[1.05] font-semibold tracking-[-0.02em] text-[var(--ink)]">
          {copy.title}
        </h1>
        <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
          {dateLabel}
        </p>
      </section>

      <section className="">
        <div
          className="relative overflow-hidden rounded-3xl px-6 py-10"
          style={darkCardStyle}
        >
          <div className="relative mx-auto grid max-w-4xl items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-14">
            <div className="flex justify-center">
              <div className="relative">
                <div
                  className="absolute -inset-6 rounded-full border border-dashed"
                  style={{ borderColor: "rgba(198,155,60,0.5)" }}
                />
                <div
                  className="absolute -inset-12 rounded-full border"
                  style={{ borderColor: "rgba(90,61,139,0.4)" }}
                />
                <div className="absolute -top-1 right-1">
                  <Sparkle size={14} />
                </div>
                <div className="absolute -bottom-2 left-0">
                  <Sparkle size={10} color="var(--on-dark-soft)" />
                </div>
                <MoonDisc
                  index={phaseIndex}
                  size={190}
                  className="block rounded-full bg-black"
                  outlined
                />
              </div>
            </div>
            <div className="text-center lg:text-left">
              <div className="mb-4 inline-flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--on-dark-soft)]">
                <Sparkle />
                {copy.currentLabel}
              </div>
              <h2 className="text-5xl leading-[1.05] tracking-[-0.02em] text-[var(--on-dark)] sm:text-5xl">
                {current.name}
              </h2>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <span
                  className="rounded-full px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em]"
                  style={{
                    backgroundColor: "var(--surface-dark-elevated)",
                    color: "var(--accent-gold-soft)",
                  }}
                >
                  {current.english}
                </span>
                <span
                  className="rounded-full px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em]"
                  style={{
                    backgroundColor: "var(--accent-gold-soft)",
                    color: "var(--body-strong)",
                  }}
                >
                  {formatNumber(illumination, appLocale)}% {copy.illuminated}
                </span>
              </div>
              <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-[var(--body-strong)] sm:text-base lg:mx-0">
                {current.subtitle}
              </p>
            </div>
          </div>
          <div
            className="relative mx-auto mt-6 max-w-4xl border-t"
            style={{ borderColor: "rgba(250,247,240,0.12)" }}
          >
            <h3 className="mt-5 text-center text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--on-dark-soft)] lg:text-left">
              {copy.effectsTitle}
            </h3>
            <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-3">
              {current.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-baseline py-1.5 text-[14px] leading-relaxed text-[var(--on-dark)]"
                >
                  <Dot />{bullet}
                  {/* <span
                    aria-hidden="true"
                    className="h-1 w-1 shrink-0 translate-y-[-3px] rounded-full"
                    style={{ backgroundColor: "var(--accent-gold)" }}
                  />
                  <Dot /><span>{bullet}</span> */}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="relative mx-auto max-w-4xl">
          <div
            className="absolute top-[22px] right-[6%] left-[6%] hidden h-px sm:block"
            style={{
              background:
                "linear-gradient(90deg, transparent, var(--hairline) 8%, var(--hairline) 92%, transparent)",
            }}
          />
          <div className="inline-flex itmes-cneter gap-6">
            {copy.phases.map((phase, index) => {
              const active = index === phaseIndex;
              return (
                <a
                  key={PHASE_SLUGS[index]}
                  href={`#phase-${PHASE_SLUGS[index]}`}
                  className="group relative flex min-w-0 flex-col items-center text-center"
                >
                  <div
                    className={`relative z-10 rounded-full p-2 transition-all ${
                      active ? "" : "group-hover:bg-[var(--surface-soft)]"
                    }`}
                    style={
                      active
                        ? {
                            background:
                              "radial-gradient(circle, var(--accent-gold-soft) 0%, transparent 70%)",
                            boxShadow:
                              "0 0 0 1.5px var(--accent-gold), 0 0 18px rgba(198,155,60,0.35)",
                          }
                        : undefined
                    }
                  >
                    <MoonDisc index={index} size={45} className="block" />
                  </div>
                  <span
                    className={`mt-3 text-md leading-tight ${
                      active
                        ? "font-medium text-[var(--primary)]"
                        : "text-[var(--muted)] group-hover:text-[var(--ink)]"
                    }`}
                  >
                    {phase.name}
                  </span>
                  {/* {active ? (
                    <span
                      className="mt-1 text-[9px] font-medium uppercase tracking-[0.16em]"
                      style={{ color: "#8a6d1f" }}
                    >
                      ●
                    </span>
                  ) : null} */}
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section className="">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 !border-[#d9cfbe] border-y bg-[var(--surface-soft)] px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <div className="flex justify-center sm:justify-start">
            <div className="relative">
              <div
                className="absolute -inset-4 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(243,231,199,0.9) 0%, rgba(243,231,199,0) 70%)",
                }}
              />
              <MoonDisc index={4} size={104} className="relative block" />
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center gap-2.5">
              <Sparkle size={12} />
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
                {copy.calendarLabel}
              </span>
            </div>
            <h2 className="mb-1.5 text-xl tracking-tight text-[var(--ink)] sm:text-2xl">
              {copy.nextFullMoonTitle}
            </h2>
            <div className="flex flex-wrap items-baseline gap-3">
              <div className="text-3xl leading-[1.15] tracking-[-0.02em] text-[var(--ink)]">
                {fullMoonDateLabel}
              </div>
              <span
                className=" flex items-center rounded-full px-4 py-1 text-sm font-medium uppercase"
                style={{
                  backgroundColor: "var(--accent-gold-soft)",
                  color: "var(--body-strong)",
                }}
              >
                {copy.daysLater(formatNumber(daysUntilFullMoon, appLocale))}
              </span>
            </div>
            <p className="mt-3 text-[15px] leading-[1.75] text-[var(--body)] sm:text-[16px]">
              {copy.nextFullMoonDesc}
            </p>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="flex items-center justify-center gap-2.5 sm:mb-8">
          <Sparkle size={12} color="var(--primary)" />
          <h2 className="text-center text-3xl text-[var(--ink)]">
            {copy.phasesTitle}
          </h2>
        </div>
        <div className="grid grid-cols-1 mt-6 gap-4 md:grid-cols-3 relative">
          {copy.phases.map((phase, index) => {
            const active = index === phaseIndex;
            return (
              <div
                key={PHASE_SLUGS[index]}
                id={`phase-${PHASE_SLUGS[index]}`}
                className="rounded-2xl p-5"
                style={
                  active
                    ? {
                        backgroundColor: "var(--surface-soft)",
                        boxShadow:
                          "inset 0 0 0 1.5px var(--primary), 0 8px 24px rgba(90,61,139,0.10)",
                      }
                    : {
                        backgroundColor: CARD_BACKGROUNDS[index],
                        boxShadow: "inset 0 0 0 1px rgba(20,17,13,0.06)",
                      }
                }
              >
                <div>
                  <MoonDisc
                    index={index}
                    size={64}
                    className="block rounded-full bg-black"
                  />
                  {/* {active ? (
                    <span
                      className="absolute rounded-full px-3 py-1 text-sm font-medium uppercase text-white"
                      style={{ backgroundColor: "var(--primary)", top:'10px', right: '10px'}}
                    >
                      {copy.nowLabel}
                    </span>
                  ) : null} */}
                </div>
                <div className="mt-2">
                  <div className="">
                    <h3
                      className={`text-xl font-semi-bold tracking-[-0.015em]${
                        active ? "text-[var(--primary)]" : "text-[var(--ink)]"
                      }`}
                    >
                      {phase.name}
                    </h3>
                    <span className="text-xs uppercase text-[var(--muted)]">
                      {phase.english}
                    </span>
                  </div>
                  <p className="text-md leading-relaxed text-[var(--body)]" 
                  style={{paddingBottom: '6px', borderBottom: '1px solid #d9cfbe'}}
                  >
                    {phase.subtitle}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {phase.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="text-sm flex items-center text-[var(--muted)]"
                      >
                        <Dot /> {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="py-6">
        <div className="mx-auto max-w-3xl">
          <div className="mb-3 flex justify-center items-center gap-2.5">
            <Sparkle size={12} />
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--muted)]">
              {copy.aboutLabel}
            </span>
          </div>
          <h2 className="text-center text-3xl text-[var(--ink)] sm:text-2xl">
            {copy.aboutTitle}
          </h2>
          <div className="mt-3 space-y-4 text-[15px] leading-[1.8] text-[var(--body)] sm:text-[16px]">
            <p>{copy.aboutP1}</p>
            <p>{copy.aboutP2}</p>
          </div>
        </div>
      </section>
      <section className="py-4" style={{paddingBottom: '40px'}}>
        <div className="max-w-3xl m-auto rounded-2xl border border-border bg-card px-6 py-8 text-center">
          <h2 className="text-center text-2xl text-[var(--ink)] sm:mb-6 sm:text-2xl">
            {copy.exploreTitle}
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
