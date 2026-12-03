import {
  formatNumber,
  formatWeekday,
  localizeZodiacSign,
  type AppLocale,
} from "@/src/lib/i18n-format";
import type { SkyFacts, SkyPlanetName } from "@/src/lib/astro";

const planetOrder: readonly SkyPlanetName[] = [
  "Moon",
  "Sun",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Rahu",
  "Ketu",
];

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
    phase: string;
    planet: string;
    sign: string;
    house: string;
    degree: string;
    paksha: Record<string, string>;
    tithiNames: Record<string, string>;
    moonPhaseNames: Record<string, string>;
    planetNames: Record<SkyPlanetName, string>;
  };
}) {
  const weekdayRulers: Record<string, string> = {
    Sunday: "Sun",
    Monday: "Moon",
    Tuesday: "Mars",
    Wednesday: "Mercury",
    Thursday: "Jupiter",
    Friday: "Venus",
    Saturday: "Saturn",
  };
  const factsRows = [
    {
      label: labels.weekday,
      value: `${formatWeekday(new Date(`${facts.date}T06:00:00.000Z`), locale)} · ${labels.planetNames[weekdayRulers[facts.panjika.weekday] as SkyPlanetName] ?? ""}`,
    },
    {
      label: labels.tithi,
      value: `${labels.tithiNames[facts.tithi.name] ?? facts.tithi.name} · ${labels.paksha[facts.tithi.paksha] ?? facts.tithi.paksha}`,
    },
    {
      label: labels.moon,
      value: `${localizeZodiacSign(facts.moonSign, locale)} · ${formatNumber(facts.houses[facts.moonSign], locale)} ${labels.house}`,
    },
    {
      label: labels.phase,
      value:
        labels.moonPhaseNames[facts.moonPhase.name] ?? facts.moonPhase.name,
    },
  ];

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
      <table className="w-full border-collapse text-left text-small">
        <caption className="sr-only">{labels.caption}</caption>
        <thead className="bg-secondary/60">
          <tr>
            <th scope="col" className="p-3 font-semibold sm:p-4">
              {labels.planet}
            </th>
            <th scope="col" className="p-3 font-semibold sm:p-4">
              {labels.sign}
            </th>
            <th scope="col" className="p-3 font-semibold sm:p-4">
              {labels.house}
            </th>
            <th scope="col" className="p-3 text-right font-semibold sm:p-4">
              {labels.degree}
            </th>
          </tr>
        </thead>
        <tbody>
          {factsRows.map((row) => (
            <tr key={row.label} className="border-t border-border">
              <th scope="row" colSpan={2} className="p-3 font-medium sm:p-4">
                {row.label}
              </th>
              <td colSpan={2} className="p-3 text-muted-foreground sm:p-4">
                {row.value}
              </td>
            </tr>
          ))}
          {planetOrder.map((planet) => {
            const position = facts.planets[planet];
            return (
              <tr key={planet} className="border-t border-border">
                <th scope="row" className="p-3 font-medium sm:p-4">
                  {labels.planetNames[planet]}
                </th>
                <td className="p-3 sm:p-4">
                  {localizeZodiacSign(position.sign, locale)}
                </td>
                <td className="p-3 text-muted-foreground sm:p-4">
                  {formatNumber(facts.houses[position.sign], locale)}
                </td>
                <td className="p-3 text-right text-muted-foreground sm:p-4">
                  {formatNumber(
                    Number(position.degreeInSign.toFixed(1)),
                    locale,
                  )}
                  °
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
