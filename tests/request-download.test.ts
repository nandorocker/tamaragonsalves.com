import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

vi.doMock("../src/lib/download-db", () => ({
  ensureDownloadSchema: async () => {
    throw new Error("database unavailable");
  },
}));

const { POST } = await import("../src/pages/api/request-download");

beforeAll(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  vi.stubEnv("DOWNLOAD_COOKIE_SECRET", "test-secret-with-enough-entropy");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function post(body: string) {
  const request = new Request("https://example.com/api/request-download", { method: "POST", body });
  return POST({ request } as any);
}

describe("POST /api/request-download failures", () => {
  test("answers with a localized error when the database fails", async () => {
    const response = await post(JSON.stringify({ email: "reader@example.com", articleId: "8", acceptPrivacy: true, lang: "pt" }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Algo deu errado. Tente novamente." });
  });

  test("answers in English when the body is not JSON", async () => {
    const response = await post("not json");

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Something went wrong. Please try again." });
  });
});
