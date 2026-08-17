import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import { signDownloadToken, tokenStorageHash } from "../src/lib/download-gate";

const originalSecret = process.env.DOWNLOAD_COOKIE_SECRET;
const secret = "test-secret-with-enough-entropy";

const calls = {
  markedSubscriberIds: [] as string[],
};

const storedToken = {
  id: "token-1",
  subscriber_id: "subscriber-1",
  article_id: "8",
  redirect_path: "/en/publications?download=8",
  expires_at: new Date(Date.now() + 60_000).toISOString(),
  used_at: null as string | null,
};

mock.module("../src/lib/download-db", () => ({
  ensureDownloadSchema: async () => {},
  findSubscriberById: async (id: string) => id === "subscriber-1"
    ? {
        id,
        email: "reader@example.com",
        preferred_lang: "en",
        accepts_updates: false,
        verified_at: null,
      }
    : null,
  consumeUsableDownloadToken: async (hash: string) => {
    if (hash !== tokenStorageHash(currentToken)) return null;
    if (storedToken.used_at) return null;
    storedToken.used_at = new Date().toISOString();
    return storedToken;
  },
  findDownloadTokenByHash: async (hash: string) => hash === tokenStorageHash(currentToken) ? storedToken : null,
  markSubscriberVerified: async (id: string) => {
    calls.markedSubscriberIds.push(id);
  },
}));

let currentToken = "";
const { GET } = await import("../src/pages/api/verify-download");

beforeAll(() => {
  process.env.DOWNLOAD_COOKIE_SECRET = secret;
});

afterAll(() => {
  if (originalSecret === undefined) delete process.env.DOWNLOAD_COOKIE_SECRET;
  else process.env.DOWNLOAD_COOKIE_SECRET = originalSecret;
  mock.restore();
});

async function makeRequest() {
  currentToken = await signDownloadToken(
    {
      subscriberId: "subscriber-1",
      articleId: "8",
      lang: "en",
      exp: Math.floor(Date.now() / 1000) + 60,
    },
    secret,
  );
  return new Request(`https://example.com/api/verify-download?token=${encodeURIComponent(currentToken)}`);
}

describe("GET /api/verify-download", () => {
  test("replaying a consumed confirmation link remains successful", async () => {
    storedToken.used_at = null;
    calls.markedSubscriberIds.length = 0;

    const first = await GET({ request: await makeRequest() } as any);
    const second = await GET({ request: new Request(`https://example.com/api/verify-download?token=${encodeURIComponent(currentToken)}`) } as any);

    expect(first.status).toBe(302);
    expect(first.headers.get("Location")).toBe("/en/publications?download=8&confirmed=1");
    expect(first.headers.get("Set-Cookie")).toContain("tg_download_gate=");
    expect(second.status).toBe(302);
    expect(second.headers.get("Location")).toBe("/en/publications?download=8");
    expect(second.headers.get("Set-Cookie")).toContain("tg_download_gate=");
    expect(calls.markedSubscriberIds).toEqual(["subscriber-1", "subscriber-1"]);
  });
});
