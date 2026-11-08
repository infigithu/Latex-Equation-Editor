/**
 * Server/build-time entry: registers every language synchronously so Astro pages can
 * translate while rendering. Never import this from client code.
 */
import { registerLocale, registerNames, translate, tc, type Key, type Lang } from "./i18n";
import { NAME_ORDER } from "./locales/names/order";
import { SYMBOL_CATEGORIES } from "./symbol-categories";
import { SYMBOL_GROUPS } from "./symbols";

const modules = import.meta.glob<{ ui: Record<string, string>; content?: Record<string, string> }>("./locales/*.ts", { eager: true });
for (const [path, mod] of Object.entries(modules)) {
  const id = path.match(/\.\/locales\/(\w+)\.ts$/)![1] as Lang;
  if (id !== "en") registerLocale(id, mod);
}

const nameFiles = import.meta.glob<{ names: string[] }>("./locales/names/[a-z][a-z].ts", { eager: true });
for (const [path, mod] of Object.entries(nameFiles)) {
  const id = path.match(/names\/(\w+)\.ts$/)![1] as Lang;
  if (mod.names.length !== NAME_ORDER.length) throw new Error(`locales/names/${id}.ts has ${mod.names.length} names, expected ${NAME_ORDER.length}`);
  registerNames(id, NAME_ORDER, mod.names);
}

// The translations are positional, so fail the build loudly if the symbol list changed under them.
{
  const seen = new Set<string>(); const actual: string[] = [];
  for (const list of [SYMBOL_CATEGORIES.flatMap((c) => c.items), SYMBOL_GROUPS.flatMap((g) => g.items)])
    for (const s of list) if (!seen.has(s.name)) { seen.add(s.name); actual.push(s.name); }
  if (actual.length !== NAME_ORDER.length || actual.some((n, i) => n !== NAME_ORDER[i]))
    throw new Error("Symbol names changed: update locales/names/order.ts and every locales/names/<lang>.ts to match.");
}

/** Translate for a page being rendered. */
export const st = (lang: Lang, key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars);
export { tc };
