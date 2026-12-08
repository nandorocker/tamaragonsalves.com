import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const componentPath = new URL("../src/components/ContactForm.astro", import.meta.url);

describe("contact form spam protection", () => {
  test("submits the honeypot field to the API", async () => {
    const source = readFileSync(componentPath, "utf8");

    expect(source).toContain('name="company"');
    expect(source).toContain("payload[key] =");
    expect(source).not.toContain("key !== 'company'");
  });

  test("renders a Cloudflare Turnstile widget and sends its token", async () => {
    const source = readFileSync(componentPath, "utf8");

    expect(source).toContain("PUBLIC_TURNSTILE_SITE_KEY");
    expect(source).toContain("challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
    expect(source).toContain("turnstileContainer.clientWidth < 304 ? 'compact' : 'normal'");
    expect(source).toContain("turnstile.getResponse(turnstileWidgetId)");
    expect(source).toContain("payload.turnstileToken = token");
    expect(source).toContain("if (messageRevealed) showTurnstile();");
    expect(source).toContain("hideTurnstile()");
    expect(source).toContain('id="contact-turnstile" class="mt-4 flex min-h-[78px] justify-center"');
    expect(source.match(/turnstile\.reset\(turnstileWidgetId\)/g)?.length).toBeGreaterThanOrEqual(2);
  });
});