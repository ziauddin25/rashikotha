import { Body, Observer, SearchRiseSet } from "astronomy-engine";
import type { BengaliDate } from "./types";

export const DHAKA_COORDINATES = {
  latitude: 23.8103,
  longitude: 90.4125,
  elevationMeters: 4,
  timeZone: "Asia/Dhaka",
} as const;

export const DHAKA_OBSERVER = new Observer(
  DHAKA_COORDINATES.latitude,
  DHAKA_COORDINATES.longitude,
  DHAKA_COORDINATES.elevationMeters,
);

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const RAHU_KAL_SEGMENTS = [8, 2, 7, 5, 6, 4, 3] as const;

const BENGALI_MONTHS = [
  "Boishakh",
  "Jyoishtho",
  "Ashar",
  "Shraban",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Agrahayan",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

function localDateParts(date: Date, timeZone: string) {
  if (!Number.isFinite(date.getTime())) {
    throw new RangeError("date must be a valid Date");
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "long",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  const weekday = get("weekday");

  if (!year || !month || !day || !weekday) {
    throw new Error(`Unable to determine calendar date for ${timeZone}`);
  }

  return { year, month, day, weekday };
}

function dhakaDateParts(date: Date) {
  return localDateParts(date, DHAKA_COORDINATES.timeZone);
}

function localMidnightUtc(
  year: number,
  month: number,
  day: number,
  timeZone: string,
) {
  const targetMidnight = Date.UTC(year, month - 1, day);
  let guess = targetMidnight;

  for (let iteration = 0; iteration < 3; iteration++) {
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
    const getNumber = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((part) => part.type === type)?.value);
    const representedAsUtc = Date.UTC(
      getNumber("year"),
      getNumber("month") - 1,
      getNumber("day"),
      getNumber("hour"),
      getNumber("minute"),
      getNumber("second"),
    );
    guess += targetMidnight - representedAsUtc;
  }

  return new Date(guess);
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function bengaliCalendarDate(date: Date): BengaliDate {
  const { year, month, day } = dhakaDateParts(date);
  const calendarStartYear =
    month > 4 || (month === 4 && day >= 14) ? year : year - 1;
  const start = Date.UTC(calendarStartYear, 3, 14);
  const target = Date.UTC(year, month - 1, day);
  let dayOfYear = Math.floor((target - start) / 86_400_000);
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 29, 30];

  if (isLeapYear(calendarStartYear + 1)) {
    monthLengths[10] = 30;
  }

  for (let monthIndex = 0; monthIndex < monthLengths.length; monthIndex++) {
    if (dayOfYear < monthLengths[monthIndex]) {
      return {
        year: calendarStartYear - 593,
        month: BENGALI_MONTHS[monthIndex],
        day: dayOfYear + 1,
      };
    }
    dayOfYear -= monthLengths[monthIndex];
  }

  throw new RangeError("Date falls outside the supported Bangla calendar year");
}

function formatLocalTime(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function calculateSunriseSunset(
  date: Date,
  observer: Observer = DHAKA_OBSERVER,
  timeZone: string = DHAKA_COORDINATES.timeZone,
): { sunrise: string | null; sunset: string | null } {
  const { year, month, day } = localDateParts(date, timeZone);
  const utcDayStart = localMidnightUtc(year, month, day, timeZone);
  const utcDayEnd = new Date(utcDayStart.getTime() + 24 * 60 * 60 * 1000);
  const sunrise = SearchRiseSet(Body.Sun, observer, +1, utcDayStart, 1.1);
  const sunset = SearchRiseSet(Body.Sun, observer, -1, utcDayEnd, 1.1);

  return {
    sunrise: sunrise ? formatLocalTime(sunrise.date, timeZone) : null,
    sunset: sunset ? formatLocalTime(sunset.date, timeZone) : null,
  };
}

export function calculateRahuKal(
  date: Date,
  sunrise: string | null,
  sunset: string | null,
): { start: string; end: string } | null {
  if (!sunrise || !sunset) return null;

  const { weekday } = dhakaDateParts(date);
  const weekdayIndex = WEEKDAYS.indexOf(weekday as (typeof WEEKDAYS)[number]);
  if (weekdayIndex < 0) throw new Error(`Unknown weekday: ${weekday}`);

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      throw new RangeError(`Invalid local time: ${time}`);
    }
    return hours * 60 + minutes;
  };

  const startMinutes = toMinutes(sunrise);
  const segmentLength = (toMinutes(sunset) - startMinutes) / 8;
  if (segmentLength <= 0) throw new RangeError("Sunset must follow sunrise");

  const segment = RAHU_KAL_SEGMENTS[weekdayIndex];
  const formatMinutes = (minutes: number) => {
    const rounded = Math.round(minutes);
    return `${String(Math.floor(rounded / 60) % 24).padStart(2, "0")}:${String(rounded % 60).padStart(2, "0")}`;
  };

  return {
    start: formatMinutes(startMinutes + (segment - 1) * segmentLength),
    end: formatMinutes(startMinutes + segment * segmentLength),
  };
}

export function weekdayInDhaka(date: Date): string {
  return dhakaDateParts(date).weekday;
}
