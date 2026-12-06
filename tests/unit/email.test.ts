import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  escapeHtml,
  localizedAccountUrl,
  siteUrl,
} from "@/src/lib/email";

describe("transactional email helpers", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://rashikotha.com/");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("normalizes the configured site URL", () => {
    expect(siteUrl()).toBe("https://rashikotha.com");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "not a url");
    expect(siteUrl()).toBe("http://localhost:3000");
  });

  it("builds localized account links with encoded tokens", () => {
    expect(localizedAccountUrl("bn", "/account/verify-email", "a b")).toBe(
      "https://rashikotha.com/account/verify-email?token=a%20b",
    );
    expect(localizedAccountUrl("en", "/account/reset-password", "token")).toBe(
      "https://rashikotha.com/en/account/reset-password?token=token",
    );
    expect(localizedAccountUrl("hi", "/account/verify-email", "token")).toBe(
      "https://rashikotha.com/hi/account/verify-email?token=token",
    );
  });

  it("escapes untrusted HTML", () => {
    expect(escapeHtml('<a href="x">&\'</a>')).toBe(
      "&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;",
    );
  });
});
