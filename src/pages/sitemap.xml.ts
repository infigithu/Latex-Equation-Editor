import type { APIRoute } from "astro";
import { DEFAULT_LANG, LANGS, LOCALIZED_PAGES, localePath } from "../lib/locales";
import { LAST_UPDATED_ISO } from "../lib/site";

/** One <url> per page per language; each lists every language version (hreflang), including x-default. */
export const GET: APIRoute = ({ site, url }) => {
  const origin = (site ?? url).origin;
  const abs = (lang: (typeof LANGS)[number]["id"], path: string) => new URL(localePath(lang, path), origin).href;
  const entries = LOCALIZED_PAGES.flatMap((path) =>
    LANGS.map((l) => {
      const alts = [
        ...LANGS.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${abs(a.id, path)}"/>`),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(DEFAULT_LANG, path)}"/>`,
      ].join("\n");
      return `  <url>\n    <loc>${abs(l.id, path)}</loc>\n    <lastmod>${LAST_UPDATED_ISO}</lastmod>\n${alts}\n  </url>`;
    }),
  );
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    entries.join("\n") +
    `\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
