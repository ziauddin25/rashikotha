import { PrismaClient, Locale } from "@prisma/client";

const db = new PrismaClient();

const signs = [
  {
    slug: "aries",
    symbol: "♈",
    element: "Fire",
    ruler: "Mars",
    gem: "Ruby",
    startMonth: 3,
    startDay: 21,
    endMonth: 4,
    endDay: 19,
    bn: "মেষ",
    en: "Aries",
    hi: "मेष",
    bnDates: "২১ মার্চ - ১৯ এপ্রিল",
    enDates: "March 21 - April 19",
    hiDates: "21 मार्च - 19 अप्रैल",
    bnTraits: ["উদ্যমী", "সাহসী", "সৃজনশীল"],
    enTraits: ["Energetic", "Courageous", "Creative"],
    hiTraits: ["ऊर्जावान", "साहसी", "रचनात्मक"],
  },
  {
    slug: "taurus",
    symbol: "♉",
    element: "Earth",
    ruler: "Venus",
    gem: "Emerald",
    startMonth: 4,
    startDay: 20,
    endMonth: 5,
    endDay: 20,
    bn: "বৃষ",
    en: "Taurus",
    hi: "वृषभ",
    bnDates: "২০ এপ্রিল - ২০ মে",
    enDates: "April 20 - May 20",
    hiDates: "20 अप्रैल - 20 मई",
    bnTraits: ["স্থির", "বিশ্বস্ত", "বাস্তববাদী"],
    enTraits: ["Steady", "Reliable", "Practical"],
    hiTraits: ["स्थिर", "विश्वसनीय", "व्यावहारिक"],
  },
  {
    slug: "gemini",
    symbol: "♊",
    element: "Air",
    ruler: "Mercury",
    gem: "Agate",
    startMonth: 5,
    startDay: 21,
    endMonth: 6,
    endDay: 20,
    bn: "মিথুন",
    en: "Gemini",
    hi: "मिथुन",
    bnDates: "২১ মে - ২০ জুন",
    enDates: "May 21 - June 20",
    hiDates: "21 मई - 20 जून",
    bnTraits: ["কৌতুহলী", "মিলনসার", "বুদ্ধিমান"],
    enTraits: ["Curious", "Social", "Quick-minded"],
    hiTraits: ["जिज्ञासु", "मिलनसार", "बुद्धिमान"],
  },
  {
    slug: "cancer",
    symbol: "♋",
    element: "Water",
    ruler: "Moon",
    gem: "Pearl",
    startMonth: 6,
    startDay: 21,
    endMonth: 7,
    endDay: 22,
    bn: "কর্কট",
    en: "Cancer",
    hi: "कर्क",
    bnDates: "২১ জুন - ২২ জুলাই",
    enDates: "June 21 - July 22",
    hiDates: "21 जून - 22 जुलाई",
    bnTraits: ["যত্নশীল", "আন্তরিক", "কল্পনাপ্রবণ"],
    enTraits: ["Caring", "Intuitive", "Protective"],
    hiTraits: ["देखभाल करने वाला", "अंतर्ज्ञानी", "सुरक्षात्मक"],
  },
  {
    slug: "leo",
    symbol: "♌",
    element: "Fire",
    ruler: "Sun",
    gem: "Peridot",
    startMonth: 7,
    startDay: 23,
    endMonth: 8,
    endDay: 22,
    bn: "সিংহ",
    en: "Leo",
    hi: "सिंह",
    bnDates: "২৩ জুলাই - ২২ আগস্ট",
    enDates: "July 23 - August 22",
    hiDates: "23 जुलाई - 22 अगस्त",
    bnTraits: ["আত্মবিশ্বাসী", "উদার", "সৃজনশীল"],
    enTraits: ["Confident", "Generous", "Creative"],
    hiTraits: ["आत्मविश्वासी", "उदार", "रचनात्मक"],
  },
  {
    slug: "virgo",
    symbol: "♍",
    element: "Earth",
    ruler: "Mercury",
    gem: "Sapphire",
    startMonth: 8,
    startDay: 23,
    endMonth: 9,
    endDay: 22,
    bn: "কন্যা",
    en: "Virgo",
    hi: "कन्या",
    bnDates: "২৩ আগস্ট - ২২ সেপ্টেম্বর",
    enDates: "August 23 - September 22",
    hiDates: "23 अगस्त - 22 सितंबर",
    bnTraits: ["বিচক্ষণ", "সুশৃঙ্খল", "সহায়ক"],
    enTraits: ["Analytical", "Organized", "Helpful"],
    hiTraits: ["विश्लेषणात्मक", "व्यवस्थित", "सहायक"],
  },
  {
    slug: "libra",
    symbol: "♎",
    element: "Air",
    ruler: "Venus",
    gem: "Opal",
    startMonth: 9,
    startDay: 23,
    endMonth: 10,
    endDay: 22,
    bn: "তুলা",
    en: "Libra",
    hi: "तुला",
    bnDates: "২৩ সেপ্টেম্বর - ২২ অক্টোবর",
    enDates: "September 23 - October 22",
    hiDates: "23 सितंबर - 22 अक्टूबर",
    bnTraits: ["সন্তুলিত", "শান্ত", "কূটনীতিক"],
    enTraits: ["Balanced", "Diplomatic", "Fair-minded"],
    hiTraits: ["संतुलित", "राजनयिक", "न्यायप्रिय"],
  },
  {
    slug: "scorpio",
    symbol: "♏",
    element: "Water",
    ruler: "Mars",
    gem: "Topaz",
    startMonth: 10,
    startDay: 23,
    endMonth: 11,
    endDay: 21,
    bn: "বৃশ্চিক",
    en: "Scorpio",
    hi: "वृश्चिक",
    bnDates: "২৩ অক্টোবর - ২১ নভেম্বর",
    enDates: "October 23 - November 21",
    hiDates: "23 अक्टूबर - 21 नवंबर",
    bnTraits: ["গভীর", "দৃঢ়", "অনুসন্ধিৎসু"],
    enTraits: ["Focused", "Determined", "Insightful"],
    hiTraits: ["गहरा", "दृढ़", "अन्वेषी"],
  },
  {
    slug: "sagittarius",
    symbol: "♐",
    element: "Fire",
    ruler: "Jupiter",
    gem: "Turquoise",
    startMonth: 11,
    startDay: 22,
    endMonth: 12,
    endDay: 21,
    bn: "ধনু",
    en: "Sagittarius",
    hi: "धनु",
    bnDates: "২২ নভেম্বর - ২১ ডিসেম্বর",
    enDates: "November 22 - December 21",
    hiDates: "22 नवंबर - 21 दिसंबर",
    bnTraits: ["অভিযাত্রী", "আশাবাদী", "মুক্তমনা"],
    enTraits: ["Adventurous", "Optimistic", "Open-minded"],
    hiTraits: [" साहसिक", " आशावादी", "खुले विचार"],
  },
  {
    slug: "capricorn",
    symbol: "♑",
    element: "Earth",
    ruler: "Saturn",
    gem: "Garnet",
    startMonth: 12,
    startDay: 22,
    endMonth: 1,
    endDay: 19,
    bn: "মকর",
    en: "Capricorn",
    hi: "मकर",
    bnDates: "২২ ডিসেম্বর - ১৯ জানুয়ারি",
    enDates: "December 22 - January 19",
    hiDates: "22 दिसंबर - 19 जनवरी",
    bnTraits: ["দায়িত্বশীল", "পরিশ্রমী", "ধৈর্যশীল"],
    enTraits: ["Responsible", "Disciplined", "Patient"],
    hiTraits: ["जिम्मेदार", "अनुशासित", "धैर्यवान"],
  },
  {
    slug: "aquarius",
    symbol: "♒",
    element: "Air",
    ruler: "Saturn",
    gem: "Amethyst",
    startMonth: 1,
    startDay: 20,
    endMonth: 2,
    endDay: 18,
    bn: "কুম্ভ",
    en: "Aquarius",
    hi: "कुंभ",
    bnDates: "২০ জানুয়ারি - ১৮ ফেব্রুয়ারি",
    enDates: "January 20 - February 18",
    hiDates: "20 जनवरी - 18 फरवरी",
    bnTraits: ["মৌলিক", "মানবিক", "স্বতন্ত্র"],
    enTraits: ["Original", "Humanitarian", "Independent"],
    hiTraits: ["मौलिक", "मानवतावादी", "स्वतंत्र"],
  },
  {
    slug: "pisces",
    symbol: "♓",
    element: "Water",
    ruler: "Neptune",
    gem: "Aquamarine",
    startMonth: 2,
    startDay: 19,
    endMonth: 3,
    endDay: 20,
    bn: "মীন",
    en: "Pisces",
    hi: "मीन",
    bnDates: "১৯ ফেব্রুয়ারি - ২০ মার্চ",
    enDates: "February 19 - March 20",
    hiDates: "19 फरवरी - 20 मार्च",
    bnTraits: ["সহানুভূতিশীল", "কল্পনাপ্রবণ", "কোমল"],
    enTraits: ["Compassionate", "Imaginative", "Gentle"],
    hiTraits: ["दयालु", "कल्पनाशील", "कोमल"],
  },
];

