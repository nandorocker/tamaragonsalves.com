import { site } from '../data/global.ts';

// Every public page exists in both languages under /en/... and /pt/...
// Each entry lists its translation so search engines pair the two.
const languages = ['en', 'pt'];
const pages = [
  { path: '/', priority: '1.0' },
  { path: '/about', priority: '0.8' },
  { path: '/services', priority: '0.8' },
  { path: '/publications', priority: '0.7' },
  { path: '/speaking', priority: '0.7' },
  { path: '/contact', priority: '0.6' },
  { path: '/privacy', priority: '0.2' },
  { path: '/terms', priority: '0.2' },
];

const pageUrl = (lang, path) => `${site.url}/${lang}${path}`;

export async function GET() {
  const lastmod = new Date().toISOString();
  const entries = pages.flatMap(({ path, priority }) =>
    languages.map((lang) => `  <url>
    <loc>${pageUrl(lang, path)}</loc>
${languages.map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt}" href="${pageUrl(alt, path)}" />`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl('en', path)}" />
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
  </url>`)
  );

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
    },
  });
}
