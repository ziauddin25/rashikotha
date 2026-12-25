import { HoroscopePeriod } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { calculateSkyFacts } from "@/src/lib/astro";
import { getPeriodStartDate } from "@/src/lib/ai/generate";
import {
  generateHoroscope,
  translateHoroscope,
  type GenerationLogger,
} from "@/src/lib/ai/writer";
import type {
  StructuredAiClient,
  StructuredMessageRequest,
} from "@/src/lib/ai/client";
import { StructuredAiError } from "@/src/lib/ai/client";
import type { HoroscopeContent } from "@/src/lib/ai/schemas";
import { reviewHoroscope } from "@/src/lib/ai/reviewer";

const validContent: HoroscopeContent = {
  summary:
    "আজকের আকাশ আপনাকে ধীরস্থিরভাবে নিজের অগ্রাধিকার সাজাতে সাহায্য করবে। মনোযোগী কথোপকথন থেকে একটি নতুন ভাবনা পেতে পারেন।",
  love: "প্রিয়জনের কথা মন দিয়ে শুনলে বোঝাপড়া আরও সহজ হবে।",
  career: "একটি কাজ শেষ করে পরের কাজে এগোলে অগ্রগতি স্পষ্ট থাকবে।",
  money: "ছোটখাটো খরচ লিখে রাখলে বাজেটের ভারসাম্য বজায় থাকবে।",
  health: "কাজের ফাঁকে একটু বিশ্রাম নিলে মনোযোগ ধরে রাখা সহজ হবে।",
  family: "পরিবারের সঙ্গে সময় ভাগ করে নিলে কাছের সম্পর্কগুলো উষ্ণ থাকবে।",
  luckyNumber: 8,
  luckyColorHex: "#0000ff",
  luckyDirection: "North",
  advice: [
    "Break a larger task into one clear next action.",
    "Make space for a thoughtful conversation today.",
    "Pause briefly before taking on another commitment.",
  ],
  caution: "Avoid rushing through a decision when you feel distracted.",
  luckyColor: "নীল",
  ratings: { love: 4, career: 4, money: 3, health: 4, family: 5 },
};

const facts = calculateSkyFacts(new Date("2024-04-14T06:00:00.000Z"));

function createLogger(entries: Parameters<GenerationLogger>[0][]) {
  const logger: GenerationLogger = async (entry) => {
    entries.push(entry);
  };
  return logger;
}

function createClient(
  create: (
    request: StructuredMessageRequest,
    call: number,
  ) => unknown | Promise<unknown>,
) {
  let calls = 0;
  const client: StructuredAiClient = {
    async createStructuredMessage(request) {
      calls++;
      return {
        value: await create(request, calls),
        inputTokens: 120,
        outputTokens: 240,
      };
    },
  };
  return { client, getCalls: () => calls };
}

