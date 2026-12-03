import {
  Body,
  EclipticGeoMoon,
  GeoVector,
  Illumination,
  MoonPhase,
  RotateVector,
  Rotation_EQJ_ECT,
  SunPosition,
  type Observer,
} from "astronomy-engine";
import { lahiriAyanamsa } from "./ayanamsa";
import { wholeSignHouses } from "./houses";
import {
  bengaliCalendarDate,
  calculateRahuKal,
  calculateSunriseSunset,
  DHAKA_OBSERVER,
  weekdayInDhaka,
} from "./panjika";
import { calculateNakshatra } from "./nakshatra";
import { calculateTithi } from "./tithi";
import {
  degreeInSign,
  normalizeDegrees,
  ZODIAC_SIGNS,
  zodiacSign,
} from "./zodiac";
import type {
  PlanetPosition,
  SkyFacts,
  SkyPlanetName,
  ZodiacSignName,
} from "./types";

const PLANET_BODIES = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
} as const;

const MOON_PHASE_NAMES = [
  "New Moon",
  "Waxing Crescent",
  "First Quarter",
  "Waxing Gibbous",
  "Full Moon",
  "Waning Gibbous",
  "Last Quarter",
  "Waning Crescent",
] as const;

function meanAscendingNodeLongitude(date: Date): number {
  const julianCenturies =
    (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 24 * 60 * 60 * 1000);

  return normalizeDegrees(
    125.04452 -
      1934.136261 * julianCenturies +
      0.0020708 * julianCenturies ** 2 +
      julianCenturies ** 3 / 450000,
  );
}

function positionFromLongitude(
  tropicalLongitude: number,
  ayanamsa: number,
  retrograde = false,
): PlanetPosition {
  const siderealLongitude = normalizeDegrees(tropicalLongitude - ayanamsa);
  return {
    tropicalLongitude: normalizeDegrees(tropicalLongitude),
    siderealLongitude,
    sign: zodiacSign(siderealLongitude),
    degreeInSign: degreeInSign(siderealLongitude),
    retrograde,
  };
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

function localDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  const year = get("year");
  const month = get("month");
  const day = get("day");
  if (!year || !month || !day) {
    throw new Error("Unable to format Dhaka date");
  }
  return `${year}-${month}-${day}`;
}

export function calculateSkyFacts(
  date: Date,
  observer: Observer = DHAKA_OBSERVER,
): SkyFacts {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new RangeError("date must be a valid Date");
  }

  const ayanamsa = lahiriAyanamsa(date);
  const tropicalLongitudes = Object.fromEntries(
    Object.entries(PLANET_BODIES).map(([name, body]) => [
      name,
      bodyLongitude(body, date),
    ]),
  ) as Record<keyof typeof PLANET_BODIES, number>;

  const planets = {} as Record<SkyPlanetName, PlanetPosition>;
  for (const [name, longitude] of Object.entries(tropicalLongitudes)) {
    planets[name as keyof typeof PLANET_BODIES] = positionFromLongitude(
      longitude,
      ayanamsa,
      isRetrograde(PLANET_BODIES[name as keyof typeof PLANET_BODIES], date),
    );
  }

  const rahuLongitude = meanAscendingNodeLongitude(date);
  planets.Rahu = positionFromLongitude(rahuLongitude, ayanamsa, true);
  planets.Ketu = positionFromLongitude(
    normalizeDegrees(rahuLongitude + 180),
    ayanamsa,
    true,
  );

  const moonTropicalLongitude = tropicalLongitudes.Moon;
  const sunTropicalLongitude = tropicalLongitudes.Sun;
  const moonPhaseAngle = normalizeDegrees(MoonPhase(date));
  const illumination = Illumination(Body.Moon, date).phase_fraction;
  const { sunrise, sunset } = calculateSunriseSunset(date, observer);

  return {
    date: localDateKey(date),
    ayanamsa,
    planets,
    moonSign: planets.Moon.sign,
    tithi: calculateTithi(moonTropicalLongitude, sunTropicalLongitude),
    nakshatra: calculateNakshatra(
      normalizeDegrees(moonTropicalLongitude - ayanamsa),
    ),
    moonPhase: {
      angle: moonPhaseAngle,
      illumination,
      name: MOON_PHASE_NAMES[Math.floor((moonPhaseAngle + 22.5) / 45) % 8],
    },
    houses: wholeSignHouses(planets.Moon.siderealLongitude),
    panjika: {
      weekday: weekdayInDhaka(date),
      bengaliDate: bengaliCalendarDate(date),
      sunrise,
      sunset,
      rahuKal: calculateRahuKal(date, sunrise, sunset),
    },
  };
}

export function calculateSkyFactsBySign(
  date: Date,
  observer: Observer = DHAKA_OBSERVER,
): Record<ZodiacSignName, SkyFacts> {
  const sharedFacts = calculateSkyFacts(date, observer);

  return Object.fromEntries(
    ZODIAC_SIGNS.map((sign, index) => [
      sign,
      {
        ...sharedFacts,
        houses: wholeSignHouses(index * 30),
      },
    ]),
  ) as Record<ZodiacSignName, SkyFacts>;
}
