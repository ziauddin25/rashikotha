import { z } from "zod";

const ratingSchema = z.number().int().min(1).max(5);
const compassDirectionSchema = z.enum([
  "North",
  "South",
  "East",
  "West",
  "Northeast",
  "Northwest",
  "Southeast",
  "Southwest",
]);
export const weeklySchema = z
  .object({
    days: z
      .array(
        z
          .object({
            date: z.iso.date(),
            line: z.string().min(10).max(180),
            mood: ratingSchema,
          })
          .strict(),
      )
      .length(7),
  })
  .strict();
export const monthlySchema = z
  .object({
    weeks: z
      .array(
        z
          .object({
            title: z.string().min(2).max(40),
            text: z.string().min(20).max(240),
          })
          .strict(),
      )
      .length(4),
    bestDates: z.array(z.iso.date()).min(1).max(5),
    carefulDates: z.array(z.iso.date()).min(1).max(5),
  })
  .strict();
export const yearlySchema = z
  .object({
    quarters: z
      .array(
        z
          .object({
            title: z.string().min(2).max(40),
            text: z.string().min(20).max(280),
          })
          .strict(),
      )
      .length(4),
    keyMonths: z
      .array(
        z
          .object({
            month: z.number().int().min(1).max(12),
            note: z.string().min(10).max(140),
          })
          .strict(),
      )
      .min(1)
      .max(6),
    monthRatings: z.array(ratingSchema).length(12),
  })
  .strict();

export const horoscopeSchema = z
  .object({
    summary: z.string().min(30).max(900),
    love: z.string().min(15).max(500),
    career: z.string().min(15).max(500),
    money: z.string().min(15).max(500),
    health: z.string().min(15).max(500),
    family: z.string().min(15).max(500),
    luckyNumber: z.number().int().min(1).max(99),
    luckyColor: z.string().min(2).max(40),
    luckyColorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    luckyDirection: compassDirectionSchema,
    advice: z.array(z.string().min(10).max(220)).length(3),
    caution: z.string().min(10).max(300),
    weekly: weeklySchema.optional(),
    monthly: monthlySchema.optional(),
    yearly: yearlySchema.optional(),
    ratings: z
      .object({
        love: ratingSchema,
        career: ratingSchema,
        money: ratingSchema,
        health: ratingSchema,
        family: ratingSchema,
      })
      .strict(),
  })
  .strict();

export type HoroscopeContent = z.infer<typeof horoscopeSchema>;

export const storedPeriodContentSchema = z
  .object({
    weekly: weeklySchema.optional(),
    monthly: monthlySchema.optional(),
    yearly: yearlySchema.optional(),
  })
  .passthrough();

export const horoscopeJsonSchema = {
  type: "object" as const,
  properties: {
    summary: { type: "string" },
    love: { type: "string" },
    career: { type: "string" },
    money: { type: "string" },
    health: { type: "string" },
    family: { type: "string" },
    luckyNumber: { type: "integer", minimum: 1, maximum: 99 },
    luckyColor: { type: "string" },
    luckyColorHex: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
    luckyDirection: {
      type: "string",
      enum: [
        "North",
        "South",
        "East",
        "West",
        "Northeast",
        "Northwest",
        "Southeast",
        "Southwest",
      ],
    },
    advice: {
      type: "array",
      items: { type: "string", minLength: 10, maxLength: 220 },
      minItems: 3,
      maxItems: 3,
    },
    caution: { type: "string", minLength: 10, maxLength: 300 },
    weekly: {
      type: "object",
      properties: {
        days: {
          type: "array",
          items: {
            type: "object",
            properties: {
              date: { type: "string", format: "date" },
              line: { type: "string", minLength: 10, maxLength: 180 },
              mood: { type: "integer", minimum: 1, maximum: 5 },
            },
            required: ["date", "line", "mood"],
            additionalProperties: false,
          },
          minItems: 7,
          maxItems: 7,
        },
      },
      required: ["days"],
      additionalProperties: false,
    },
    monthly: {
      type: "object",
      properties: {
        weeks: {
          type: "array",
          items: {
            type: "object",
            properties: { title: { type: "string" }, text: { type: "string" } },
            required: ["title", "text"],
            additionalProperties: false,
          },
          minItems: 4,
          maxItems: 4,
        },
        bestDates: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          maxItems: 5,
        },
        carefulDates: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          maxItems: 5,
        },
      },
      required: ["weeks", "bestDates", "carefulDates"],
      additionalProperties: false,
    },
    yearly: {
      type: "object",
      properties: {
        quarters: {
          type: "array",
          items: {
            type: "object",
            properties: { title: { type: "string" }, text: { type: "string" } },
            required: ["title", "text"],
            additionalProperties: false,
          },
          minItems: 4,
          maxItems: 4,
        },
        keyMonths: {
          type: "array",
          items: {
            type: "object",
            properties: {
              month: { type: "integer", minimum: 1, maximum: 12 },
              note: { type: "string" },
            },
            required: ["month", "note"],
            additionalProperties: false,
          },
          minItems: 1,
          maxItems: 6,
        },
        monthRatings: {
          type: "array",
          items: { type: "integer", minimum: 1, maximum: 5 },
          minItems: 12,
          maxItems: 12,
        },
      },
      required: ["quarters", "keyMonths", "monthRatings"],
      additionalProperties: false,
    },
    ratings: {
      type: "object",
      properties: {
        love: { type: "integer", minimum: 1, maximum: 5 },
        career: { type: "integer", minimum: 1, maximum: 5 },
        money: { type: "integer", minimum: 1, maximum: 5 },
        health: { type: "integer", minimum: 1, maximum: 5 },
        family: { type: "integer", minimum: 1, maximum: 5 },
      },
      required: ["love", "career", "money", "health", "family"],
      additionalProperties: false,
    },
  },
  required: [
    "summary",
    "love",
    "career",
    "money",
    "health",
    "family",
    "luckyNumber",
    "luckyColor",
    "luckyColorHex",
    "luckyDirection",
    "advice",
    "caution",
    "ratings",
  ],
  additionalProperties: false,
};
