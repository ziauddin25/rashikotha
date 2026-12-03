import { z } from "zod";
import { ApiError } from "./http";

export const birthChartInputSchema = z
  .object({
    dob: z.iso.date(),
    tob: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    tz: z
      .string()
      .min(1)
      .max(64)
      .refine((value) => {
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      }, "tz must be a valid IANA timezone."),
  })
  .strict();

export const savedBirthChartInputSchema = birthChartInputSchema
  .extend({ name: z.string().trim().min(1).max(80).optional() })
  .strict();

export function currentDhakaDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function assertBirthDateNotFuture(dateOfBirth: string): void {
  if (dateOfBirth > currentDhakaDate()) {
    throw new ApiError("dob cannot be in the future.", "VALIDATION_ERROR", 400);
  }
}
