import { atom } from "nanostores";
import { ui as en } from "./locales/en";
import { DEFAULT_LANG, LANGS, isLang, langFromPath, langMeta, localePath, type Lang } from "./locales";

export { LANGS, langMeta, type Lang };

export type Key = keyof typeof en;
/** Other languages may omit keys; translate() falls back to English. */
export type Dict = Partial<Record<Key, string>>;
type Content = Record<string, string>;
interface LocaleModule { ui: Dict; content?: Content }

const UI: Partial<Record<Lang, Dict>> = { en };
const CONTENT: Partial<Record<Lang, Content>> = {};

/** Used by the static build (see i18n-server.ts) and by loadLocale() in the browser. */
export function registerLocale(lang: Lang, mod: LocaleModule) {
  UI[lang] = mod.ui;
  if (mod.content) CONTENT[lang] = mod.content;
}

// Browsers fetch only the language of the page they are on.
const LOADERS: Record<Exclude<Lang, "en">, () => Promise<LocaleModule>> = {
  zh: () => import("./locales/zh"),
  ja: () => import("./locales/ja"),
  ko: () => import("./locales/ko"),
  fr: () => import("./locales/fr"),
  de: () => import("./locales/de"),
  es: () => import("./locales/es"),
  pt: () => import("./locales/pt"),
  it: () => import("./locales/it"),
  nl: () => import("./locales/nl"),
  sv: () => import("./locales/sv"),
  no: () => import("./locales/no"),
  da: () => import("./locales/da"),
  ar: () => import("./locales/ar"),
};

// Symbol names (875 of them) are positional translations of NAME_ORDER, loaded only where they are shown.
const NAME_LOADERS: Record<Exclude<Lang, "en">, () => Promise<{ names: string[] }>> = {
  zh: () => import("./locales/names/zh"), ja: () => import("./locales/names/ja"), ko: () => import("./locales/names/ko"),
  fr: () => import("./locales/names/fr"), de: () => import("./locales/names/de"), es: () => import("./locales/names/es"),
  pt: () => import("./locales/names/pt"), it: () => import("./locales/names/it"), nl: () => import("./locales/names/nl"),
  sv: () => import("./locales/names/sv"), no: () => import("./locales/names/no"), da: () => import("./locales/names/da"),
  ar: () => import("./locales/names/ar"),
};

export function registerNames(lang: Lang, order: string[], names: string[]) {
  if (lang === "en") return;
  const table = (CONTENT[lang] ??= {});
  order.forEach((en, i) => { if (names[i]) table[en] = names[i]; });
}

const namesLoaded = new Set<Lang>();
/** Load the translated symbol names for a language (no-op for English). */
export async function loadNames(lang: Lang) {
  if (lang === "en" || namesLoaded.has(lang)) return;
  namesLoaded.add(lang);
  const [{ NAME_ORDER }, { names }] = await Promise.all([import("./locales/names/order"), NAME_LOADERS[lang]()]);
  registerNames(lang, NAME_ORDER, names);
  $dictVersion.set($dictVersion.get() + 1);
}

/** Bumped when a dictionary finishes loading so subscribers re-render. */
export const $dictVersion = atom(0);

export async function loadLocale(lang: Lang) {
  if (lang === "en" || UI[lang]) return;
  registerLocale(lang, await LOADERS[lang]());
  $dictVersion.set($dictVersion.get() + 1);
}

const LANG_KEY = "lee:lang";

/** The language is the one in the URL ("/fr/symbols" → fr); it is never guessed in the browser. */
function initialLang(): Lang {
  if (typeof document === "undefined") return DEFAULT_LANG;
  // Error pages are one file served at any URL, so their language comes from the URL, not from the HTML.
  if (document.documentElement.dataset.swap) return langFromPath(location.pathname);
  const fromHtml = document.documentElement.dataset.lang;
  return isLang(fromHtml) ? fromHtml : langFromPath(location.pathname);
}

export const $lang = atom<Lang>(initialLang());

// Top-level await: islands hydrate only after their language is available, so the first
// client render matches the server-rendered HTML.
if (typeof document !== "undefined") await loadLocale($lang.get());

/**
 * Switch language by going to the same page under the other language's URL, so every language
 * is a real, linkable, indexable page. Error pages (no localized twin) switch in place.
 */
export function setLang(l: Lang) {
  try { localStorage.setItem(LANG_KEY, l); } catch { /* ignore */ }
  if (document.documentElement.dataset.swap) { void loadLocale(l).then(() => $lang.set(l)); return; }
  const target = localePath(l, location.pathname);
  location.assign(target + location.search + location.hash);
}

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = UI[lang]?.[key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

/** Translate a data-table string (example title, tool name, colour…) keyed by its English text. */
export function tc(lang: Lang | string, english: string): string {
  return (lang !== "en" && CONTENT[lang as Lang]?.[english]) || english;
}

/** Translate a symbol group title by id, falling back to the catalogue's English title. */
export function groupTitle(lang: Lang, id: string, fallback: string): string {
  const k = `g.${id}` as Key;
  return k in en ? translate(lang, k) : fallback;
}

// Error pages (404/500) are one file served at any URL, so they translate in the browser.
if (typeof document !== "undefined" && document.documentElement.dataset.swap) {
  const apply = (l: Lang) => {
    document.documentElement.lang = langMeta(l).html;
    document.documentElement.dir = langMeta(l).dir;
    document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => { el.textContent = translate(l, el.dataset.i18n as Key, { code: el.dataset.code ?? "" }); });
    document.querySelectorAll<HTMLElement>("[data-i18n-label]").forEach((el) => { el.setAttribute("aria-label", translate(l, el.dataset.i18nLabel as Key)); });
    document.querySelectorAll<HTMLAnchorElement>("a[data-lp]").forEach((el) => { el.href = localePath(l, el.dataset.lp!); });
    const titleKey = document.documentElement.dataset.titleKey;
    if (titleKey) document.title = translate(l, titleKey as Key);
  };
  $lang.subscribe(apply);
  try {
    const saved = localStorage.getItem(LANG_KEY);
    // A language in the URL wins; the saved choice only applies to unprefixed (English) URLs.
    const prefixed = /^\/[a-z]{2}(\/|$)/.test(location.pathname) && langFromPath(location.pathname) !== DEFAULT_LANG;
    if (!prefixed && isLang(saved) && saved !== $lang.get()) void loadLocale(saved).then(() => $lang.set(saved));
  } catch { /* storage unavailable */ }
}