async function main() {
  for (const sign of signs) {
    const saved = await db.sign.upsert({
      where: { slug: sign.slug },
      update: {
        symbol: sign.symbol,
        element: sign.element,
        ruler: sign.ruler,
        gem: sign.gem,
        startMonth: sign.startMonth,
        startDay: sign.startDay,
        endMonth: sign.endMonth,
        endDay: sign.endDay,
      },
      create: {
        slug: sign.slug,
        symbol: sign.symbol,
        element: sign.element,
        ruler: sign.ruler,
        gem: sign.gem,
        startMonth: sign.startMonth,
        startDay: sign.startDay,
        endMonth: sign.endMonth,
        endDay: sign.endDay,
      },
    });

    await Promise.all([
      db.signTranslation.upsert({
        where: { signId_locale: { signId: saved.id, locale: Locale.bn } },
        update: { name: sign.bn, dates: sign.bnDates, traits: sign.bnTraits },
        create: {
          signId: saved.id,
          locale: Locale.bn,
          name: sign.bn,
          dates: sign.bnDates,
          traits: sign.bnTraits,
        },
      }),
      db.signTranslation.upsert({
        where: { signId_locale: { signId: saved.id, locale: Locale.en } },
        update: { name: sign.en, dates: sign.enDates, traits: sign.enTraits },
        create: {
          signId: saved.id,
          locale: Locale.en,
          name: sign.en,
          dates: sign.enDates,
          traits: sign.enTraits,
        },
      }),
      db.signTranslation.upsert({
        where: { signId_locale: { signId: saved.id, locale: Locale.hi } },
        update: { name: sign.hi, dates: sign.hiDates, traits: sign.hiTraits },
        create: {
          signId: saved.id,
          locale: Locale.hi,
          name: sign.hi,
          dates: sign.hiDates,
          traits: sign.hiTraits,
        },
      }),
    ]);
  }

  const dreamSeeds = [
    ["জল", "Water"],
    ["আকাশ", "Sky"],
    ["বাড়ি", "House"],
    ["ফুল", "Flowers"],
    ["বই", "Book"],
    ["চাবি", "Key"],
    ["সাপ", "Snake"],
    ["পাখি", "Bird"],
    ["সূর্য", "Sun"],
    ["চাঁদ", "Moon"],
  ];
  for (let i = 0; i < 60; i++) {
    const [bnBase, enBase] = dreamSeeds[i % dreamSeeds.length];
    const category = ["স্বাভাবিক", "প্রাকৃতিক", "যাপন", "পরিচিতি"][i % 4];
    const dream = await db.dream.upsert({
      where: { slug: `dream-${i + 1}` },
      update: { category, keywords: [bnBase, enBase.toLowerCase()] },
      create: {
        slug: `dream-${i + 1}`,
        category,
        keywords: [bnBase, enBase.toLowerCase()],
      },
    });
    await Promise.all([
      db.dreamTranslation.upsert({
        where: { dreamId_locale: { dreamId: dream.id, locale: Locale.bn } },
        update: {
          title: `${bnBase} দেখা`,
          meaning: `স্বপ্নে ${bnBase} দেখলে চেতনার মধ্যে একটি নতুন সূচনার ইঙ্গিত পাওয়া যায়। নিজ অনুভূতি ও বর্তমান অবস্থার সঙ্গে যুক্ত করে বিষয়টি বুঝুন।`,
        },
        create: {
          dreamId: dream.id,
          locale: Locale.bn,
          title: `${bnBase} দেখা`,
          meaning: `স্বপ্নে ${bnBase} দেখলে চেতনার মধ্যে একটি নতুন সূচনার ইঙ্গিত পাওয়া যায়। নিজ অনুভূতি ও বর্তমান অবস্থার সঙ্গে যুক্ত করে বিষয়টি বুঝুন।`,
        },
      }),
      db.dreamTranslation.upsert({
        where: { dreamId_locale: { dreamId: dream.id, locale: Locale.en } },
        update: {
          title: `Seeing ${enBase}`,
          meaning: `Seeing ${enBase.toLowerCase()} in a dream can reflect a message from your inner awareness. Consider it alongside your current thoughts and circumstances.`,
        },
        create: {
          dreamId: dream.id,
          locale: Locale.en,
          title: `Seeing ${enBase}`,
          meaning: `Seeing ${enBase.toLowerCase()} in a dream can reflect a message from your inner awareness. Consider it alongside your current thoughts and circumstances.`,
        },
      }),
      db.dreamTranslation.upsert({
        where: { dreamId_locale: { dreamId: dream.id, locale: Locale.hi } },
        update: {
          title: `${enBase} का सपना`,
          meaning: `सपने में ${enBase} को देखना आपके भीतर चल रही भावनाओं का संकेत हो सकता है। इसे अपनी वर्तमान स्थिति और विचारों से जोड़कर समझें।`,
        },
        create: {
          dreamId: dream.id,
          locale: Locale.hi,
          title: `${enBase} का सपना`,
          meaning: `सपने में ${enBase} को देखना आपके भीतर चल रही भावनाओं का संकेत हो सकता है। इसे अपनी वर्तमान स्थिति और विचारों से जोड़कर समझें।`,
        },
      }),
    ]);
  }

  const termNames = [
    "অয়নাংশ",
    "কেন্দ্র",
    "ত্রিকোণ",
    "কুণ্ডলী",
    "নবাংশ",
    "দশা",
    "যোগ",
    "দৃষ্টি",
    "তিথি",
    "নক্ষত্র",
  ];
  for (let i = 0; i < 50; i++) {
    const enName = `Astrology term ${i + 1}`;
    const hiName = `ज्योतिष शब्द ${i + 1}`;
    const term = await db.term.upsert({
      where: { slug: `term-${i + 1}` },
      update: { category: i % 2 === 0 ? "Chart" : "Panchang" },
      create: {
        slug: `term-${i + 1}`,
        category: i % 2 === 0 ? "Chart" : "Panchang",
      },
    });
    await Promise.all([
      db.termTranslation.upsert({
        where: { termId_locale: { termId: term.id, locale: Locale.bn } },
        update: {
          name: termNames[i % termNames.length],
          definition: `জ্যোতিষ শাস্ত্রে ব্যবহৃত গুরুত্বপূর্ণ ধারণা: ${termNames[i % termNames.length]}। এটি জন্মপত্রিকা ও সময়ভিত্তিক ফল বিশ্লেষণে সহায়তা করে।`,
        },
        create: {
          termId: term.id,
          locale: Locale.bn,
          name: termNames[i % termNames.length],
          definition: `জ্যোতিষ শাস্ত্রে ব্যবহৃত গুরুত্বপূর্ণ ধারণা: ${termNames[i % termNames.length]}। এটি জন্মপত্রিকা ও সময়ভিত্তিক ফল বিশ্লেষণে সহায়তা করে।`,
        },
      }),
      db.termTranslation.upsert({
        where: { termId_locale: { termId: term.id, locale: Locale.en } },
        update: {
          name: enName,
          definition: `A useful astrology concept used in chart and time-based interpretation. Its meaning should be considered with the complete chart context.`,
        },
        create: {
          termId: term.id,
          locale: Locale.en,
          name: enName,
          definition: `A useful astrology concept used in chart and time-based interpretation. Its meaning should be considered with the complete chart context.`,
        },
      }),
      db.termTranslation.upsert({
        where: { termId_locale: { termId: term.id, locale: Locale.hi } },
        update: {
          name: hiName,
          definition: `यह ज्योतिष में उपयोग होने वाली एक महत्वपूर्ण अवधारणा है। इसका अर्थ जन्मपत्रिका और समय के संदर्भ में समझा जाता है।`,
        },
        create: {
          termId: term.id,
          locale: Locale.hi,
          name: hiName,
          definition: `यह ज्योतिष में उपयोग होने वाली एक महत्वपूर्ण अवधारणा है। इसका अर्थ जन्मपत्रिका और समय के संदर्भ में समझा जाता है।`,
        },
      }),
    ]);
  }

  for (let i = 0; i < 15; i++) {
    const faq = await db.faq.upsert({
      where: { slug: `faq-${i + 1}` },
      update: { sortOrder: i + 1 },
      create: { slug: `faq-${i + 1}`, sortOrder: i + 1 },
    });
    await Promise.all([
      db.faqTranslation.upsert({
        where: { faqId_locale: { faqId: faq.id, locale: Locale.bn } },
        update: {
          question: `রাশিফল কতটা নির্ভরযোগ্য প্রমাণভিত্তিক? (${i + 1})`,
          answer:
            "রাশিফল আত্মচর্চা ও সম্ভাব্য প্রবণতা বুঝতে সহায়তা করতে পারে, কিন্তু এটি চিকিৎসা, আইনি বা আর্থিক সিদ্ধান্তের নির্ভরযোগ্য বিকল্প নয়।",
        },
        create: {
          faqId: faq.id,
          locale: Locale.bn,
          question: `রাশিফল কতটা নির্ভরযোগ্য প্রমাণভিত্তিক? (${i + 1})`,
          answer:
            "রাশিফল আত্মচর্চা ও সম্ভাব্য প্রবণতা বুঝতে সহায়তা করতে পারে, কিন্তু এটি চিকিৎসা, আইনি বা আর্থিক সিদ্ধান্তের নির্ভরযোগ্য বিকল্প নয়।",
        },
      }),
      db.faqTranslation.upsert({
        where: { faqId_locale: { faqId: faq.id, locale: Locale.en } },
        update: {
          question: `How should I interpret horoscope guidance? (${i + 1})`,
          answer:
            "Horoscopes can support reflection and awareness, but they are not substitutes for medical, legal, or financial advice.",
        },
        create: {
          faqId: faq.id,
          locale: Locale.en,
          question: `How should I interpret horoscope guidance? (${i + 1})`,
          answer:
            "Horoscopes can support reflection and awareness, but they are not substitutes for medical, legal, or financial advice.",
        },
      }),
      db.faqTranslation.upsert({
        where: { faqId_locale: { faqId: faq.id, locale: Locale.hi } },
        update: {
          question: `राशिफल मार्गदर्शन को कैसे समझें? (${i + 1})`,
          answer:
            "राशिफल आत्मचिंतन और जागरूकता में सहायक हो सकता है, लेकिन यह चिकित्सा, कानूनी या वित्तीय सलाह का विकल्प नहीं है।",
        },
        create: {
          faqId: faq.id,
          locale: Locale.hi,
          question: `राशिफल मार्गदर्शन को कैसे समझें? (${i + 1})`,
          answer:
            "राशिफल आत्मचिंतन और जागरूकता में सहायक हो सकता है, लेकिन यह चिकित्सा, कानूनी या वित्तीय सलाह का विकल्प नहीं है।",
        },
      }),
    ]);
  }

  const savedSigns = await db.sign.findMany({ orderBy: { slug: "asc" } });
  for (let a = 0; a < 12; a++) {
    for (let b = 0; b < 12; b++) {
      const signA = savedSigns[a];
      const signB = savedSigns[b];
      const score = 54 + ((a * 7 + b * 5) % 43);
      await db.compatibilityPair.upsert({
        where: { signAId_signBId: { signAId: signA.id, signBId: signB.id } },
        update: { score },
        create: {
          signAId: signA.id,
          signBId: signB.id,
          score,
          love: {
            bn: "একজনের মধ্যে পারস্পরিক শ্রদ্ধা ও যোগাযোগ বাড়লে সম্পর্ক গভীর হতে পারে।",
            en: "Mutual respect and open communication can strengthen the relationship.",
            hi: "आपसी सम्मान और खुला संवाद रिश्ते को मजबूत बना सकता है।",
          },
          friendship: {
            bn: "সহজ আলোচনা ও প্রয়োজনের সময় পরস্পরের পাশে থাকা বন্ধুত্বকে শক্ত করে।",
            en: "Straightforward conversation and dependable support strengthen friendship.",
            hi: "सरल संवाद और विश्वसनीय सहयोग मित्रता को मजबूत करता है।",
          },
          work: {
            bn: "ভিন্ন দক্ষতা ভাগ করে দায়িত্ব বণ্টন করলে যৌথ কাজ ফলদায়ক হবে।",
            en: "Sharing distinct strengths and dividing responsibilities supports productive teamwork.",
            hi: "अलग-अलग क्षमताएं साझा करना और जिम्मेदारियां बांटना टीमवर्क को बेहतर बनाता है।",
          },
        },
      });
    }
  }

  console.log(
    "Seeded 12 signs, 60 dreams, 50 terms, 15 FAQs, and 144 compatibility pairs.",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => db.$disconnect());
