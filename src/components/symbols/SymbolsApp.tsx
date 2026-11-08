import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { SYMBOL_CATEGORIES } from "../../lib/symbol-categories";
import { searchSymbols } from "../../lib/symbol-search";
import { loadNames, tc, translate, $lang, type Key } from "../../lib/i18n";
import type { Sym } from "../../lib/symbols";
import { LangContext, useT } from "../../lib/useT";
import type { Lang } from "../../lib/locales";
import Glyph from "../Glyph";

type View = "grid" | "list";
type T = (k: Key, vars?: Record<string, string | number>) => string;

const VIEW_KEY = "lee:symView";
const TOTAL = new Set(SYMBOL_CATEGORIES.flatMap((c) => c.items.map((i) => i.latex))).size;

const codeOf = (s: Sym) => s.insert ?? s.latex;
// Hydrate only once this page language's symbol names are available.
if (typeof document !== "undefined") await loadNames($lang.get());

const nameOf = (s: Sym, lang: string) => { const n = tc(lang, s.name); return n.charAt(0).toUpperCase() + n.slice(1); };
/** Rough visible length of a LaTeX string (commands count as one glyph). */
const visLen = (l: string) => l.replace(/\\(begin|end)\{[^}]*\}/g, "").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}\s^_&]/g, "").length;

async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  // Older browsers / non-secure origins: hidden textarea + execCommand.
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { /* ignore */ }
  ta.remove();
  return ok;
}

const CopyIcon = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><rect x="5.25" y="5.25" width="8" height="8" rx="1.75" /><path d="M10.75 5.25V3.5a1.25 1.25 0 0 0-1.25-1.25H3.5A1.25 1.25 0 0 0 2.25 3.5v6a1.25 1.25 0 0 0 1.25 1.25h1.75" /></svg>
);
const CheckIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
);

/** Compact chart tile: the rendered symbol over its code. Long templates span 2–4 columns. */
const Tile = memo(function Tile({ s, copied, onCopy, t }: { s: Sym; copied: boolean; onCopy: (code: string) => void; t: T }) {
  const code = codeOf(s);
  const len = visLen(s.latex);
  const { lang } = useT();
  const name = nameOf(s, lang);
  const span = len > 22 ? "col-span-full sm:col-span-4" : len > 9 ? "col-span-2" : "";

  const nameSize =
    name.length > 22
      ? "text-[8px] leading-[9.5px]"
      : name.length > 14
      ? "text-[9.5px] leading-[11px]"
      : name.length > 9
      ? "text-[10px] leading-[12px]"
      : "text-[11.5px] leading-tight";

  return (
    <li className={span}>
      <button
        type="button"
        onClick={() => onCopy(code)}
        aria-label={t("sym.copy", { code })}
        className={`group relative flex h-[78px] w-full min-w-0 flex-col justify-between overflow-hidden rounded-md border bg-elevated text-left transition-colors hover:border-ink ${copied ? "border-ink" : "border-hairline"}`}
      >
        {/* Center: Rendered symbol - never cut or obscured */}
        <div className="flex min-h-0 w-full flex-1 items-center justify-center px-1 text-ink">
          <Glyph latex={s.latex} fallback={s.name} className="text-[19px] transition-transform duration-300 group-hover:scale-105" />
        </div>

        {/* Bottom Bar: Flip animation from LaTeX code to Symbol Name on hover */}
        <div
          className="relative h-[28px] w-full border-t border-hairline bg-canvas/40 overflow-hidden"
          style={{ perspective: "400px" }}
        >
          {/* Default view: LaTeX code (flips up and away on hover) */}
          <div className="absolute inset-0 flex items-center justify-center px-1.5 font-mono text-[11px] text-mute transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-full group-hover:opacity-0 group-hover:-rotate-x-90">
            {copied && <CheckIcon className="mr-1 h-3 w-3 shrink-0 text-ink" />}
            <code className="min-w-0 truncate">{code}</code>
          </div>

          {/* Hover view: Symbol name (flips in from down to up on hover) */}
          <div className="absolute inset-0 flex items-center justify-center px-1 text-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] translate-y-full opacity-0 rotate-x-90 group-hover:translate-y-0 group-hover:opacity-100 group-hover:rotate-x-0">
            <span className={`block w-full font-sans font-medium text-ink break-words hyphens-auto ${nameSize}`}>
              {name}
            </span>
          </div>
        </div>
      </button>
    </li>
  );
});

