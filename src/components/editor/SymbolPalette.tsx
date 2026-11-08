import { memo, useDeferredValue, useMemo, useState } from "react";
import { SYMBOL_GROUPS } from "../../lib/symbols";
import Glyph from "../Glyph";
import { searchSymbols } from "../../lib/symbol-search";
import { $lang, groupTitle, loadNames, tc } from "../../lib/i18n";
import { useT } from "../../lib/useT";

if (typeof document !== "undefined") await loadNames($lang.get());

const RECENT_KEY = "lee:recent";
function loadRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
}
const ALL = SYMBOL_GROUPS.flatMap((g) => g.items);

/** Rough visible length of a LaTeX string (commands count as one glyph). */
const visLen = (l: string) => l.replace(/\\(begin|end)\{[^}]*\}/g, "").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}\s^_&]/g, "").length;

/**
 * Memoised: the parent re-renders on every keystroke in either editor, and this list
 * can hold hundreds of KaTeX tiles. Combined with the per-latex render cache, typing
 * no longer re-renders the palette at all.
 */
function SymbolPalette({ onInsert }: { onInsert: (text: string) => void }) {
  const { t, lang } = useT();
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);
  const [group, setGroup] = useState("structures");
  const [recent, setRecent] = useState<string[]>(loadRecent);

  const items = useMemo(() => {
    if (query.trim()) {
      const hits = searchSymbols(ALL, query);
      const lower = query.trim().toLowerCase();
      if (lang !== "en" && lower.length >= 2) {
        const seen = new Set(hits.map((h) => h.latex));
        for (const s of ALL) if (!seen.has(s.latex) && tc(lang, s.name).toLowerCase().includes(lower)) { seen.add(s.latex); hits.push(s); }
      }
      return hits;
    }
    if (group === "recent") return recent.map((r) => ALL.find((i) => (i.insert ?? i.latex) === r)).filter(Boolean) as typeof ALL;
    return SYMBOL_GROUPS.find((g) => g.id === group)?.items ?? [];
  }, [query, group, recent, lang]);

  function pick(text: string) {
    onInsert(text);
    const next = [text, ...recent.filter((r) => r !== text)].slice(0, 16);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  return (
    <section className="card flex h-full flex-col overflow-hidden" aria-label={t("pal.aria")}>
      <div className="border-b border-hairline p-3">
        <input
          className="input w-full"
          type="search"
          placeholder={t("pal.searchPh")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label={t("pal.searchAria")}
        />
        <div className="mt-3 flex max-h-[104px] flex-wrap gap-1.5 overflow-auto pr-1">
          {recent.length > 0 && (
            <button className="chip !h-7 !px-3 !text-[13px]" aria-pressed={group === "recent" && !q} onClick={() => { setGroup("recent"); setQ(""); }}>{t("pal.recent")}</button>
          )}
          {SYMBOL_GROUPS.map((g) => (
            <button key={g.id} className="chip !h-7 !px-3 !text-[13px]" aria-pressed={group === g.id && !q} onClick={() => { setGroup(g.id); setQ(""); }}>
              {groupTitle(lang, g.id, g.title.replace(/ \(.*\)/, ""))}
            </button>
          ))}
        </div>
      </div>
      <p className="px-3 pt-2 text-[12px] text-mute">{t("pal.count", { n: items.length })}</p>
      <div className="grid min-h-0 flex-1 grid-flow-dense grid-cols-[repeat(auto-fill,minmax(72px,1fr))] content-start gap-1.5 overflow-auto p-3">
        {items.length === 0 && <p className="col-span-full text-mute">{t("pal.none")}</p>}
        {items.map((i, n) => {
          const len = visLen(i.latex);
          return (
          <button
            key={`${i.latex}#${n}`}
            title={`${tc(lang, i.name)}  ${i.insert ?? i.latex}`}
            aria-label={t("pal.insert", { name: tc(lang, i.name) })}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pick(i.insert ?? i.latex)}
            className={`grid h-14 min-w-0 place-items-center overflow-hidden rounded-sm border border-hairline bg-elevated px-1 text-ink hover:border-ink ${len > 22 ? "col-span-full" : len > 9 ? "col-span-2" : ""}`}
          >
            <Glyph latex={i.latex} fallback={i.name} />
          </button>
          );
        })}
      </div>
    </section>
  );
}

export default memo(SymbolPalette);
