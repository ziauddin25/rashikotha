import {
  formatNumber,
  formatWeekday,
  localizeZodiacSign,
  type AppLocale,
} from "@/src/lib/i18n-format";
import type { SkyFacts, SkyPlanetName } from "@/src/lib/astro";

const visiblePlanets: readonly SkyPlanetName[] = [
  "Sun",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
];

const weekdayRulers: Record<string, SkyPlanetName> = {
  Sunday: "Sun",
  Monday: "Moon",
  Tuesday: "Mars",
  Wednesday: "Mercury",
  Thursday: "Jupiter",
  Friday: "Venus",
  Saturday: "Saturn",
};

function formatHouse(house: number, locale: AppLocale, unit: string) {
  const number = formatNumber(house, locale);
  if (locale === "bn") {
    const suffixes = [
      "ম",
      "য়",
      "য়",
      "র্থ",
      "ম",
      "ষ্ঠ",
      "ম",
      "ম",
      "ম",
      "ম",
      "তম",
      "তম",
    ];
    return `${number}${suffixes[house - 1] ?? "তম"} ${unit}`;
  }
  if (locale === "hi") return `${number}वाँ ${unit}`;
  const suffix =
    house % 100 >= 11 && house % 100 <= 13
      ? "th"
      : house % 10 === 1
        ? "st"
        : house % 10 === 2
          ? "nd"
          : house % 10 === 3
            ? "rd"
            : "th";
  return `${number}${suffix} ${unit}`;
}

const aspects = [
  { name: "conjunction", angle: 0, orb: 8 },
  { name: "sextile", angle: 60, orb: 5 },
  { name: "square", angle: 90, orb: 6 },
  { name: "trine", angle: 120, orb: 6 },
  { name: "opposition", angle: 180, orb: 8 },
] as const;

function moonAspectText(
  facts: SkyFacts,
  labels: {
    aspectNames: Record<string, string>;
    planetNames: Record<SkyPlanetName, string>;
    moonAspectNone: string;
  },
) {
  const moonLongitude = facts.planets.Moon.siderealLongitude;
  const found = visiblePlanets
    .filter((planet) => planet !== "Moon")
    .flatMap((planet) => {
      const longitude = facts.planets[planet].siderealLongitude;
      const separation = Math.abs(
        ((longitude - moonLongitude + 540) % 360) - 180,
      );
      const aspect = aspects.find(
        (candidate) => Math.abs(separation - candidate.angle) <= candidate.orb,
      );
      return aspect ? [{ planet, aspect: aspect.name }] : [];
    })
    .sort((a, b) => {
      const aAspect = aspects.find((item) => item.name === a.aspect)!;
      const bAspect = aspects.find((item) => item.name === b.aspect)!;
      return (
        Math.abs(
          Math.abs(
            ((facts.planets[a.planet].siderealLongitude - moonLongitude + 540) %
              360) -
              180,
          ) - aAspect.angle,
        ) -
        Math.abs(
          Math.abs(
            ((facts.planets[b.planet].siderealLongitude - moonLongitude + 540) %
              360) -
              180,
          ) - bAspect.angle,
        )
      );
    });
  if (!found.length) return labels.moonAspectNone;
  return found
    .map(
      ({ planet, aspect }) =>
        `${labels.planetNames[planet]} ${labels.aspectNames[aspect]}`,
    )
    .join(", ");
}

export function SkyTable({
  facts,
  locale,
  labels,
}: {
  facts: SkyFacts;
  locale: AppLocale;
  labels: {
    caption: string;
    weekday: string;
    tithi: string;
    moon: string;
    moonAspects: string;
    phase: string;
    house: string;
    rulerDay: string;
    retrograde: string;
    moonAspectNone: string;
    paksha: Record<string, string>;
    tithiNames: Record<string, string>;
    tithiQualities: Record<string, string>;
    moonPhaseNames: Record<string, string>;
    aspectNames: Record<string, string>;
    planetNames: Record<SkyPlanetName, string>;
  };
}) {
  const tithiQuality = ["Nanda", "Bhadra", "Jaya", "Rikta", "Purna"][
    (facts.tithi.index - 1) % 5
  ];
  const rows = [
    {
      label: labels.weekday,
      value: `${formatWeekday(new Date(`${facts.date}T06:00:00.000Z`), locale)}, ${labels.planetNames[weekdayRulers[facts.panjika.weekday]]} ${labels.rulerDay}`,
    },
    {
      label: labels.tithi,
      value: `${labels.paksha[facts.tithi.paksha]} ${labels.tithiNames[facts.tithi.name] ?? facts.tithi.name} (${labels.tithiQualities[tithiQuality]})`,
    },
    {
      label: labels.moonAspects,
      value: moonAspectText(facts, labels),
    },
    {
      label: labels.moon,
      value: `${localizeZodiacSign(facts.moonSign, locale)}, ${formatHouse(facts.houses[facts.moonSign], locale, labels.house)}`,
    },
    {
      label: labels.phase,
      value:
        labels.moonPhaseNames[facts.moonPhase.name] ?? facts.moonPhase.name,
    },
    ...visiblePlanets.map((planet) => {
      const position = facts.planets[planet];
      return {
        label: `${labels.planetNames[planet]}${position.retrograde ? ` (${labels.retrograde})` : ""}`,
        value: `${localizeZodiacSign(position.sign, locale)}, ${formatHouse(facts.houses[position.sign], locale, labels.house)}`,
      };
    }),
  ];

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-card">
      <table className="w-full border-collapse text-left text-body">
        <caption className="sr-only">{labels.caption}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{labels.weekday}</th>
            <th scope="col">{labels.moon}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.label}
              className="border-t border-border/70 first:border-t-0 even:bg-secondary/40 transition-colors hover:bg-primary/5"
            >
              <th
                scope="row"
                className="w-1/3 p-4 font-medium text-muted-foreground sm:px-7 sm:py-5"
              >
                {row.label}
              </th>
              <td className="p-4 text-right font-medium sm:px-7 sm:py-5">
                {row.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
