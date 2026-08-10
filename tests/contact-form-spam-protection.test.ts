import { describe, expect, test } from "bun:test";

const componentPath = new URL("../src/components/ContactForm.astro", import.meta.url);

describe("contact form spam protection", () => {
  test("submits the honeypot field to the API", async () => {
    const source = await Bun.file(componentPath).text();

    expect(source).toContain('name="company"');
    expect(source).toContain("payload[key] =");
    expect(source).not.toContain("key !== 'company'");
  });
});
