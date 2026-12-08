import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const articleCard = readFileSync(resolve(import.meta.dirname, "../src/components/ArticleCard.astro"), "utf8");
const downloadModal = readFileSync(resolve(import.meta.dirname, "../src/components/DownloadModal.astro"), "utf8");

describe("download client guards", () => {
  test("article card delegates authenticated downloads to the feedback modal", () => {
    expect(articleCard).toContain("window.startPublicationDownload?.(articleId, downloadUrl, mode)");
  });

  test("article card does not navigate directly to the download endpoint", () => {
    expect(articleCard).not.toContain("window.location.href = downloadUrl");
  });

  test("modal direct download only auto-downloads PDF responses", () => {
    expect(downloadModal).toContain("fileResponse.headers.get('content-type')");
    expect(downloadModal).toContain("includes('application/pdf')");
  });

  test("modal direct download uses Content-Disposition filename", () => {
    expect(downloadModal).toContain("getDownloadFilename(fileResponse, activeDownloadFilename)");
    expect(downloadModal).toContain("filename\\*=UTF-8''");
    expect(downloadModal).toContain("activeDownloadFilename = article.file");
    expect(downloadModal).not.toContain("trigger.download = 'download.pdf'");
  });

  test("modal icons do not depend on icon-font glyphs", () => {
    expect(downloadModal).not.toContain('class="hidden icon-download');
    expect(downloadModal).not.toContain('class="icon-file-pdf"');
    expect(downloadModal).toContain("data-download-file-icon");
  });
});
