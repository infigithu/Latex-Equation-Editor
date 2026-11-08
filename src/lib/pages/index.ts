import type { Lang } from "../locales";
import type { PageContent } from "./types";

const modules = import.meta.glob<{ pages: PageContent }>("./[a-z][a-z].ts", { eager: true });

/** Page content for a language (build time only). Falls back to English while a language is being added. */
export function getPages(lang: Lang): PageContent {
  return (modules[`./${lang}.ts`] ?? modules["./en.ts"]).pages;
}
