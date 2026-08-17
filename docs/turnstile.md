# Cloudflare Turnstile

The contact form renders a Cloudflare Turnstile widget (managed / non-interactive by default) and verifies its token on the server before sending email.

## Test locally

Cloudflare publishes test keys for local integration testing:

| Purpose                | Site key                    | Secret key                     |
| ---------------------- | --------------------------- | ------------------------------ |
| Always passes          | `1x00000000000000000000AA`  | `1x0000000000000000000000000000000AA` |
| Always blocks          | `2x00000000000000000000AB`  | `2x0000000000000000000000000000000AA` |
| Forces interactive     | `3x00000000000000000000FF`  | `3x0000000000000000000000000000000AA` |
| Forces non-interactive | `4x00000000000000000000FB`  | `4x0000000000000000000000000000000AA` |

Add the pass keys to `.env`, then run:

```bash
bun run build
bun run dev
```

Open `http://localhost:4321/en/contact`, complete the widget, and submit the form.

## Deploy

1. In Cloudflare, create a Turnstile site under the account protecting `tamaragonsalves.com`. Register `tamaragonsalves.com`, `www.tamaragonsalves.com`, `localhost`, and `127.0.0.1` hostnames.
2. Set these in Vercel Production (project `tamaragonsalves`):
   - `PUBLIC_TURNSTILE_SITE_KEY` — public widget key (sends to the client). **Preview and Production.**
   - `TURNSTILE_SECRET_KEY` — matching private secret, marked Sensitive. **Preview and Production.**
   - `TURNSTILE_HOSTNAMES` (optional) — comma-separated frontend hostnames to enforce server-side, e.g. `tamaragonsalves.com,www.tamaragonsalves.com`. Do not include `localhost` or `127.0.0.1` here in production.
3. Redeploy and confirm the widget renders and one message is delivered on both public hosts before merging this branch into `main`.

## Server-side contract

The API at `src/pages/api/contact.ts` calls `https://challenges.cloudflare.com/turnstile/v0/siteverify` and requires `success === true` and `action === "contact_form"`. The widget is rendered with `action: 'contact_form'`, so tokens carry that action. When `TURNSTILE_HOSTNAMES` is set, the returned `hostname` must be in the allowlist. Tokens are single-use. The widget is only rendered once the form is fully validated (the send button enables only after a fresh token arrives) and is removed again when the form is reset.