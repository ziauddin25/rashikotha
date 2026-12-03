export type HoroscopePeriod = "daily" | "weekly" | "monthly" | "yearly";

export interface HoroscopeDateRange {
  period: HoroscopePeriod;
  start: string;
  end: string;
  currentStart: string;
  currentEnd: string;
}

function dateParts(date: Date): Record<string, string> {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(date)
    .reduce<Record<string, string>>((parts, item) => {
      parts[item.type] = item.value;
      return parts;
    }, {});
}

export function getDhakaDateKey(date = new Date()): string {
  const parts = dateParts(date);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function parseDateKey(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

export function addDateDays(value: string, amount: number): string {
  const date = parseDateKey(value);
  if (!date || !Number.isInteger(amount)) {
    throw new RangeError(
      "A valid YYYY-MM-DD date and whole day offset are required.",
    );
  }
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function mondayStart(value: string): string {
  const date = parseDateKey(value);
  if (!date) throw new RangeError("A valid date is required.");
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

function monthEnd(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);
}

export function resolveHoroscopeDateRange(
  period: HoroscopePeriod,
  selector: string | undefined,
  now = new Date(),
): HoroscopeDateRange {
  const today = getDhakaDateKey(now);
  const currentWeek = mondayStart(today);
  const currentMonth = `${today.slice(0, 7)}-01`;
  const currentYear = `${today.slice(0, 4)}-01-01`;
  const currentEnd =
    period === "daily"
      ? today
      : period === "weekly"
        ? addDateDays(currentWeek, 6)
        : period === "monthly"
          ? monthEnd(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1)
          : `${today.slice(0, 4)}-12-31`;

  if (period === "daily") {
    const selected =
      selector === "yesterday"
        ? addDateDays(today, -1)
        : selector === "tomorrow"
          ? addDateDays(today, 1)
          : selector === undefined || selector === "today"
            ? today
            : selector;
    const parsed = parseDateKey(selected);
    if (!parsed)
      throw new RangeError("Daily date must be a valid YYYY-MM-DD date.");
    const dayDelta = Math.round(
      (parsed.getTime() - new Date(`${today}T00:00:00.000Z`).getTime()) /
        86_400_000,
    );
    if (dayDelta < -30 || dayDelta > 7) {
      throw new RangeError(
        "Daily dates are available from 30 days ago through 7 days ahead.",
      );
    }
    return {
      period,
      start: selected,
      end: selected,
      currentStart: today,
      currentEnd: today,
    };
  }

  if (period === "weekly") {
    const start =
      selector === undefined || selector === "current" ? currentWeek : selector;
    if (!parseDateKey(start) || mondayStart(start) !== start) {
      throw new RangeError(
        "Weekly date must be a Monday in YYYY-MM-DD format.",
      );
    }
    return {
      period,
      start,
      end: addDateDays(start, 6),
      currentStart: currentWeek,
      currentEnd,
    };
  }

  if (period === "monthly") {
    const match = selector?.match(/^(\d{4})-(\d{2})$/);
    const [year, month] = match
      ? [Number(match[1]), Number(match[2])]
      : selector === undefined || selector === "current"
        ? [Number(today.slice(0, 4)), Number(today.slice(5, 7))]
        : [0, 0];
    if (year < 1 || month < 1 || month > 12) {
      throw new RangeError("Monthly selector must use YYYY-MM format.");
    }
    const start = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01`;
    return {
      period,
      start,
      end: monthEnd(year, month - 1),
      currentStart: currentMonth,
      currentEnd,
    };
  }

  const selectedYear =
    selector === undefined || selector === "current"
      ? Number(today.slice(0, 4))
      : /^\d{4}$/.test(selector)
        ? Number(selector)
        : 0;
  if (selectedYear < 1)
    throw new RangeError("Yearly selector must use YYYY format.");
  const year = String(selectedYear).padStart(4, "0");
  return {
    period,
    start: `${year}-01-01`,
    end: `${year}-12-31`,
    currentStart: currentYear,
    currentEnd,
  };
}

export function buildHoroscopeNavigation(
  period: HoroscopePeriod,
  slug: string,
  range: HoroscopeDateRange,
) {
  const dailyBase = `/daily/${slug}`;
  const weekBase = `/weekly/${slug}`;
  const monthBase = `/monthly/${slug}`;
  const yearBase = `/yearly/${slug}`;
  const previousStart =
    period === "daily"
      ? addDateDays(range.start, -1)
      : period === "weekly"
        ? addDateDays(range.start, -7)
        : period === "monthly"
          ? `${monthEnd(Number(range.start.slice(0, 4)), Number(range.start.slice(5, 7)) - 2).slice(0, 7)}-01`
          : `${Number(range.start.slice(0, 4)) - 1}-01-01`;
  const nextStart =
    period === "daily"
      ? addDateDays(range.start, 1)
      : period === "weekly"
        ? addDateDays(range.start, 7)
        : period === "monthly"
          ? (() => {
              const month = Number(range.start.slice(5, 7));
              const year =
                Number(range.start.slice(0, 4)) + (month === 12 ? 1 : 0);
              return `${year}-${String(month === 12 ? 1 : month + 1).padStart(2, "0")}-01`;
            })()
          : `${Number(range.start.slice(0, 4)) + 1}-01-01`;
  const pageUrl = (start: string) => {
    if (period === "daily") {
      if (start === range.currentStart) return dailyBase;
      if (start === addDateDays(range.currentStart, -1))
        return `${dailyBase}/yesterday`;
      if (start === addDateDays(range.currentStart, 1))
        return `${dailyBase}/tomorrow`;
      return `${dailyBase}/${start}`;
    }
    const current = start === range.currentStart;
    if (period === "weekly") return current ? weekBase : `${weekBase}/${start}`;
    if (period === "monthly")
      return current ? monthBase : `${monthBase}/${start.slice(0, 7)}`;
    return current ? yearBase : `${yearBase}/${start.slice(0, 4)}`;
  };

  return {
    prev: { url: pageUrl(previousStart), start: previousStart },
    next: { url: pageUrl(nextStart), start: nextStart },
    periods: {
      daily: dailyBase,
      yesterday: `${dailyBase}/yesterday`,
      tomorrow: `${dailyBase}/tomorrow`,
      weekly: weekBase,
      monthly: monthBase,
      yearly: yearBase,
    },
    otherSign: (otherSlug: string) =>
      pageUrlForOtherSign(period, otherSlug, range),
  };
}

function pageUrlForOtherSign(
  period: HoroscopePeriod,
  slug: string,
  range: HoroscopeDateRange,
): string {
  if (period === "daily") {
    if (range.start === range.currentStart) return `/daily/${slug}`;
    if (range.start === addDateDays(range.currentStart, -1))
      return `/daily/${slug}/yesterday`;
    if (range.start === addDateDays(range.currentStart, 1))
      return `/daily/${slug}/tomorrow`;
    return `/daily/${slug}/${range.start}`;
  }
  if (period === "weekly")
    return range.start === range.currentStart
      ? `/weekly/${slug}`
      : `/weekly/${slug}/${range.start}`;
  if (period === "monthly")
    return range.start === range.currentStart
      ? `/monthly/${slug}`
      : `/monthly/${slug}/${range.start.slice(0, 7)}`;
  return range.start === range.currentStart
    ? `/yearly/${slug}`
    : `/yearly/${slug}/${range.start.slice(0, 4)}`;
}
