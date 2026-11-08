/**
 * Server/build-time entry: registers every language synchronously so Astro pages can
 * translate while rendering. Never import this from client code.
 */
import { registerLocale, translate, tc, type Key, type Lang } from "./i18n";

const modules = import.meta.glob<{ ui: Record<string, string>; content?: Record<string, string> }>("./locales/*.ts", { eager: true });
for (const [path, mod] of Object.entries(modules)) {
  const id = path.match(/\.\/locales\/(\w+)\.ts$/)![1] as Lang;
  if (id !== "en") registerLocale(id, mod);
}

/** Translate for a page being rendered. */
export const st = (lang: Lang, key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars);
export { tc };
