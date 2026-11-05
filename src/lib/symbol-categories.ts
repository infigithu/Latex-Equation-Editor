import { SYMBOL_GROUPS, type Sym } from "./symbols";
import type { Key } from "./i18n";

/**
 * Categories for the Symbols page. The editor palette keeps its finer-grained groups;
 * here related groups are folded together so the list of filters stays short.
 */
const DEFS: { id: string; groups: string[] }[] = [
  { id: "basic", groups: ["structures", "operators2"] },
  { id: "greek", groups: ["greek"] },
  { id: "relations", groups: ["relations", "comparison"] },
  { id: "sets", groups: ["sets", "logic"] },
  { id: "calculus", groups: ["operators", "calculus", "bigops"] },
  { id: "functions", groups: ["functions"] },
  { id: "arrows", groups: ["arrows", "arrows2"] },
  { id: "delimiters", groups: ["delimiters"] },
  { id: "accents", groups: ["accents", "accents2", "fonts"] },
  { id: "matrices", groups: ["builders", "layouts", "linear"] },
  { id: "geometry", groups: ["geometry"] },
  { id: "probability", groups: ["probability"] },
  { id: "numbers", groups: ["numbers"] },
  { id: "physics", groups: ["physics", "units"] },
  { id: "chemistry", groups: ["chemistry"] },
  { id: "cs", groups: ["cs"] },
  { id: "misc", groups: ["misc", "spacing"] },
];

export interface SymCategory { id: string; key: Key; items: Sym[] }

export const SYMBOL_CATEGORIES: SymCategory[] = DEFS.map(({ id, groups }) => {
  // The same LaTeX can appear in more than one source group; list it once per category.
  const seen = new Set<string>();
  const items = groups
    .flatMap((g) => SYMBOL_GROUPS.find((x) => x.id === g)?.items ?? [])
    .filter((s) => !seen.has(s.latex) && !!seen.add(s.latex));
  return { id, key: `cat.${id}` as Key, items };
});

/** Every group must belong to a category, or its symbols would be unreachable here. */
if (import.meta.env?.DEV) {
  const used = new Set(DEFS.flatMap((d) => d.groups));
  const missing = SYMBOL_GROUPS.filter((g) => !used.has(g.id)).map((g) => g.id);
  if (missing.length) console.warn("Symbol groups missing from a category:", missing);
}