describe("AI horoscope generation", () => {
  it("uses supplied sky facts and logs a schema-checked response", async () => {
    const prompts: string[] = [];
    const entries: Parameters<GenerationLogger>[0][] = [];
    const { client } = createClient((request) => {
      prompts.push(request.prompt);
      return validContent;
    });

    const result = await generateHoroscope(
      {
        sign: "Aries",
        period: HoroscopePeriod.daily,
        date: "2024-04-14",
        locale: "bn",
        facts,
      },
      { client, logger: createLogger(entries), model: "mock-writer" },
    );

    expect(result).toEqual(validContent);
    expect(prompts[0]).toContain(JSON.stringify(facts));
    expect(prompts[0]).toContain("Do not invent, infer, or alter");
    expect(entries).toEqual([
      expect.objectContaining({
        kind: "writer",
        locale: "bn",
        status: "passed",
        tokens: 360,
        retries: 0,
      }),
    ]);
  });

  it("retries safety review failures and then accepts a revised response", async () => {
    const entries: Parameters<GenerationLogger>[0][] = [];
    const unsafe = {
      ...validContent,
      summary:
        "You are guaranteed money today. Stay positive and plan with care.",
    };
    const { client, getCalls } = createClient((_, call) =>
      call === 1 ? unsafe : validContent,
    );

    await expect(
      generateHoroscope(
        {
          sign: "Taurus",
          period: HoroscopePeriod.daily,
          date: "2024-04-14",
          locale: "bn",
          facts,
        },
        { client, logger: createLogger(entries), model: "mock-writer" },
      ),
    ).resolves.toEqual(validContent);
    expect(getCalls()).toBe(2);
    expect(entries.map((entry) => entry.status)).toEqual([
      "rejected",
      "passed",
    ]);
  });

  it("retries malformed structured output and reports exhaustion", async () => {
    const entries: Parameters<GenerationLogger>[0][] = [];
    const { client, getCalls } = createClient(() => ({
      summary: "incomplete",
    }));

    await expect(
      generateHoroscope(
        {
          sign: "Gemini",
          period: HoroscopePeriod.daily,
          date: "2024-04-14",
          locale: "en",
          facts,
        },
        { client, logger: createLogger(entries), model: "mock-writer" },
      ),
    ).rejects.toThrow("failed after 3 attempts");
    expect(getCalls()).toBe(3);
    expect(entries).toHaveLength(3);
    expect(entries.every((entry) => entry.status === "rejected")).toBe(true);
  });

  it("retries Gemini rate limits after a delay", async () => {
    vi.useFakeTimers();
    try {
      const entries: Parameters<GenerationLogger>[0][] = [];
      const { client, getCalls } = createClient((_, call) => {
        if (call === 1) {
          throw new StructuredAiError("Gemini rate limit exceeded (HTTP 429)", {
            retryable: true,
            status: 429,
          });
        }
        return validContent;
      });

      const generation = generateHoroscope(
        {
          sign: "Cancer",
          period: HoroscopePeriod.daily,
          date: "2024-04-14",
          locale: "bn",
          facts,
        },
        { client, logger: createLogger(entries), model: "mock-writer" },
      );

      await vi.advanceTimersByTimeAsync(1000);
      await expect(generation).resolves.toEqual(validContent);
      expect(getCalls()).toBe(2);
      expect(entries.map((entry) => entry.status)).toEqual([
        "failed",
        "passed",
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not retry non-retryable Gemini API errors", async () => {
    const entries: Parameters<GenerationLogger>[0][] = [];
    const { client, getCalls } = createClient(() => {
      throw new StructuredAiError(
        "Gemini authentication or permission failed (HTTP 403)",
        { retryable: false, status: 403 },
      );
    });

    await expect(
      generateHoroscope(
        {
          sign: "Leo",
          period: HoroscopePeriod.daily,
          date: "2024-04-14",
          locale: "bn",
          facts,
        },
        { client, logger: createLogger(entries), model: "mock-writer" },
      ),
    ).rejects.toThrow("failed after 1 attempt");
    expect(getCalls()).toBe(1);
    expect(entries).toHaveLength(1);
    expect(entries[0].status).toBe("failed");
  });

  it("keeps translation ratings and lucky details identical to the Bangla source", async () => {
    const entries: Parameters<GenerationLogger>[0][] = [];
    const changed = { ...validContent, luckyNumber: 9 };
    const { client, getCalls } = createClient((_, call) =>
      call === 1 ? changed : validContent,
    );

    await expect(
      translateHoroscope(validContent, "en", {
        client,
        logger: createLogger(entries),
        model: "mock-writer",
      }),
    ).resolves.toEqual(validContent);
    expect(getCalls()).toBe(2);
    expect(entries.map((entry) => entry.status)).toEqual([
      "rejected",
      "passed",
    ]);
  });

  it("accepts a localized lucky color name when the hex value is preserved", async () => {
    const entries: Parameters<GenerationLogger>[0][] = [];
    const localized = { ...validContent, luckyColor: "Blue" };
    const { client, getCalls } = createClient(() => localized);

    await expect(
      translateHoroscope(validContent, "en", {
        client,
        logger: createLogger(entries),
        model: "mock-writer",
      }),
    ).resolves.toEqual(localized);
    expect(getCalls()).toBe(1);
    expect(entries.map((entry) => entry.status)).toEqual(["passed"]);
  });

  it("drops period fields that do not match the requested period", async () => {
    const entries: Parameters<GenerationLogger>[0][] = [];
    const weeklyDays = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(Date.UTC(2024, 3, 15 + index));
      return {
        date: day.toISOString().slice(0, 10),
        line: "Stay open to small moments of calm and connection today.",
        mood: 4,
      };
    });
    const withStrayFields: HoroscopeContent = {
      ...validContent,
      weekly: { days: weeklyDays },
      monthly: {
        weeks: Array.from({ length: 4 }, () => ({
          title: "Week",
          text: "A steady week invites small, consistent steps forward.",
        })),
        bestDates: ["2024-04-10"],
        carefulDates: ["2024-04-20"],
      },
    };
    const { client, getCalls } = createClient(() => withStrayFields);

    const result = await generateHoroscope(
      {
        sign: "Virgo",
        period: HoroscopePeriod.weekly,
        date: "2024-04-15",
        locale: "bn",
        facts,
      },
      { client, logger: createLogger(entries), model: "mock-writer" },
    );

    expect(getCalls()).toBe(1);
    expect(result.weekly?.days).toHaveLength(7);
    expect(result.monthly).toBeUndefined();
    expect(result.yearly).toBeUndefined();
    expect(entries.map((entry) => entry.status)).toEqual(["passed"]);
  });

  it("detects repeated openings across sign readings", () => {
    const repeated = {
      ...validContent,
      summary:
        "আজকের আকাশ আপনাকে ধীরস্থিরভাবে নিজের অগ্রাধিকার সাজাতে সাহায্য করবে। নতুন ভাবনার জন্য সময় রাখুন।",
    };
    expect(
      reviewHoroscope(repeated, [validContent]).issues.some((issue) =>
        issue.startsWith("summary repeats an opening used by another horoscope"),
      ),
    ).toBe(true);
  });
});

describe("period start dates in Dhaka", () => {
  it("uses Dhaka dates and Monday as the weekly start", () => {
    const instant = new Date("2024-04-14T18:30:00.000Z");
    expect(getPeriodStartDate(HoroscopePeriod.daily, instant)).toBe(
      "2024-04-15",
    );
    expect(getPeriodStartDate(HoroscopePeriod.weekly, instant)).toBe(
      "2024-04-15",
    );
    expect(getPeriodStartDate(HoroscopePeriod.monthly, instant)).toBe(
      "2024-04-01",
    );
    expect(getPeriodStartDate(HoroscopePeriod.yearly, instant)).toBe(
      "2024-01-01",
    );
  });

  it("uses Pohela Boishakh as a distinct yearly reading start", () => {
    expect(
      getPeriodStartDate(
        HoroscopePeriod.yearly,
        new Date("2024-04-13T18:30:00.000Z"),
      ),
    ).toBe("2024-04-14");
  });
});
