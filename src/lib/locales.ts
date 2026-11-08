/**
 * Language registry and URL helpers. No dictionaries in here, so it is safe (and tiny) to
 * import from the server, the client, the sitemap and the picker.
 *
 * URL scheme: English lives at the root ("/", "/symbols"); every other language gets a
 * folder ("/fr/", "/fr/symbols"). Each indexable page links to all its siblings with hreflang.
 */
import type { FlagCode } from "../components/Flag";

export const LANG_IDS = ["en", "zh", "ja", "ko", "fr", "de", "es", "pt", "it", "nl", "sv", "no", "da", "ar"] as const;
export type Lang = (typeof LANG_IDS)[number];
export const DEFAULT_LANG: Lang = "en";

export interface LangMeta {
  id: Lang;
  /** Flag id understood by <Flag /> */
  flag: FlagCode;
  /** Name of the language in itself */
  native: string;
  /** Main target markets, shown under the name in the picker */
  country: string;
  /** Value of <html lang> */
  html: string;
  /** Value used in hreflang attributes (language, or language-REGION when one market is targeted) */
  hreflang: string;
  /** Open Graph locale */
  og: string;
  /** MathLive's own locale code */
  mathlive: string;
  dir: "ltr" | "rtl";
}

export const LANGS: LangMeta[] = [
  { id: "en", flag: "us", native: "English", country: "US · UK · IN · CA · AU", html: "en", hreflang: "en", og: "en_US", mathlive: "en", dir: "ltr" },
  { id: "zh", flag: "cn", native: "中文", country: "中国", html: "zh-CN", hreflang: "zh-CN", og: "zh_CN", mathlive: "zh-cn", dir: "ltr" },
  { id: "ja", flag: "jp", native: "日本語", country: "日本", html: "ja", hreflang: "ja", og: "ja_JP", mathlive: "ja", dir: "ltr" },
  { id: "ko", flag: "kr", native: "한국어", country: "대한민국", html: "ko", hreflang: "ko", og: "ko_KR", mathlive: "ko", dir: "ltr" },
  { id: "fr", flag: "fr", native: "Français", country: "France · Canada · Suisse", html: "fr", hreflang: "fr", og: "fr_FR", mathlive: "fr", dir: "ltr" },
  { id: "de", flag: "de", native: "Deutsch", country: "Deutschland · Schweiz", html: "de", hreflang: "de", og: "de_DE", mathlive: "de", dir: "ltr" },
  { id: "es", flag: "es", native: "Español", country: "España · México", html: "es", hreflang: "es", og: "es_ES", mathlive: "es", dir: "ltr" },
  { id: "pt", flag: "br", native: "Português", country: "Brasil", html: "pt-BR", hreflang: "pt-BR", og: "pt_BR", mathlive: "pt-br", dir: "ltr" },
  { id: "it", flag: "it", native: "Italiano", country: "Italia", html: "it", hreflang: "it", og: "it_IT", mathlive: "it", dir: "ltr" },
  { id: "nl", flag: "nl", native: "Nederlands", country: "Nederland", html: "nl", hreflang: "nl", og: "nl_NL", mathlive: "nl", dir: "ltr" },
  { id: "sv", flag: "se", native: "Svenska", country: "Sverige", html: "sv", hreflang: "sv", og: "sv_SE", mathlive: "sv", dir: "ltr" },
  { id: "no", flag: "no", native: "Norsk", country: "Norge", html: "nb", hreflang: "no", og: "nb_NO", mathlive: "nb", dir: "ltr" },
  { id: "da", flag: "dk", native: "Dansk", country: "Danmark", html: "da", hreflang: "da", og: "da_DK", mathlive: "da", dir: "ltr" },
  { id: "ar", flag: "sa", native: "العربية", country: "السعودية · الإمارات", html: "ar", hreflang: "ar", og: "ar_AR", mathlive: "ar", dir: "rtl" },
];

export const isLang = (s: unknown): s is Lang => typeof s === "string" && (LANG_IDS as readonly string[]).includes(s);
export const langMeta = (l: Lang): LangMeta => LANGS.find((x) => x.id === l)!;

/** Pages that exist in every language and are indexed. Value = path in English. */
export const LOCALIZED_PAGES = ["/", "/symbols", "/examples", "/about", "/contact", "/privacy", "/terms"] as const;
/** Localized but kept out of search results (personal, client-only). */
export const PRIVATE_PAGES = ["/library"] as const;

/** "/symbols" → "/fr/symbols"; "/" → "/fr/"; English is unprefixed. */
export function localePath(lang: Lang, path: string): string {
  // Hosting (Cloudflare Pages) 308-redirects "/x" → "/x/", so always emit the trailing-slash form
  // to keep sitemap, canonical, hreflang and internal links pointing at non-redirecting URLs.
  const stripped = stripLocale(path);
  const clean = stripped.endsWith("/") ? stripped : `${stripped}/`;
  if (lang === DEFAULT_LANG) return clean;
  return clean === "/" ? `/${lang}/` : `/${lang}${clean}`;
}

/** "/fr/symbols" → "/symbols" ; leaves non-localized paths alone. */
export function stripLocale(path: string): string {
  const m = path.match(/^\/([a-z]{2})(\/.*)?$/);
  if (m && isLang(m[1]) && m[1] !== DEFAULT_LANG) return m[2] || "/";
  return path || "/";
}

/** The language a path belongs to ("/fr/symbols" → "fr", "/symbols" → "en"). */
export function langFromPath(path: string): Lang {
  const m = path.match(/^\/([a-z]{2})(\/|$)/);
  return m && isLang(m[1]) ? m[1] : DEFAULT_LANG;
}

/** Strip a trailing slash except for the root, so "/fr/symbols/" and "/fr/symbols" compare equal. */
export function normalizePath(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

/** For [lang] routes: one static page per non-English language. */
export const nonDefaultLangPaths = () => LANG_IDS.filter((l) => l !== DEFAULT_LANG).map((lang) => ({ params: { lang } }));
