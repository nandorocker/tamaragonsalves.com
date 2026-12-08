import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const articleCard = readFileSync(resolve(import.meta.dirname, "../src/components/ArticleCard.astro"), "utf8");
const downloadModal = readFileSync(resolve(import.meta.dirname, "../src/components/DownloadModal.astro"), "utf8");
const publicationsPage = readFileSync(resolve(import.meta.dirname, "../src/pages/[lang]/publications.astro"), "utf8");

describe("publication download feedback", () => {
  test("authenticated article downloads use the visible download dialog", () => {
    expect(articleCard).toContain("window.startPublicationDownload?.(articleId, downloadUrl, mode)");
    expect(downloadModal).toContain("window.startPublicationDownload = startPublicationDownload");
    expect(downloadModal).toContain("downloadStartErrorEl?.classList.remove('hidden')");
  });

  test("email confirmation and ordinary downloads use distinct dialog modes", () => {
    expect(publicationsPage).toContain("params.get('confirmed') === '1' ? 'confirmed' : 'download'");
    expect(articleCard).toContain("window.requestDownload = async function(articleId, mode = 'download')");
    expect(downloadModal).toContain("data-download-confirmed-copy");
    expect(downloadModal).toContain("data-download-file-copy");
    expect(downloadModal).toContain("data-download-confirmed-icon");
    expect(downloadModal).toContain("data-download-file-icon");
  });

  test("the regular download dialog identifies the publication and explains the fallback button", () => {
    expect(downloadModal).toContain("title: articleTranslations[a.id]?.title || a.file");
    expect(downloadModal).toContain("data-download-file-title");
    expect(downloadModal).toContain("downloadModalFileBody");
    expect(downloadModal).toContain("fileTitleEl.textContent = article.title");
  });

  test("the download state uses a structured file preview with actual PDF size", () => {
    expect(downloadModal).toContain("data-download-file-card");
    expect(downloadModal).toContain("data-download-file-meta");
    expect(downloadModal).toContain("formatFileSize(blob.size)");
    expect(downloadModal).toContain("button button-secondary button-lg");
    expect(downloadModal).toContain('<button type="button" class="download-file-card" data-download-file-card>');
    expect(downloadModal).toContain("fileCardBtn?.addEventListener('click'");
  });

  test("the shared dialog is vertically centered without clipping tall content", () => {
    expect(downloadModal).toContain(".download-modal[open]");
    expect(downloadModal).toContain("display: flex;");
    expect(downloadModal).toContain("margin: auto;");
  });

  test("the dialog has an accessible localized name", () => {
    expect(downloadModal).toContain("aria-label={t('downloadModalHeading')}");
    expect(downloadModal).toContain('role="status" aria-live="polite"');
    expect(downloadModal).toContain('role="alert"');
  });

  test("the manual retry uses the controlled PDF download instead of page navigation", () => {
    expect(downloadModal).toContain("data-download-retry");
    expect(downloadModal).toContain("e.preventDefault()");
    expect(downloadModal).not.toContain('id="download-verified-link"');
  });

  test("both download states share inline retry instructions and a secondary close action", () => {
    expect(downloadModal).toContain("data-download-instructions");
    expect(downloadModal).toContain("data-download-action-close");
    expect(downloadModal).toContain("button button-secondary");
    expect(downloadModal).toContain("actionCloseBtn?.addEventListener('click', closeDownloadModal)");
  });

  test("the file preview uses a reliable inline document icon", () => {
    expect(downloadModal).toContain('class="download-file-icon"');
    expect(downloadModal).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"');
    expect(downloadModal).not.toContain('<text x="16"');
  });

  test("opening the registration dialog preserves the selected publication after resetting the form", () => {
    expect(downloadModal.indexOf("form?.reset()"))
      .toBeLessThan(downloadModal.indexOf("articleIdInput.value = articleId"));
  });

  test("only known publication IDs are auto-triggered from the query string", () => {
    expect(publicationsPage).toContain("downloadArticleIds.includes(articleId)");
  });
});
