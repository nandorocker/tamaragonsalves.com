import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("video thumbnails use a consistent 4:3 display ratio", () => {
  const styles = readFileSync("src/styles/global.css", "utf8");

  expect(styles).toContain("aspect-ratio: 4 / 3;");
  expect(styles).not.toContain("aspect-ratio: unset;");
  expect(styles).not.toContain("h-auto object-fill");
});

test("video thumbnail sources are validated during the build", () => {
  const card = readFileSync("src/components/VideoPublicationCard.astro", "utf8");

  expect(card).toContain("img.width * 3 !== img.height * 4");
  expect(card).toContain("img.width < 800 || img.height < 600");
});
