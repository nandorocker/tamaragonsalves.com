import { afterAll, describe, expect, test, mock, beforeEach } from "bun:test";

const sendMock = mock(() => Promise.resolve({ data: { id: "msg_1" }, error: null }));
const fetchMock = mock(() => Promise.resolve(new Response(JSON.stringify({
  success: true,
  action: "contact_form",
  hostname: "tamaragonsalves.com",
}), {
  status: 200,
  headers: { "Content-Type": "application/json" },
})));

mock.module("resend", () => ({
  Resend: class MockResend {
    emails = { send: sendMock };
  },
}));

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

beforeEach(() => {
  sendMock.mockClear();
  fetchMock.mockClear();
  fetchMock.mockImplementation(() => Promise.resolve(new Response(JSON.stringify({
    success: true,
    action: "contact_form",
    hostname: "tamaragonsalves.com",
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  })));
  globalThis.fetch = fetchMock as typeof fetch;
  process.env = { ...originalEnv };
  process.env.RESEND_API_KEY = "re_test_key";
  process.env.TURNSTILE_SECRET_KEY = "turnstile_test_secret";
});

afterAll(() => {
  globalThis.fetch = originalFetch;
  process.env = originalEnv;
});

function buildRequest(body: Record<string, unknown>): Request {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validPayload = {
  name: "Jane Doe",
  email: "jane@example.com",
  inquiryType: "Speaking",
  message: "I would like to invite Tamara to speak at our event.",
  turnstileToken: "turnstile_test_token",
};

async function callPost(body: Record<string, unknown>) {
  const { POST } = await import("../src/pages/api/contact");
  const url = new URL("http://localhost/api/contact");
  return POST({ request: buildRequest(body), url } as any);
}

describe("contact API validation", () => {
  test("rejects missing name", async () => {
    const res = await callPost({ ...validPayload, name: "" });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("required");
  });

  test("rejects missing email", async () => {
    const res = await callPost({ ...validPayload, email: "" });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("required");
  });

  test("rejects invalid email", async () => {
    const res = await callPost({ ...validPayload, email: "not-an-email" });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("valid email");
  });

  test("rejects missing inquiry type", async () => {
    const res = await callPost({ ...validPayload, inquiryType: "" });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("required");
  });

  test("rejects invalid inquiry type", async () => {
    const res = await callPost({ ...validPayload, inquiryType: "Pizza delivery" });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("valid inquiry type");
  });

  test("rejects missing message", async () => {
    const res = await callPost({ ...validPayload, message: "" });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("required");
  });

  test("silently accepts honeypot submissions without external calls", async () => {
    const res = await callPost({ ...validPayload, company: "spam-bot" });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("rejects overlong name", async () => {
    const res = await callPost({ ...validPayload, name: "A".repeat(201) });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("length");
  });

  test("rejects overlong message", async () => {
    const res = await callPost({ ...validPayload, message: "A".repeat(5001) });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("length");
  });
});

describe("contact API Cloudflare Turnstile validation", () => {
  test("rejects a missing token", async () => {
    const res = await callPost({ ...validPayload, turnstileToken: "" });
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("not a robot");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("rejects an oversized token without forwarding it", async () => {
    const res = await callPost({ ...validPayload, turnstileToken: "x".repeat(2049) });

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("rejects a token carrying an unexpected action", async () => {
    fetchMock.mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify({
      success: true,
      action: "signup",
      hostname: "tamaragonsalves.com",
    }))));

    const res = await callPost(validPayload);

    expect(res.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("rejects a token minted on an unapproved hostname", async () => {
    process.env.TURNSTILE_HOSTNAMES = "tamaragonsalves.com,www.tamaragonsalves.com";
    fetchMock.mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify({
      success: true,
      action: "contact_form",
      hostname: "evil.example.com",
    }))));

    const res = await callPost(validPayload);

    expect(res.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("accepts a token minted on an approved hostname", async () => {
    process.env.TURNSTILE_HOSTNAMES = "tamaragonsalves.com,www.tamaragonsalves.com";

    const res = await callPost(validPayload);

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  test("rejects a token Cloudflare cannot verify using neutral language", async () => {
    fetchMock.mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify({ success: false }))));

    const res = await callPost(validPayload);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toContain("not a robot");
    expect(data.error.toLowerCase()).not.toContain("spam");
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("rejects a non-OK Cloudflare response", async () => {
    fetchMock.mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify({ success: true }), {
      status: 503,
    })));

    const res = await callPost(validPayload);

    expect(res.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("fails closed when Cloudflare cannot be reached", async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("Cloudflare unavailable")));

    const res = await callPost(validPayload);

    expect(res.status).toBe(500);
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("fails closed when the Turnstile secret is missing", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;

    const res = await callPost(validPayload);

    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });
});

describe("contact API success", () => {
  test("sends email to info@tamaragonsalves.com", async () => {
    const res = await callPost(validPayload);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sendMock).toHaveBeenCalledTimes(1);

    const verificationRequest = fetchMock.mock.calls[0];
    const verificationBody = verificationRequest[1]?.body as URLSearchParams;
    expect(verificationRequest[0]).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(verificationBody.get("secret")).toBe("turnstile_test_secret");
    expect(verificationBody.get("response")).toBe("turnstile_test_token");

    const call = sendMock.mock.calls[0][0];
    expect(call.to).toBe("info@tamaragonsalves.com");
    expect(call.from).toContain("info@tamaragonsalves.com");
    expect(call.replyTo).toBe("jane@example.com");
    expect(call.subject).toContain("Speaking");
    expect(call.html).toContain("Jane Doe");
    expect(call.html).toContain("jane@example.com");
    expect(call.html).toContain("I would like to invite Tamara");
  });

  test("includes inquiry type in subject and body", async () => {
    await callPost(validPayload);

    const call = sendMock.mock.calls[0][0];
    expect(call.subject).toContain("Speaking");
    expect(call.html).toContain("Speaking");
    expect(call.html).toContain("Jane Doe");
    expect(call.html).toContain("jane@example.com");
    expect(call.html).toContain("I would like to invite Tamara");
  });

  test("normalizes email to lowercase", async () => {
    await callPost({ ...validPayload, email: "Jane@Example.COM" });

    const call = sendMock.mock.calls[0][0];
    expect(call.replyTo).toBe("jane@example.com");
  });

  test("sets reply-to to visitor email", async () => {
    await callPost(validPayload);

    const call = sendMock.mock.calls[0][0];
    expect(call.replyTo).toBe("jane@example.com");
  });
});

describe("contact API error handling", () => {
  test("returns 500 when RESEND_API_KEY is missing", async () => {
    delete process.env.RESEND_API_KEY;

    const res = await callPost(validPayload);
    const data = await res.json();

    expect(res.status).toBe(500);
    expect(data.error).toContain("not configured");
  });
});
