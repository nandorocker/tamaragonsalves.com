import { expect, test } from "vitest";
import { existsSync, readFileSync } from "node:fs";

const metaKeys = [
  "metaTitleHome",
  "metaTitleServices",
  "metaJobTitle",
  "metaDescriptionDefault",
  "metaDescriptionHome",
  "metaDescriptionAbout",
  "metaDescriptionPublications",
  "metaDescriptionSpeaking",
  "metaDescriptionServices",
  "metaDescriptionContact",
];

test("robots.txt allows crawling and points to the sitemap", () => {
  expect(existsSync("public/robots.txt")).toBe(true);
  const robots = readFileSync("public/robots.txt", "utf8");
  expect(robots).toContain("Sitemap: https://www.tamaragonsalves.com/sitemap.xml");
  expect(robots).toContain("Disallow: /api/");
});

test("sitemap lists every main page with hreflang alternates", () => {
  const sitemap = readFileSync("src/pages/sitemap.xml.js", "utf8");
  for (const path of ["'/about'", "'/services'", "'/publications'", "'/speaking'", "'/contact'"]) {
    expect(sitemap).toContain(path);
  }
  expect(sitemap).toContain("xmlns:xhtml");
  expect(sitemap).toContain("hreflang=\"x-default\"");
});

test("layout outputs description, canonical and hreflang tags", () => {
  const layout = readFileSync("src/layouts/BaseLayout.astro", "utf8");
  expect(layout).toContain('<meta name="description" content={metaDescription}>');
  expect(layout).toContain('<link rel="canonical" href={canonicalUrl}>');
  expect(layout).toContain('hreflang="pt"');
  expect(layout).toContain('<meta property="og:url" content={canonicalUrl}>');
  expect(layout).toContain("application/ld+json");
});

test("search metadata exists in both languages and fits search result length", () => {
  for (const lang of ["en", "pt"]) {
    const global = JSON.parse(readFileSync(`src/i18n/${lang}/global.json`, "utf8"));
    for (const key of metaKeys) {
      expect(typeof global[key], `${lang}.${key}`).toBe("string");
      if (key.startsWith("metaDescription")) {
        expect(global[key].length, `${lang}.${key}`).toBeLessThanOrEqual(160);
      }
    }
  }
});

test("home page has a single h1", () => {
  const home = readFileSync("src/pages/[lang]/index.astro", "utf8");
  expect(home.match(/<h1[\s>]/g)?.length).toBe(1);
});
