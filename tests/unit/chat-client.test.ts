import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/src/lib/api/client";
import { streamChatReply } from "@/src/lib/api/chat-client";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Jyotishi chat stream client", () => {
  it("decodes streamed text safely across UTF-8 chunk boundaries", async () => {
    const bytes = new TextEncoder().encode("রাশিকথা উত্তর");
    const split = bytes.indexOf(224) + 1;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, split));
        controller.enqueue(bytes.slice(split));
        controller.close();
      },
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(stream, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const chunks: string[] = [];

    await streamChatReply("bn", [{ role: "user", content: "বলুন" }], (text) =>
      chunks.push(text),
    );

    expect(chunks.at(-1)).toBe("রাশিকথা উত্তর");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/jyotishi/chat?lang=bn",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("surfaces API errors from an unsuccessful chat response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: "RATE_LIMITED", message: "Daily limit reached." },
          }),
          { status: 429, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    await expect(
      streamChatReply("en", [{ role: "user", content: "Hello" }], () => {}),
    ).rejects.toMatchObject({
      message: "Daily limit reached.",
      code: "RATE_LIMITED",
      status: 429,
    } satisfies Partial<ApiClientError>);
  });
});
