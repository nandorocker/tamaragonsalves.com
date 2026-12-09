# Tamara Gonsalves Website - Agent Instructions

## Commands

```bash
pnpm install        # Install dependencies (NOT npm/bun)
pnpm dev            # Start dev server
pnpm test           # Run tests (Vitest)
pnpm build          # Build for production
pnpm preview        # Preview production build
pnpm astro ...      # Run Astro CLI commands
```

## Important Conventions

- **Package manager**: Use `pnpm`, never `npm` or `bun`
- **Testing**: Build first, avoid running dev server during testing

## Gotchas

- **Images**: `pnpm build` deletes every PNG/JPG from the built `_astro` folders. Render images from `src/assets/images/` with `<Image>` or `getImage()`; a URL to an original file 404s in production.
- **Video thumbnails**: must be 4:3 and at least 800×600, or the build fails.
- **Translations**: a new JSON file under `src/i18n/` does nothing until it is imported in `src/utils/i18n.ts`. `home` is the only page namespace, so copy for other pages also lives in `home.json` or `global.json`. A missing key renders as `[key]` without failing the build.
- **Client scripts**: the site uses Astro's `<ClientRouter />`, so DOM setup must run again on `astro:page-load`.
- **Tests**: many assert on the source text of `.astro`, CSS, and config files, so a markup or class change can fail them. Run one file with `pnpm test tests/routing.test.ts`. `src/lib/download-db.ts` throws on import without `POSTGRES_URL`, so mock it.
- **Type check**: `pnpm astro check` has existing errors, so it is not a pass/fail gate.

## Issue Tracker

Site requests live in the Google Sheet "Site Tamara Issue Tracker"; its URL is `ISSUE_TRACKER_URL` in `.env`. Keep the URL out of committed files (this repo is public). `Quem` is who acts next: `Fê` (the developer) or `Taquara` (Tamara, `info@tamaragonsalves.com`).

- Read the comments as well as the cells; new requests often arrive only as comments.
- Update `Status` and `Quem` when work changes state, without waiting to be asked. Built but not live: `Doing` / `Fê`. Live and awaiting Tamara's check: `Review` / `Taquara`.
- Ask Tamara questions as a comment on the item's `Ticket` cell, assigned to them (Sheets `insertComment` with `assigneeEmailAddress`), in casual Brazilian Portuguese.
- Others edit the sheet live: re-read before writing and change only the cells you need.
- Video titles are at most 160 characters and descriptions 240, in each language.

## Astro i18n and Vercel Routing

This site intentionally uses prefixed locale routes for both languages:

- English: `/en/`, `/en/about`, `/en/publications`, `/en/speaking`, `/en/services`
- Portuguese: `/pt/`, `/pt/about`, `/pt/publications`, `/pt/speaking`, `/pt/services`
- Root `/` renders the English home page directly

Required Astro i18n config:

```js
i18n: {
  defaultLocale: 'en',
  locales: ['en', 'pt'],
  routing: {
    prefixDefaultLocale: true,
    redirectToDefaultLocale: false
  }
}
```

Do not add a Vercel redirect from `/en/:path*` to `/:path*`. Vercel will redirect real generated English pages to ungenerated paths and cause 404s.

Do not use client-side redirects or meta refresh in `src/pages/index.astro`; static Astro builds expose those as a visible "Redirecting..." page.

`src/pages/index.astro` should render the English home page directly:

```astro
---
import HomePage from './[lang]/index.astro';
---

<HomePage lang="en" />
```

When changing routing, verify with:

```bash
pnpm test
pnpm build
```

Then confirm Vercel output contains:

```bash
.vercel/output/static/index.html
.vercel/output/static/en/about/index.html
.vercel/output/static/en/publications/index.html
.vercel/output/static/en/speaking/index.html
.vercel/output/static/en/services/index.html
.vercel/output/static/pt/about/index.html
.vercel/output/static/pt/publications/index.html
.vercel/output/static/pt/speaking/index.html
.vercel/output/static/pt/services/index.html
```

Also scan for accidental redirect artifacts:

```bash
rg -n 'Redirecting|http-equiv|window\.location|"source": "/en/:path' .vercel/output dist vercel.json
```

Expected: no matches.

## Architecture

- **Framework**: Astro 5 with Tailwind CSS
- **i18n**: English (`src/i18n/en/`) and Portuguese (`src/i18n/pt/`) with locale routing
- **Data**: Static JSON files in `src/data/` and `src/i18n/[lang]/`
- **Deployment**: Vercel adapter (see `astro.config.mjs`)
- **Font Awesome**: Pro version enabled via `tailwind-fontawesome` plugin

## Scroll Animations

This site uses a custom scroll-based entrance animation system (see `ANIMATION_GUIDE.md`):

- Add `data-animate` to elements that should fade in + slide up on scroll
- Wrap staggered elements in a container with `data-stagger`
- Automatically respects `prefers-reduced-motion`

## Tailwind Customizations

- **Colors**: `soap`, `mustard`, `bubblegum`, `flamingo` (with shades)
- **Fonts**: `sans` (Alegreya Sans), `display` (Sansita)
- **Custom sizes**: `10vh`-`100vh` for height/minHeight/maxHeight, `1/12`-`11/12` fractions
- **Layout classes**: prefer `contain-{wide,medium,narrow}` and `section-margins-{wide,medium,narrow}` from `src/styles/global.css` over raw Tailwind containers

