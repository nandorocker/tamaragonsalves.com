import { describe, expect, test } from "bun:test";

const componentPath = new URL("../src/components/ContactForm.astro", import.meta.url);

describe("contact form spam protection", () => {
  test("submits the honeypot and requests a fresh reCAPTCHA token", async () => {
    const source = await Bun.file(componentPath).text();

    expect(source).toContain('name="company"');
    expect(source).toContain("payload[key] =");
    expect(source).not.toContain("key !== 'company'");
    expect(source).toContain("payload.recaptchaToken = await getRecaptchaToken(siteKey)");
    expect(source).toContain("execute(siteKey, { action: 'contact' })");
  });
});
