const J2000_UNIX_MILLISECONDS = Date.UTC(2000, 0, 1, 12);
const JULIAN_CENTURY_MILLISECONDS = 36525 * 24 * 60 * 60 * 1000;

export function lahiriAyanamsa(date: Date): number {
  if (!Number.isFinite(date.getTime())) {
    throw new RangeError("date must be a valid Date");
  }

  const centuries =
    (date.getTime() - J2000_UNIX_MILLISECONDS) / JULIAN_CENTURY_MILLISECONDS;

  return (
    23 +
    51 / 60 +
    25.532 / 3600 +
    1.3969713 * centuries +
    0.0003086 * centuries ** 2
  );
}
