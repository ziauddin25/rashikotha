import { Observer, SiderealTime } from "astronomy-engine";
import { lahiriAyanamsa } from "./ayanamsa";
import { calculateSkyFacts } from "./sky";
import { wholeSignHouses } from "./houses";
import { normalizeDegrees, zodiacSign } from "./zodiac";

function localBirthTimeToUtc(
  date: string,
  time: string,
  timeZone: string,
): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const wallTime = Date.UTC(year, month - 1, day, hours, minutes);
  let guess = wallTime;

  for (let iteration = 0; iteration < 4; iteration++) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(new Date(guess));
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((part) => part.type === type)?.value);
    const actualWallTime = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour"),
      get("minute"),
      get("second"),
    );
    guess += wallTime - actualWallTime;
  }

  const result = new Date(guess);
  const check = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(result);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    check.find((part) => part.type === type)?.value;
  const actualDate = `${value("year")}-${value("month")}-${value("day")}`;
  const actualTime = `${value("hour")}:${value("minute")}`;
  if (actualDate !== date || actualTime !== time) {
    throw new RangeError(
      "The supplied local birth time does not exist in the given timezone.",
    );
  }
  return result;
}

function signedRadians(radians: number): number {
  return (
    ((((radians + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
    Math.PI
  );
}

function altitudeAndHourAngle(
  eclipticLongitude: number,
  localSiderealAngle: number,
  latitude: number,
): { altitude: number; hourAngle: number } {
  const obliquity = (23.4392911 * Math.PI) / 180;
  const longitude = (eclipticLongitude * Math.PI) / 180;
  const lat = (latitude * Math.PI) / 180;
  const rightAscension = Math.atan2(
    Math.cos(obliquity) * Math.sin(longitude),
    Math.cos(longitude),
  );
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(longitude));
  const hourAngle = signedRadians(rightAscension - localSiderealAngle);
  const sinAltitude =
    Math.sin(lat) * Math.sin(declination) +
    Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  return { altitude: Math.asin(sinAltitude), hourAngle };
}

function ascendantLongitude(
  date: Date,
  latitude: number,
  longitude: number,
): number {
  const localSiderealAngle =
    ((((SiderealTime(date) * 15 + longitude) % 360) + 360) % 360) *
    (Math.PI / 180);
  const step = 0.5;
  let previousLongitude = 0;
  let previous = altitudeAndHourAngle(
    previousLongitude,
    localSiderealAngle,
    latitude,
  );

  for (
    let currentLongitude = step;
    currentLongitude <= 360;
    currentLongitude += step
  ) {
    const current = altitudeAndHourAngle(
      currentLongitude,
      localSiderealAngle,
      latitude,
    );
    if (
      previous.altitude * current.altitude <= 0 &&
      previous.hourAngle <= 0 &&
      current.hourAngle <= 0
    ) {
      let low = previousLongitude;
      let high = currentLongitude;
      let lowAltitude = previous.altitude;
      for (let iteration = 0; iteration < 32; iteration++) {
        const middle = (low + high) / 2;
        const middleAltitude = altitudeAndHourAngle(
          middle,
          localSiderealAngle,
          latitude,
        ).altitude;
        if (lowAltitude * middleAltitude <= 0) {
          high = middle;
        } else {
          low = middle;
          lowAltitude = middleAltitude;
        }
      }
      return normalizeDegrees((low + high) / 2);
    }

    previousLongitude = currentLongitude;
    previous = current;
  }

  throw new Error("Unable to determine the ascendant for this birth location.");
}

export function calculateBirthChart(input: {
  dateOfBirth: string;
  timeOfBirth: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}) {
  const date = localBirthTimeToUtc(
    input.dateOfBirth,
    input.timeOfBirth,
    input.timeZone,
  );
  const observer = new Observer(input.latitude, input.longitude, 0);
  const sky = calculateSkyFacts(date, observer);
  const tropicalAscendant = ascendantLongitude(
    date,
    input.latitude,
    input.longitude,
  );
  const siderealAscendant = normalizeDegrees(
    tropicalAscendant - lahiriAyanamsa(date),
  );

  return {
    birthTimeUtc: date.toISOString(),
    ascendant: {
      tropicalLongitude: tropicalAscendant,
      siderealLongitude: siderealAscendant,
      sign: zodiacSign(siderealAscendant),
      degreeInSign: siderealAscendant % 30,
    },
    moonSign: sky.moonSign,
    planets: sky.planets,
    houses: wholeSignHouses(siderealAscendant),
    tithi: sky.tithi,
    nakshatra: sky.nakshatra,
  };
}
