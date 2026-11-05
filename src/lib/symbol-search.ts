import type { Sym } from "./symbols";

/**
 * Ranked symbol search.
 *
 * The old filter was a plain substring test over the name and the LaTeX source, so
 * "pi" matched "ca·pi·tal sigma", "·pi·ecewise", "preci·pi·tate" and every template
 * that merely *contains* \pi (circle area, circumference…). Here we match whole
 * words / whole commands, allow prefix matches only once the query is long enough
 * to be meaningful, and sort by relevance.
 */

/** the command the symbol *starts* with: \pi in "\pi(x)", but nothing in "A = \pi r^2" */
const LEADING_COMMAND = /^\\([a-zA-Z]+)/;

function wordsOf(s: string) {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function scoreWord(q: string, raw: string, sym: Sym, words: string[], loose: boolean): number {
  const latex = sym.latex.trim();
  const lead = latex.match(LEADING_COMMAND)?.[1] ?? "";
  const leadLower = lead.toLowerCase();
  const isBareCommand = latex === `\\${lead}`;
  const allowPrefix = loose || q.length >= 3;

  if (isBareCommand && leadLower === q) return lead === raw ? 100 : 96; // \pi for "pi", \Pi for "Pi"
  if (sym.name.toLowerCase() === q) return 92;
  if (leadLower === q) return 86; // \sqrt{x}, \frac{a}{b}, \pi(x)
  if (words.includes(q)) return 82;
  if (isBareCommand && leadLower === `var${q}`) return 72; // \varpi, \varPi
  if (allowPrefix && words.some((w) => w.startsWith(q))) return 50;
  if (allowPrefix && leadLower.startsWith(q)) return 46;
  return 0;
}

export function searchSymbols(all: Sym[], query: string, loose = false): Sym[] {
  const raw = query.trim().replace(/^\\/, "");
  if (!raw) return [];
  const rawTerms = raw.split(/\s+/);
  const terms = rawTerms.map((t) => t.toLowerCase().replace(/^\\/, ""));
  const phrase = terms.join(" ");

  const scored: { s: Sym; score: number; i: number }[] = [];
  all.forEach((s, i) => {
    const words = wordsOf(s.name);
    let score: number;
    if (terms.length > 1 && s.name.toLowerCase().includes(phrase)) {
      score = 90;
    } else {
      // every query word has to match something; rank by the weakest match
      score = Infinity;
      for (let k = 0; k < terms.length && score > 0; k++) {
        score = Math.min(score, scoreWord(terms[k], rawTerms[k].replace(/^\\/, ""), s, words, loose));
      }
    }
    if (score > 0) scored.push({ s, score, i });
  });

  // 1–2 letter queries only match exactly ("pi" ≠ "piecewise"); if that finds nothing
  // (e.g. "al" while typing "alpha"), fall back to prefix matches.
  if (!scored.length && !loose) return searchSymbols(all, query, true);
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  // The same LaTeX can appear in more than one group; show it once.
  const seen = new Set<string>();
  return scored.filter(({ s }) => !seen.has(s.latex) && seen.add(s.latex)).map(({ s }) => s);
}
