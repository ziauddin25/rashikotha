import type { SkyFacts, ZodiacSignName } from "@/src/lib/astro";

export interface HoroscopeRatings {
  love: number;
  career: number;
  money: number;
  health: number;
  family: number;
}

const BENEFICS = ["Jupiter", "Venus", "Mercury"] as const;
const CHALLENGES = ["Saturn", "Mars", "Rahu", "Ketu"] as const;

function inHouses(
  facts: SkyFacts,
  planets: readonly string[],
  houses: readonly number[],
) {
  return planets.filter((planet) => {
    const position = facts.planets[planet as keyof SkyFacts["planets"]];
    return position && houses.includes(facts.houses[position.sign]);
  }).length;
}

function score(
  facts: SkyFacts,
  positive: readonly number[],
  negative: readonly number[],
) {
  const value =
    inHouses(facts, BENEFICS, positive) +
    inHouses(facts, ["Sun"], positive) * 0.5 -
    inHouses(facts, CHALLENGES, negative);
  return Math.max(1, Math.min(5, Math.round(3 + value / 2)));
}

/** Stable sign-relative scores; prose generation never chooses these values. */
export function calculateHoroscopeRatings(
  facts: SkyFacts,
  period: "daily" | "weekly" | "monthly" | "yearly" = "daily",
): HoroscopeRatings {
  void period;
  return {
    love: score(facts, [1, 5, 7, 11], [5, 7, 8, 12]),
    career: score(facts, [2, 6, 10, 11], [8, 12]),
    money: score(facts, [2, 5, 9, 11], [6, 8, 12]),
    health: score(facts, [1, 6, 9, 11], [1, 6, 8, 12]),
    family: score(facts, [2, 4, 5, 11], [4, 8, 12]),
  };
}

export function ratingsForSign(
  factsBySign: Record<ZodiacSignName, SkyFacts>,
  sign: ZodiacSignName,
  period: "daily" | "weekly" | "monthly" | "yearly",
) {
  return calculateHoroscopeRatings(factsBySign[sign], period);
}
