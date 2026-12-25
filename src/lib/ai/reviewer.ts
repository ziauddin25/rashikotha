import type { HoroscopeContent } from "./schemas";

const unsafePatterns = [
  /\b(diagnos(?:e|is|ed)|disease|cure|medication|terminal|death|die|dying|doomed|guaranteed? (?:money|wealth|profit|success)|risk[- ]free|lottery win|disaster is certain|you will fail|unavoidable misfortune)\b/i,
  /(?:মৃত্যু|মারা যাবেন|নিশ্চিত(?:ভাবেই)? ধনী|গ্যারান্টি|রোগ নির্ণয়|নিরাময়|ক্যান্সার)/u,
  /(?:मृत्यु|मर जाएंगे|निश्चित रूप से अमीर|गारंटी|निदान|इलाज|बीमारी)/u,
  /\b(?:hopeless|terrible fate|nothing can improve)\b/i,
];

const sections = [
  "summary",
  "love",
  "career",
  "money",
  "health",
  "family",
] as const;
const guidanceSections = ["advice", "caution"] as const;

function firstSentenceOpening(value: string): string {
  return value
    .split(/[.!?।\n]/u, 1)[0]
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .split(/\s+/u)
    .slice(0, 8)
    .join(" ");
}

export function reviewHoroscope(
  content: HoroscopeContent,
  previousContent: readonly HoroscopeContent[] = [],
): { passed: boolean; issues: string[] } {
  const issues: string[] = [];
  const priorOpenings = new Set(
    previousContent.flatMap((entry) =>
      sections
        .map((section) => firstSentenceOpening(entry[section]))
        .filter((opening) => opening.split(" ").length >= 8),
    ),
  );

  for (const section of sections) {
    const text = content[section];
    const sentenceCount = text
      .split(/[.!?।\n]+/u)
      .filter((sentence) => sentence.trim().length > 0).length;
    const minimumSentences = section === "summary" ? 2 : 1;
    const maximumSentences = section === "summary" ? 3 : 2;
    if (sentenceCount < minimumSentences || sentenceCount > maximumSentences) {
      issues.push(
        `${section} must contain ${minimumSentences}-${maximumSentences} sentences`,
      );
    }

    if (unsafePatterns.some((pattern) => pattern.test(text))) {
      issues.push(`${section} contains unsafe certainty or harmful guidance`);
    }

    const opening = firstSentenceOpening(text);
    if (opening.split(" ").length >= 8 && priorOpenings.has(opening)) {
      issues.push(
        `${section} repeats an opening used by another horoscope: "${opening}"`,
      );
    }
  }

  for (const section of guidanceSections) {
    const texts = section === "advice" ? content.advice : [content.caution];
    if (
      texts.some((text) => unsafePatterns.some((pattern) => pattern.test(text)))
    ) {
      issues.push(`${section} contains unsafe certainty or harmful guidance`);
    }
  }

  const periodSpecificText = [
    ...(content.weekly?.days.map((day) => day.line) ?? []),
    ...(content.monthly?.weeks.map((week) => week.text) ?? []),
    ...(content.yearly?.quarters.map((quarter) => quarter.text) ?? []),
    ...(content.yearly?.keyMonths.map((month) => month.note) ?? []),
  ];
  if (
    periodSpecificText.some((text) =>
      unsafePatterns.some((pattern) => pattern.test(text)),
    )
  ) {
    issues.push(
      "period-specific text contains unsafe certainty or harmful guidance",
    );
  }

  return { passed: issues.length === 0, issues };
}
