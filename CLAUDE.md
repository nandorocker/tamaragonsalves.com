# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

The imported `AGENTS.md` covers commands, routing rules, styling conventions, and the publication PDF workflow. Below is what it leaves out.

## Tests and checks

```bash
pnpm test tests/routing.test.ts      # one file
pnpm test -t "tampered cookie"       # tests matching a name
```

- Many tests assert on the **source text** of `.astro`, CSS, and config files, so renaming a class or reshaping markup can fail a test with no behavior change.
- There is no lint script. `pnpm astro check` reports existing type errors, so it is not a pass/fail gate.

## Rendering

Pages are prerendered. Only `src/pages/api/*` opts out (`export const prerender = false`) and runs as a Vercel function. API routes read env vars from both `import.meta.env` and `process.env`; see `.env.example` for the list.

Page components resolve the language as `Astro.props.lang ?? Astro.params.lang`, which is what lets `src/pages/index.astro` render the English home page directly.

## Translations and content

- Every JSON file under `src/i18n/` is statically imported in `src/utils/i18n.ts`. A new file does nothing until it is registered there.
- `home` is the only page namespace, so most page copy lives in `home.json` or `global.json`, including copy for pages other than home.
- A missing key renders as `[key]` and logs a warning; the build still succeeds.
- Structured content is split: IDs, files, and image names in `src/data/*.json`, text per language in `src/i18n/{en,pt}/*.json`.
- API error messages and email templates keep their EN/PT strings inline (`src/pages/api/`, `src/lib/download-gate.ts`).

## Images

Images live in `src/assets/images/` and data files refer to them by filename, resolved through `src/assets/imageMap.ts`. Render them with `<Image>` or `getImage()`: `pnpm build` deletes every PNG/JPG from the built `_astro` folders, so a URL to an original file 404s in production. Video thumbnails must be 4:3 and at least 800×600 or the build fails.

## Client scripts

`BaseLayout.astro` uses Astro's `<ClientRouter />`, so DOM setup must run again on `astro:page-load` (or `astro:after-swap`). Shared scripts are plain JS in `public/js/`. The publication components talk to each other through `window` functions (`requestDownload`, `openDownloadModal`, `startPublicationDownload`).

## Server flows

**Publication download gate** (`src/lib/download-gate.ts`, `src/lib/download-db.ts`):

1. `/api/request-download`: a verified subscriber gets a signed 48-hour cookie at once. Anyone else gets a confirmation email through Resend.
2. `/api/verify-download`: consumes the emailed token, sets the cookie, and returns to the publications page, which starts the download.
3. `/api/download`: checks the cookie and streams the PDF from Vercel Blob. In development without a Blob token it redirects to the local file.

Postgres tables are created on demand by `ensureDownloadSchema()`. `download-db.ts` throws on import when `POSTGRES_URL` is unset, so tests mock the module. In development, `DevPanel` on the publications page clears the gate cookie.

**Contact form** (`/api/contact`): honeypot plus Cloudflare Turnstile, then Resend. See `docs/turnstile.md`.
