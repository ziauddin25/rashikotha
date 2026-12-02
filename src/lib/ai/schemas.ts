import { z } from "zod";

const ratingSchema = z.number().int().min(1).max(5);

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
    "ratings",
  ],
  additionalProperties: false,
};