## Key Files

- `astro.config.mjs` - Astro config with Vercel adapter and i18n routing
- `tailwind.config.js` - Custom theme colors, fonts, sizes
- `src/layouts/BaseLayout.astro` - Main layout
- `src/pages/[lang]/` - Localized pages (en, pt subdirectories)
- `src/components/` - Reusable Astro components

## Publication PDFs

Publication downloads are served through `/api/download`, which checks the download gate cookie and streams PDFs from Vercel Blob. The static files in `public/files/publications/` are local source copies only; Vercel may deploy Git LFS pointer files there, so do not rely on `/files/publications/...` in production.

Blob paths are derived from `src/data/articles.json`:

```text
publications/<article.file>
```

The upload script reads every article with a string `file` value and uploads the matching local PDF:

```bash
BLOB_READ_WRITE_TOKEN=... node scripts/upload-pdfs-to-blob.ts
```

Use the token from the Vercel project `tamaragonsalves` env var `BLOB_READ_WRITE_TOKEN`. If you need a local copy of the token, run:

```bash
vercel link --yes --project tamaragonsalves
vercel env pull .env.vercel
```

Delete `.env.vercel` after use. Do not commit it.

### Add a PDF

1. Add the PDF to `public/files/publications/` using a stable, lowercase, hyphenated filename ending in `.pdf`.
2. Add or update the article entry in `src/data/articles.json` with that exact filename in `file`.
3. Add or update localized copy in `src/i18n/en/articles.json` and `src/i18n/pt/articles.json` when the title, summary, or labels need to change.
4. Upload to Blob:

```bash
set -a; source .env.vercel; set +a
node scripts/upload-pdfs-to-blob.ts
```

5. Verify the Blob object returns a real PDF:

```bash
curl -I "https://<blob-host>/publications/<filename>.pdf"
```

Expected: `content-type: application/pdf` and a real `content-length`, not `133` bytes.

6. Run verification:

```bash
pnpm test
pnpm build
```

7. Commit the metadata changes and the local PDF source copy if it changed. Git LFS tracks `public/files/publications/*.pdf`; that is acceptable because production downloads come from Blob.

### Update a PDF

1. Replace the local file in `public/files/publications/` with the same filename when the article should keep the same URL and filename.
2. Run the upload script. It uses `allowOverwrite: true`, so it replaces the Blob object at the same path.
3. If the filename changes, update `src/data/articles.json`, upload the new file, then delete the old Blob path.
4. Run `pnpm test` and `pnpm build`.

### Remove a PDF

1. In `src/data/articles.json`, set `file` to `null` or remove the article entry, depending on whether the publication should remain listed.
2. Remove related localized article text if the article no longer appears.
3. Delete the Blob object:

```bash
set -a; source .env.vercel; set +a
vercel blob del "publications/<filename>.pdf" --rw-token "$BLOB_READ_WRITE_TOKEN"
```

4. Remove the local PDF from `public/files/publications/` if no article uses it.
5. Run `pnpm test` and `pnpm build`.

### Troubleshooting

- A downloaded file named like `publications_download=missing.html` means the client received an HTML error page instead of a PDF. Check `/api/download` logs and `BLOB_READ_WRITE_TOKEN` on the `tamaragonsalves` Vercel project.
- A 133-byte "PDF" is a Git LFS pointer. Upload the real local PDF to Vercel Blob and redeploy if `/api/download` was missing Blob env vars at build time.
- Do not create or link resources under the old `tamaragonsalves.com` Vercel project. The live site uses `tamaragonsalves`.

## Missing Setup

- `.env.example` contains API keys for a task-master config (not used by this site)

## Decorative Photo Pattern

The home page hero photo uses two offset background boxes to create a layered visual effect:

```astro
<div class="relative">
  <!-- Bottom-left origin box (flamingo/red) -->
  <div class="absolute -bottom-8 -left-8 w-[calc(100%+2rem)] h-[calc(100%+2rem)] bg-flamingo-700 rounded-lg"></div>
  <!-- Top-right origin box (navy/indigo) -->
  <div class="absolute -top-8 -right-8 w-[calc(100%+2rem)] h-[calc(100%+2rem)] bg-indigo-900 rounded-lg"></div>
  <!-- Photo container -->
  <div class="relative z-10 overflow-hidden ...">
    <img ... />
  </div>
</div>
```

**How it works:**
- The flamingo box anchors to the **bottom-left** corner of the photo
- The indigo box anchors to the **top-right** corner of the photo
- Each box extends beyond the image by the offset amount (currently 2rem/8 units)
- The "exposed" area is the part outside the photo boundaries

**To adjust exposed area:**
- Change `-bottom-8` and `-left-8` (and their `calc()` values) together to grow/shrink the flamingo box
- Change `-top-8` and `-right-8` (and their `calc()` values) together to grow/shrink the indigo box
- Keep values symmetrical: if you use `-bottom-4`, use `-left-4` and `calc(100%+1rem)`