/** Reference-table row: symbol | code + name | copy. The whole row copies. */
const Row = memo(function Row({ s, copied, onCopy, t }: { s: Sym; copied: boolean; onCopy: (code: string) => void; t: T }) {
  const { lang } = useT();
  const code = codeOf(s);
  return (
    <li className="border-t border-hairline md:odd:border-r">
      <button
        type="button"
        onClick={() => onCopy(code)}
        aria-label={`${nameOf(s, lang)}: ${t("sym.copy", { code })}`}
        className="group grid w-full grid-cols-[88px_minmax(0,1fr)_28px] items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-hairline-soft"
      >
        <span className="grid h-10 place-items-center overflow-hidden text-ink">
          <Glyph latex={s.latex} fallback={s.name} className="text-[18px]" />
        </span>
        <span className="min-w-0">
          <code className="block break-all font-mono text-[13px] leading-5 text-ink">{code}</code>
          <span className="block truncate text-[12px] leading-4 text-mute">{nameOf(s, lang)}</span>
        </span>
        <span className={`grid h-7 w-7 place-items-center rounded-sm transition-colors ${copied ? "text-ink" : "text-faint group-hover:text-ink"}`}>
          {copied ? <CheckIcon /> : <CopyIcon />}
        </span>
      </button>
    </li>
  );
});

function Section({ title, count, items, view, copied, onCopy, t }: {
  title: string; count?: number; items: Sym[]; view: View; copied: string | null; onCopy: (code: string) => void; t: T;
}) {
  return (
    <section className="mt-8 first:mt-3">
      <div className="mb-2.5 flex items-baseline gap-2">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
        {count !== undefined && <span className="font-mono text-[12px] text-mute">{count}</span>}
      </div>
      {view === "grid" ? (
        <ul className="grid grid-flow-dense grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-1.5">
          {items.map((s) => <Tile key={s.latex} s={s} copied={copied === codeOf(s)} onCopy={onCopy} t={t} />)}
        </ul>
      ) : (
        <div className="card overflow-hidden">
          <ul className="-mt-px grid md:grid-cols-2">
            {items.map((s) => <Row key={s.latex} s={s} copied={copied === codeOf(s)} onCopy={onCopy} t={t} />)}
          </ul>
        </div>
      )}
    </section>
  );
}

/** `lang` comes from the page so the server-rendered markup and the first client render agree. */
export default function SymbolsApp({ lang }: { lang: Lang }) {
  return <LangContext.Provider value={lang}><SymbolsInner /></LangContext.Provider>;
}

