import { z } from "zod";
import { calculateSkyFacts } from "@/src/lib/astro";
import { ApiError, parseDateAtDhakaNoon } from "@/src/lib/api/http";

const dateSchema = z.iso.date();

function serializePlanet(position: {
  tropicalLongitude: number;
  siderealLongitude: number;
  sign: string;
  degreeInSign: number;
  retrograde?: boolean;
}) {
  return {
    tropicalLongitude: position.tropicalLongitude,
    siderealLongitude: position.siderealLongitude,
    sign: position.sign,
    degreeInSign: position.degreeInSign,
    retrograde: position.retrograde ?? false,
  };
}

export function getPanjikaFacts(rawDate: string | undefined) {
  const parsed = dateSchema.safeParse(rawDate);
  if (!parsed.success) {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    return getPanjikaFacts(today);
  }
  const date = parsed.data;
  const facts = calculateSkyFacts(parseDateAtDhakaNoon(date));
  return {
    date: facts.date,
    ayanamsa: facts.ayanamsa,
    moonSign: facts.moonSign,
    tithi: facts.tithi,
    nakshatra: facts.nakshatra,
    moonPhase: facts.moonPhase,
    houses: facts.houses,
    panjika: {
      weekday: facts.panjika.weekday,
      bengaliDate: facts.panjika.bengaliDate,
      sunrise: facts.panjika.sunrise,
      sunset: facts.panjika.sunset,
      rahuKal: facts.panjika.rahuKal,
    },
    planets: Object.fromEntries(
      Object.entries(facts.planets).map(([name, position]) => [
        name,
        serializePlanet(position),
      ]),
    ),
  };
}

export function getPanjikaOrThrow(rawDate: string | undefined) {
  try {
    return getPanjikaFacts(rawDate);
  } catch (error) {
    if (error instanceof RangeError) {
      throw new ApiError(error.message, "VALIDATION_ERROR", 400);
    }
    throw error;
  }
}
