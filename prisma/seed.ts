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
    {
      slug: "dream-1",
      keywords: ["জল", "water", "पानी"],
      translations: {
        bn: {
          title: "স্বপ্নে জল দেখা",
          meaning:
            "জলকে অনেক সময় অনুভূতি ও পরিবর্তনের প্রতীক হিসেবে দেখা হয়। স্বপ্নের পরিবেশ এবং আপনার অনুভূতির সঙ্গে মিলিয়ে এর অর্থ ভাবুন।",
        },
        en: {
          title: "Dreaming of water",
          meaning:
            "Water is often treated as a symbol of feelings and change. Consider the setting and how you felt in the dream.",
        },
        hi: {
          title: "सपने में पानी देखना",
          meaning:
            "पानी को अक्सर भावनाओं और बदलाव का प्रतीक माना जाता है। सपने के माहौल और उसमें महसूस हुई भावना के संदर्भ में इसका अर्थ सोचें।",
        },
      },
    },
    {
      slug: "dream-2",
      keywords: ["আকাশ", "sky", "आकाश"],
      translations: {
        bn: {
          title: "স্বপ্নে আকাশ দেখা",
          meaning:
            "খোলা আকাশ নতুন সম্ভাবনা বা বিস্তৃত দৃষ্টিভঙ্গির কথা মনে করাতে পারে। স্বপ্নে আকাশটি কেমন ছিল, সেটিও বিবেচনা করুন।",
        },
        en: {
          title: "Dreaming of the sky",
          meaning:
            "An open sky may bring to mind possibility or a wider perspective. The sky's appearance in the dream can add personal context.",
        },
        hi: {
          title: "सपने में आकाश देखना",
          meaning:
            "खुला आकाश नई संभावनाओं या व्यापक दृष्टिकोण की याद दिला सकता है। सपने में आकाश कैसा था, इसे भी ध्यान में रखें।",
        },
      },
    },
    {
      slug: "dream-3",
      keywords: ["বাড়ি", "house", "घर"],
      translations: {
        bn: {
          title: "স্বপ্নে বাড়ি দেখা",
          meaning:
            "বাড়ি পরিচিতি, নিরাপত্তা বা ব্যক্তিগত জীবনের অনুভূতির সঙ্গে যুক্ত হতে পারে। বাড়ির কোন অংশটি স্বপ্নে গুরুত্বপূর্ণ ছিল, তা ভাবুন।",
        },
        en: {
          title: "Dreaming of a house",
          meaning:
            "A house may connect with familiarity, safety, or your personal life. Reflect on which part of the house stood out to you.",
        },
        hi: {
          title: "सपने में घर देखना",
          meaning:
            "घर परिचय, सुरक्षा या निजी जीवन की भावनाओं से जुड़ सकता है। सोचें कि सपने में घर का कौन-सा हिस्सा खास था।",
        },
      },
    },
    {
      slug: "dream-4",
      keywords: ["ফুল", "flower", "फूल"],
      translations: {
        bn: {
          title: "স্বপ্নে ফুল দেখা",
          meaning:
            "ফুল সৌন্দর্য, যত্ন বা কোনো কিছুর বিকাশের কথা মনে করাতে পারে। ফুলের রং ও আপনার অনুভূতি ব্যক্তিগত ব্যাখ্যায় ভূমিকা রাখতে পারে।",
        },
        en: {
          title: "Dreaming of flowers",
          meaning:
            "Flowers may suggest beauty, care, or something developing. Their appearance and your feelings can shape a personal interpretation.",
        },
        hi: {
          title: "सपने में फूल देखना",
          meaning:
            "फूल सुंदरता, देखभाल या किसी चीज़ के बढ़ने का संकेत दे सकते हैं। उनका रूप और आपकी भावना निजी अर्थ को प्रभावित कर सकती है।",
        },
      },
    },
    {
      slug: "dream-5",
      keywords: ["বই", "book", "किताब"],
      translations: {
        bn: {
          title: "স্বপ্নে বই দেখা",
          meaning:
            "বই শেখা, স্মৃতি বা নতুন তথ্যের প্রতি আগ্রহের প্রতীক হতে পারে। বইটি পরিচিত ছিল কি না, তা ভেবে দেখুন।",
        },
        en: {
          title: "Dreaming of a book",
          meaning:
            "A book can represent learning, memory, or curiosity about new information. Consider whether the book felt familiar.",
        },
        hi: {
          title: "सपने में किताब देखना",
          meaning:
            "किताब सीखने, स्मृति या नई जानकारी की जिज्ञासा का प्रतीक हो सकती है। सोचें कि वह किताब जानी-पहचानी लगी या नहीं।",
        },
      },
    },
    {
      slug: "dream-6",
      keywords: ["চাবি", "key", "चाबी"],
      translations: {
        bn: {
          title: "স্বপ্নে চাবি দেখা",
          meaning:
            "চাবি কোনো সুযোগ, সমাধান বা ব্যক্তিগত সীমার কথা মনে করাতে পারে। স্বপ্নে চাবিটি কী খুলছিল বা বন্ধ করছিল, তা বিবেচনা করুন।",
        },
        en: {
          title: "Dreaming of a key",
          meaning:
            "A key may bring to mind an opportunity, a solution, or a personal boundary. Think about what it opened or closed in the dream.",
        },
        hi: {
          title: "सपने में चाबी देखना",
          meaning:
            "चाबी किसी अवसर, समाधान या निजी सीमा की याद दिला सकती है। सपने में उससे क्या खुला या बंद हुआ, इस पर विचार करें।",
        },
      },
    },
    {
      slug: "dream-7",
      keywords: ["সাপ", "snake", "साँप"],
      translations: {
        bn: {
          title: "স্বপ্নে সাপ দেখা",
          meaning:
            "সাপের স্বপ্নের অর্থ সংস্কৃতি ও ব্যক্তিগত অভিজ্ঞতা অনুযায়ী বদলায়; এটি ভয়, সতর্কতা বা পরিবর্তনের অনুভূতির সঙ্গে যুক্ত হতে পারে।",
        },
        en: {
          title: "Dreaming of a snake",
          meaning:
            "Snake dreams have different meanings across cultures and experiences; they may connect with fear, caution, or a sense of change.",
        },
        hi: {
          title: "सपने में साँप देखना",
          meaning:
            "साँप के सपने का अर्थ संस्कृति और निजी अनुभव के अनुसार बदलता है; यह डर, सावधानी या बदलाव की भावना से जुड़ सकता है।",
        },
      },
    },
    {
      slug: "dream-8",
      keywords: ["পাখি", "bird", "पक्षी"],
      translations: {
        bn: {
          title: "স্বপ্নে পাখি দেখা",
          meaning:
            "পাখি স্বাধীনতা, দূরত্ব বা যোগাযোগের ভাবনা জাগাতে পারে। পাখিটি উড়ছিল, বসেছিল, নাকি ডাকছিল—সেটি মনে করুন।",
        },
        en: {
          title: "Dreaming of a bird",
          meaning:
            "A bird may bring up ideas of freedom, distance, or communication. Recall whether it was flying, resting, or calling.",
        },
        hi: {
          title: "सपने में पक्षी देखना",
          meaning:
            "पक्षी स्वतंत्रता, दूरी या संवाद के विचार जगा सकता है। याद करें कि वह उड़ रहा था, बैठा था या आवाज़ कर रहा था।",
        },
      },
    },
    {
      slug: "dream-9",
      keywords: ["সূর্য", "sun", "सूरज"],
      translations: {
        bn: {
          title: "স্বপ্নে সূর্য দেখা",
          meaning:
            "সূর্য আলো, শক্তি বা স্পষ্টতার প্রতীক হতে পারে। স্বপ্নে সূর্যের আলো উষ্ণ, তীব্র, নাকি আড়াল করা ছিল, তা ভাবুন।",
        },
        en: {
          title: "Dreaming of the sun",
          meaning:
            "The sun may symbolize light, energy, or clarity. Consider whether its light felt warm, intense, or obscured in the dream.",
        },
        hi: {
          title: "सपने में सूरज देखना",
          meaning:
            "सूरज प्रकाश, ऊर्जा या स्पष्टता का प्रतीक हो सकता है। सोचें कि उसकी रोशनी गर्म, तेज़ या छिपी हुई महसूस हुई।",
        },
      },
    },
    {
      slug: "dream-10",
      keywords: ["চাঁদ", "moon", "चाँद"],
      translations: {
        bn: {
          title: "স্বপ্নে চাঁদ দেখা",
          meaning:
            "চাঁদকে অনেক সময় আবেগ, বিশ্রাম বা পরিবর্তনশীল ছন্দের সঙ্গে যুক্ত করা হয়। স্বপ্নের পর্যায় ও অনুভূতিকে নিজের অভিজ্ঞতার সঙ্গে মিলিয়ে দেখুন।",
        },
        en: {
          title: "Dreaming of the moon",
          meaning:
            "The moon is often associated with emotion, rest, or changing rhythms. Relate its phase and the dream's mood to your own experience.",
        },
        hi: {
          title: "सपने में चाँद देखना",
          meaning:
            "चाँद को अक्सर भावनाओं, विश्राम या बदलती लय से जोड़ा जाता है। उसकी अवस्था और सपने के भाव को अपने अनुभव से जोड़कर देखें।",
        },
      },
    },
  ] as const;
  await db.dream.deleteMany({
    where: {
      slug: {
        in: Array.from({ length: 50 }, (_, index) => `dream-${index + 11}`),
      },
    },
  });
  for (const seed of dreamSeeds) {
    const dream = await db.dream.upsert({
      where: { slug: seed.slug },
      update: { category: "প্রতীক", keywords: [...seed.keywords] },
      create: {
        slug: seed.slug,
        category: "প্রতীক",
        keywords: [...seed.keywords],
      },
    });
    for (const locale of [Locale.bn, Locale.en, Locale.hi]) {
      await db.dreamTranslation.upsert({
        where: { dreamId_locale: { dreamId: dream.id, locale } },
        update: seed.translations[locale],
        create: {
          dreamId: dream.id,
          locale,
          ...seed.translations[locale],
        },
      });
    }
  }

  const termSeeds = [
    {
      slug: "term-ayanamsa",
      category: "Chart",
      bn: {
        name: "অয়নাংশ",
        definition:
          "নিরয়ণ রাশিচক্রে বিষুববিন্দুর সরে যাওয়ার পরিমাপকে অয়নাংশ বলা হয়। ব্যবহৃত মান পদ্ধতিভেদে আলাদা হতে পারে।",
      },
      en: {
        name: "Ayanamsa",
        definition:
          "Ayanamsa measures the offset of the equinox used when relating the tropical and sidereal zodiacs. Its value varies by calculation system.",
      },
      hi: {
        name: "अयनांश",
        definition:
          "अयनांश उष्णकटिबंधीय और निरयन राशिचक्र के बीच विषुव के अंतर को दर्शाता है। इसका मान गणना-पद्धति के अनुसार बदलता है।",
      },
    },
    {
      slug: "term-kendra",
      category: "Chart",
      bn: {
        name: "কেন্দ্র",
        definition:
          "জন্মছকের ১ম, ৪র্থ, ৭ম ও ১০ম ঘরকে কেন্দ্র ঘর বলা হয়। জ্যোতিষ ব্যাখ্যায় এগুলোকে গুরুত্বপূর্ণ কোণ হিসেবে দেখা হয়।",
      },
      en: {
        name: "Kendra",
        definition:
          "The 1st, 4th, 7th, and 10th houses are called kendras. Astrology traditions treat them as important angular houses.",
      },
      hi: {
        name: "केंद्र",
        definition:
          "जन्मपत्रिका के पहले, चौथे, सातवें और दसवें भाव को केंद्र कहा जाता है। ज्योतिष परंपराओं में इन्हें महत्वपूर्ण कोणीय भाव माना जाता है।",
      },
    },
    {
      slug: "term-trikona",
      category: "Chart",
      bn: {
        name: "ত্রিকোণ",
        definition:
          "১ম, ৫ম ও ৯ম ঘরের পারস্পরিক সম্পর্ককে ত্রিকোণ বলা হয়। এর ব্যাখ্যা পুরো জন্মছকের প্রেক্ষাপটে করা হয়।",
      },
      en: {
        name: "Trikona",
        definition:
          "The relationship among the 1st, 5th, and 9th houses is called trikona. It is interpreted in the context of the whole chart.",
      },
      hi: {
        name: "त्रिकोण",
        definition:
          "पहले, पाँचवें और नौवें भाव के संबंध को त्रिकोण कहा जाता है। इसकी व्याख्या पूरी जन्मपत्रिका के संदर्भ में की जाती है।",
      },
    },
    {
      slug: "term-kundli",
      category: "Chart",
      bn: {
        name: "কুণ্ডলী",
        definition:
          "জন্মের সময় ও স্থানের ভিত্তিতে তৈরি আকাশের একটি মানচিত্রকে কুণ্ডলী বা জন্মছক বলা হয়।",
      },
      en: {
        name: "Kundli",
        definition:
          "A kundli, or birth chart, is a map of the sky calculated for a particular time and place of birth.",
      },
      hi: {
        name: "कुंडली",
        definition:
          "जन्म के किसी समय और स्थान के लिए तैयार आकाश के मानचित्र को कुंडली या जन्मपत्रिका कहते हैं।",
      },
    },
    {
      slug: "term-navamsa",
      category: "Chart",
      bn: {
        name: "নবাংশ",
        definition:
          "রাশির প্রতিটি ৩০ ডিগ্রি অংশকে ৯ ভাগে ভাগ করে যে বিভাগীয় ছক তৈরি হয়, সেটি নবাংশ বা D9 ছক।",
      },
      en: {
        name: "Navamsa",
        definition:
          "Navamsa, or the D9 chart, divides each 30-degree sign into nine sections to form a divisional chart.",
      },
      hi: {
        name: "नवांश",
        definition:
          "नवांश या D9 वर्ग कुंडली में प्रत्येक 30-डिग्री राशि को नौ भागों में बांटा जाता है।",
      },
    },
    {
      slug: "term-dasha",
      category: "Chart",
      bn: {
        name: "দশা",
        definition:
          "দশা হলো জ্যোতিষে ব্যবহৃত একটি সময়কালভিত্তিক পদ্ধতি। কোন পদ্ধতি নেওয়া হয়েছে তার ওপর এর হিসাব নির্ভর করে।",
      },
      en: {
        name: "Dasha",
        definition:
          "Dasha is a period-based timing system used in some astrology traditions. Its calculation depends on the system being followed.",
      },
      hi: {
        name: "दशा",
        definition:
          "दशा कुछ ज्योतिष परंपराओं में प्रयुक्त समय-अवधि की पद्धति है। इसकी गणना अपनाई गई पद्धति पर निर्भर करती है।",
      },
    },
    {
      slug: "term-yoga",
      category: "Chart",
      bn: {
        name: "যোগ",
        definition:
          "জন্মছকে গ্রহ, রাশি বা ঘরের নির্দিষ্ট সমন্বয়কে যোগ বলা হয়। বিভিন্ন গ্রন্থে যোগের সংজ্ঞা ও ব্যাখ্যা ভিন্ন হতে পারে।",
      },
      en: {
        name: "Yoga",
        definition:
          "Yoga describes a particular combination of planets, signs, or houses in a chart. Definitions and interpretations vary across texts.",
      },
      hi: {
        name: "योग",
        definition:
          "कुंडली में ग्रहों, राशियों या भावों के विशेष मेल को योग कहा जाता है। अलग-अलग ग्रंथों में इसकी परिभाषा और व्याख्या भिन्न हो सकती है।",
      },
    },
    {
      slug: "term-drishti",
      category: "Chart",
      bn: {
        name: "দৃষ্টি",
        definition:
          "জ্যোতিষে দৃষ্টি বলতে গ্রহের নির্দিষ্ট ঘর বা রাশির ওপর প্রভাবের প্রচলিত ধারণাকে বোঝায়। নিয়ম পদ্ধতিভেদে আলাদা হয়।",
      },
      en: {
        name: "Drishti",
        definition:
          "Drishti is the traditional idea of a planet influencing particular houses or signs. The rules differ between systems.",
      },
      hi: {
        name: "दृष्टि",
        definition:
          "दृष्टि किसी ग्रह के विशेष भावों या राशियों पर प्रभाव की पारंपरिक अवधारणा है। इसके नियम पद्धति के अनुसार बदलते हैं।",
      },
    },
    {
      slug: "term-tithi",
      category: "Panchang",
      bn: {
        name: "তিথি",
        definition:
          "সূর্য ও চাঁদের কৌণিক দূরত্বের ওপর ভিত্তি করে চন্দ্রমাসের প্রতিটি দিনকে তিথি হিসেবে গণনা করা হয়।",
      },
      en: {
        name: "Tithi",
        definition:
          "A tithi is a lunar day defined by the changing angular distance between the Sun and the Moon.",
      },
      hi: {
        name: "तिथि",
        definition:
          "सूर्य और चंद्रमा के बदलते कोणीय अंतर के आधार पर चंद्र मास के प्रत्येक दिन को तिथि कहा जाता है।",
      },
    },
    {
      slug: "term-nakshatra",
      category: "Panchang",
      bn: {
        name: "নক্ষত্র",
        definition:
          "চন্দ্রপথকে ভাগ করা ২৭টি অংশের প্রতিটিকে নক্ষত্র বলা হয়; পঞ্জিকা ও জ্যোতিষে এটি ব্যবহৃত হয়।",
      },
      en: {
        name: "Nakshatra",
        definition:
          "A nakshatra is one of 27 divisions along the Moon's path, used in panjika and astrology traditions.",
      },
      hi: {
        name: "नक्षत्र",
        definition:
          "चंद्रमा के पथ के 27 भागों में से प्रत्येक को नक्षत्र कहते हैं; इसका उपयोग पंचांग और ज्योतिष परंपराओं में होता है।",
      },
    },
  ] as const;
  await db.term.deleteMany({
    where: {
      slug: {
        in: Array.from({ length: 50 }, (_, index) => `term-${index + 1}`),
      },
    },
  });
  for (const seed of termSeeds) {
    const term = await db.term.upsert({
      where: { slug: seed.slug },
      update: { category: seed.category },
      create: { slug: seed.slug, category: seed.category },
    });
    for (const locale of [Locale.bn, Locale.en, Locale.hi]) {
      await db.termTranslation.upsert({
        where: { termId_locale: { termId: term.id, locale } },
        update: seed[locale],
        create: { termId: term.id, locale, ...seed[locale] },
      });
    }
  }

  const faqSeeds = [
    {
      bn: {
        question: "রাশিফল কীভাবে তৈরি হয়?",
        answer:
          "রাশিফল রাশি ও নির্দিষ্ট সময়ের জন্য তৈরি সাধারণ জ্যোতিষভিত্তিক লেখা। একে নিশ্চিত ব্যক্তিগত ভবিষ্যদ্বাণী হিসেবে নেবেন না।",
      },
      en: {
        question: "How are horoscopes created?",
        answer:
          "Horoscopes are general astrology-based readings for a sign and time period. They should not be treated as certain personal predictions.",
      },
      hi: {
        question: "राशिफल कैसे तैयार होते हैं?",
        answer:
          "राशिफल किसी राशि और समय-अवधि के लिए सामान्य ज्योतिष-आधारित पाठ होते हैं। इन्हें निश्चित व्यक्तिगत भविष्यवाणी न मानें।",
      },
    },
    {
      bn: {
        question: "রাশিফল কি নিশ্চিত ভবিষ্যৎ বলে?",
        answer:
          "না। রাশিফল আত্মচর্চা ও বিনোদনের জন্য সাধারণ দিকনির্দেশনা; ব্যক্তিগত ভবিষ্যৎ নিশ্চিতভাবে জানায় না।",
      },
      en: {
        question: "Can a horoscope predict the future with certainty?",
        answer:
          "No. Horoscopes offer general guidance for reflection and entertainment; they cannot establish anyone's future with certainty.",
      },
      hi: {
        question: "क्या राशिफल भविष्य की निश्चित जानकारी देता है?",
        answer:
          "नहीं। राशिफल आत्मचिंतन और मनोरंजन के लिए सामान्य मार्गदर्शन है; यह किसी का भविष्य निश्चित रूप से नहीं बताता।",
      },
    },
    {
      bn: {
        question: "জন্মছক তৈরি করতে কী তথ্য লাগে?",
        answer:
          "গণনার জন্য জন্মতারিখ, স্থানীয় জন্মসময়, অক্ষাংশ, দ্রাঘিমাংশ এবং সময় অঞ্চল প্রয়োজন। সঠিক স্থানাঙ্ক ও সময় অঞ্চল ফলকে প্রভাবিত করে।",
      },
      en: {
        question: "What information is needed to calculate a birth chart?",
        answer:
          "The calculator needs a birth date, local birth time, latitude, longitude, and timezone. Accurate coordinates and timezone affect the result.",
      },
      hi: {
        question: "जन्मपत्रिका बनाने के लिए कौन-सी जानकारी चाहिए?",
        answer:
          "गणना के लिए जन्मतिथि, स्थानीय जन्म समय, अक्षांश, देशांतर और समय क्षेत्र चाहिए। सही निर्देशांक और समय क्षेत्र परिणाम को प्रभावित करते हैं।",
      },
    },
    {
      bn: {
        question: "কুণ্ডলী গণনায় দেওয়া জন্মতথ্য কি সংরক্ষণ করা হয়?",
        answer:
          "প্রকাশ্য কুণ্ডলী গণনা এন্ডপয়েন্ট হিসাবের জন্য তথ্য ব্যবহার করে, কিন্তু এই গণনা নিজে তা সংরক্ষণ করে না।",
      },
      en: {
        question: "Does the kundli calculator save my birth details?",
        answer:
          "The public kundli calculator uses your details to calculate a chart but does not store them as part of that calculation.",
      },
      hi: {
        question: "क्या कुण्डली कैलकुलेटर जन्म विवरण सहेजता है?",
        answer:
          "सार्वजनिक कुण्डली कैलकुलेटर आपके विवरण का उपयोग गणना के लिए करता है, लेकिन इस गणना के हिस्से के रूप में उन्हें सहेजता नहीं है।",
      },
    },
    {
      bn: {
        question: "রাশিকথা কোন কোন ভাষায় পাওয়া যায়?",
        answer:
          "রাশিকথার ইন্টারফেস ও সমর্থিত কনটেন্ট বাংলা, ইংরেজি ও হিন্দিতে পাওয়া যায়।",
      },
      en: {
        question: "Which languages does Rashikotha support?",
        answer:
          "Rashikotha's interface and supported content are available in Bangla, English, and Hindi.",
      },
      hi: {
        question: "राशिकथा किन भाषाओं में उपलब्ध है?",
        answer:
          "राशिकथा का इंटरफ़ेस और समर्थित सामग्री बांग्ला, अंग्रेज़ी और हिंदी में उपलब्ध हैं।",
      },
    },
    {
      bn: {
        question: "চ্যাটে লেখা কথোপকথন কি রাশিকথা সংরক্ষণ করে?",
        answer:
          "রাশিকথা নিজস্ব ডেটাবেসে চ্যাটের কথোপকথন সংরক্ষণ করে না। উত্তর তৈরির জন্য বার্তা AI সেবা প্রদানকারীর কাছে পাঠানো হয়।",
      },
      en: {
        question: "Does Rashikotha store chat conversations?",
        answer:
          "Rashikotha does not store chat conversations in its own database. Messages are sent to an AI service provider to generate responses.",
      },
      hi: {
        question: "क्या राशिकथा चैट बातचीत सहेजती है?",
        answer:
          "राशिकथा अपनी डेटाबेस में चैट बातचीत सहेजती नहीं है। उत्तर बनाने के लिए संदेश AI सेवा प्रदाता को भेजे जाते हैं।",
      },
    },
    {
      bn: {
        question: "রাশিকথা ব্যবহার করতে কি অ্যাকাউন্ট দরকার?",
        answer:
          "প্রকাশ্য রাশিফল, পঞ্জিকা ও অন্যান্য বেশিরভাগ পাতা অ্যাকাউন্ট ছাড়াই দেখা যায়। অ্যাকাউন্ট প্রয়োজন এমন ফিচার ব্যবহারের সময় সাইন ইন করতে হবে।",
      },
      en: {
        question: "Do I need an account to use Rashikotha?",
        answer:
          "Most public horoscope, panjika, and other pages are available without an account. Sign in when using features that require one.",
      },
      hi: {
        question: "क्या राशिकथा उपयोग करने के लिए खाता चाहिए?",
        answer:
          "अधिकांश सार्वजनिक राशिफल, पंचांग और अन्य पृष्ठ बिना खाते देखे जा सकते हैं। जिन सुविधाओं के लिए खाता चाहिए, उनके लिए साइन इन करें।",
      },
    },
    {
      bn: {
        question: "অ্যাকাউন্ট কীভাবে মুছব?",
        answer:
          "সাইন ইন করে অ্যাকাউন্ট পাতার মুছে ফেলার সুবিধা ব্যবহার করুন। নিশ্চিত করার পর অ্যাকাউন্ট ও এর সঙ্গে যুক্ত তথ্য মুছে দেওয়া হয়।",
      },
      en: {
        question: "How can I delete my account?",
        answer:
          "Sign in and use the deletion option on the account page. After confirmation, your account and its associated information are removed.",
      },
      hi: {
        question: "मैं अपना खाता कैसे हटाऊं?",
        answer:
          "साइन इन करके खाता पृष्ठ पर हटाने का विकल्प चुनें। पुष्टि के बाद आपका खाता और उससे जुड़ी जानकारी हटा दी जाती है।",
      },
    },
    {
      bn: {
        question: "জ্যোতিষের তথ্য কি চিকিৎসা বা আর্থিক পরামর্শ?",
        answer:
          "না। জ্যোতিষের তথ্য চিকিৎসা, আইনি বা আর্থিক পরামর্শের বিকল্প নয়। প্রয়োজন হলে সংশ্লিষ্ট যোগ্য পেশাদারের সঙ্গে কথা বলুন।",
      },
      en: {
        question: "Is astrology content medical or financial advice?",
        answer:
          "No. Astrology content is not a substitute for medical, legal, or financial advice. Consult a qualified professional when needed.",
      },
      hi: {
        question: "क्या ज्योतिष सामग्री चिकित्सा या वित्तीय सलाह है?",
        answer:
          "नहीं। ज्योतिष सामग्री चिकित्सा, कानूनी या वित्तीय सलाह का विकल्प नहीं है। आवश्यकता होने पर योग्य पेशेवर से सलाह लें।",
      },
    },
    {
      bn: {
        question: "পরিষেবায় সমস্যা হলে কী করব?",
        answer:
          "কিছুক্ষণ পর আবার চেষ্টা করুন। সমস্যা চলতে থাকলে সাইট পরিচালনাকারীর সঙ্গে যোগাযোগ করুন।",
      },
      en: {
        question: "What should I do if something is unavailable?",
        answer:
          "Please try again later. If the problem continues, contact the site operator.",
      },
      hi: {
        question: "यदि कोई सेवा उपलब्ध न हो तो क्या करें?",
        answer:
          "कुछ समय बाद फिर प्रयास करें। समस्या बनी रहे तो साइट संचालक से संपर्क करें।",
      },
    },
  ] as const;
  await db.faq.deleteMany({
    where: {
      slug: { in: ["faq-11", "faq-12", "faq-13", "faq-14", "faq-15"] },
    },
  });
  for (const [index, seed] of faqSeeds.entries()) {
    const faq = await db.faq.upsert({
      where: { slug: `faq-${index + 1}` },
      update: { sortOrder: index + 1 },
      create: { slug: `faq-${index + 1}`, sortOrder: index + 1 },
    });
    for (const locale of [Locale.bn, Locale.en, Locale.hi]) {
      await db.faqTranslation.upsert({
        where: { faqId_locale: { faqId: faq.id, locale } },
        update: seed[locale],
        create: { faqId: faq.id, locale, ...seed[locale] },
      });
    }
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