function SymbolsInner() {
  const { t, lang } = useT();
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);
  const [cat, setCat] = useState("all");
  const [view, setView] = useState<View>("grid");
  const [copied, setCopied] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const search = useRef<HTMLInputElement>(null);
  const content = useRef<HTMLDivElement>(null);

  // Category comes from the URL (shareable: /symbols?c=greek); view is remembered per browser.
  useEffect(() => {
    const c = new URLSearchParams(location.search).get("c");
    if (c && SYMBOL_CATEGORIES.some((x) => x.id === c)) setCat(c);
    try { if (localStorage.getItem(VIEW_KEY) === "list") setView("list"); } catch { /* ignore */ }
    // "/" jumps to search, like most reference sites.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      search.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => { removeEventListener("keydown", onKey); clearTimeout(timer.current); };
  }, []);

  function chooseCat(id: string) {
    setCat(id);
    setQ("");
    const url = new URL(location.href);
    if (id === "all") url.searchParams.delete("c"); else url.searchParams.set("c", id);
    history.replaceState(null, "", url);
    // If the list is scrolled, bring the top of the new selection into view.
    const top = (content.current?.getBoundingClientRect().top ?? 0) + scrollY - 64;
    if (scrollY > top) scrollTo({ top });
  }
  /** Reset the category without touching the search (used while typing). */
  function chooseCatQuiet(id: string) {
    setCat(id);
    const url = new URL(location.href);
    url.searchParams.delete("c");
    history.replaceState(null, "", url);
  }
  function chooseView(v: View) {
    setView(v);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* ignore */ }
  }

  const onCopy = useCallback(async (code: string) => {
    if (!(await copyText(code))) return;
    setCopied(code);
    setToast(translate(lang, "sym.copied", { code }));
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setCopied(null); setToast(""); }, 1600);
  }, [lang]);

  const sections = useMemo(() => {
    const term = query.trim();
    // Search always covers every category; a category only narrows the browse view.
    const pool = term || cat === "all" ? SYMBOL_CATEGORIES : SYMBOL_CATEGORIES.filter((c) => c.id === cat);
    if (!term) return pool.map((c) => ({ id: c.id, title: t(c.key), count: c.items.length, items: c.items }));
    const hits = searchSymbols(pool.flatMap((c) => c.items), term);
    // Category names match too, in the current language or English: "greek", "希腊", "chimie"…
    const lower = term.toLowerCase();
    const lowerWithoutSymbol = lower.replace(/\b(symbols?|symboles?|s[ií]mbolos?|simboli)\b/gi, "").trim();
    if (lower.length >= 3 || (/[^\x00-\x7f]/.test(lower) && lower.length >= 2)) {
      const seen = new Set(hits.map((h) => h.latex));
      for (const c of pool) {
        const catLocal = t(c.key).toLowerCase();
        const catEn = translate("en", c.key).toLowerCase();
        const matchesCat =
          catLocal.includes(lower) ||
          catEn.includes(lower) ||
          (lowerWithoutSymbol.length >= 2 && (catLocal.includes(lowerWithoutSymbol) || catEn.includes(lowerWithoutSymbol)));
        if (!matchesCat) continue;
        for (const s of c.items) if (!seen.has(s.latex)) { seen.add(s.latex); hits.push(s); }
      }
    }
    // Names match in the current language too ("Integral", "Wurzel", "根号"…).
    if (lang !== "en" && lower.length >= 2) {
      const seen = new Set(hits.map((h) => h.latex));
      for (const c of pool) for (const s of c.items)
        if (!seen.has(s.latex) && tc(lang, s.name).toLowerCase().includes(lower)) { seen.add(s.latex); hits.push(s); }
    }
    return [{ id: "results", title: t("sym.results", { n: hits.length }), count: undefined, items: hits }];
  }, [query, cat, t, lang]);

  const catButton = (id: string, label: string, count: number, chip: boolean) => {
    const active = cat === id;
    return chip ? (
      <button key={id} type="button" className="chip !h-7 shrink-0 whitespace-nowrap !px-3 !text-[13px]" aria-pressed={active} onClick={() => chooseCat(id)}>
        {label}
      </button>
    ) : (
      <li key={id}>
        <button
          type="button"
          aria-current={active ? "true" : undefined}
          onClick={() => chooseCat(id)}
          className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-[14px] transition-colors hover:bg-hairline-soft hover:text-ink aria-[current=true]:bg-hairline-soft aria-[current=true]:font-medium aria-[current=true]:text-ink"
        >
          <span className="min-w-0 truncate">{label}</span>
          <span className="font-mono text-[11px] text-mute">{count}</span>
        </button>
      </li>
    );
  };

  const empty = sections.length === 1 && sections[0].items.length === 0;

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-10 sm:px-6">
      <div className="mt-6 lg:grid lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-8">
        <aside className="hidden lg:block">
          <nav aria-label={t("sym.categories")} className="no-scrollbar sticky top-[73px] max-h-[calc(100dvh-89px)] overflow-y-auto pb-4 pt-3">
            <p className="eyebrow mb-2 px-2">{t("sym.categories")}</p>
            <ul className="space-y-px">
              {catButton("all", t("sym.all"), TOTAL, false)}
              {SYMBOL_CATEGORIES.map((c) => catButton(c.id, t(c.key), c.items.length, false))}
            </ul>
          </nav>
        </aside>

        <div ref={content} className="min-w-0">
          <div className="sticky top-[57px] z-20 -mx-4 bg-canvas/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <svg viewBox="0 0 16 16" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.25" /><path d="m10.25 10.25 3.25 3.25" /></svg>
                <input
                  ref={search}
                  type="search"
                  className="input h-9 w-full !pl-8"
                  placeholder={t("sym.searchPh")}
                  aria-label={t("sym.searchAria")}
                  value={q}
                  onChange={(e) => { setQ(e.target.value); if (cat !== "all") chooseCatQuiet("all"); }}
                  onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }}
                />
              </div>
              <div role="radiogroup" aria-label={t("sym.view")} className="inline-flex h-9 shrink-0 rounded-sm border border-hairline bg-elevated p-0.5">
                {(["grid", "list"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={view === v}
                    aria-label={t(v === "grid" ? "sym.viewGrid" : "sym.viewList")}
                    title={t(v === "grid" ? "sym.viewGrid" : "sym.viewList")}
                    onClick={() => chooseView(v)}
                    className="grid w-8 place-items-center rounded-[4px] text-mute transition-colors hover:text-ink aria-checked:bg-hairline-soft aria-checked:text-ink"
                  >
                    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {v === "grid"
                        ? <><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" /><rect x="9" y="9" width="4.5" height="4.5" rx="1" /></>
                        : <path d="M2.75 4h1M6 4h7.25M2.75 8h1M6 8h7.25M2.75 12h1M6 12h7.25" />}
                    </svg>
                  </button>
                ))}
              </div>
            </div>
            {/* Mobile / tablet: categories as a scrolling chip row. */}
            <div className="no-scrollbar -mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden">
              {catButton("all", t("sym.all"), TOTAL, true)}
              {SYMBOL_CATEGORIES.map((c) => catButton(c.id, t(c.key), c.items.length, true))}
            </div>
          </div>

          {empty ? (
            <div className="card mt-3 grid place-items-center gap-3 px-6 py-14 text-center">
              <p className="text-ink">{t("sym.none", { q: query.trim() })}</p>
              <button type="button" className="btn" onClick={() => { setQ(""); search.current?.focus(); }}>{t("sym.clear")}</button>
            </div>
          ) : (
            sections.map((s) => <Section key={s.id} title={s.title} count={s.count} items={s.items} view={view} copied={copied} onCopy={onCopy} t={t} />)
          )}
        </div>
      </div>

      <div role="status" aria-live="polite" className={`pointer-events-none fixed bottom-6 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 truncate rounded-full bg-ink px-4 py-2 font-mono text-[13px] text-on-ink transition-opacity ${toast ? "opacity-100" : "opacity-0"}`}>{toast}</div>
    </div>
  );
}
