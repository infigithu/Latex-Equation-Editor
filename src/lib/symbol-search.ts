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

/**
 * Internal search keywords and synonyms by LaTeX command to improve discoverability
 * and SEO (e.g. "there exists", "belongs to", "real numbers", "summation") without
 * modifying visible page content or symbol names.
 */
const KEYWORDS_BY_LATEX: Record<string, string[]> = {
  "\\exists": ["there exists", "existential quantifier", "exists"],
  "\\nexists": ["there does not exist", "not exists"],
  "\\forall": ["for all", "for each", "universal quantifier"],
  "\\in": ["belongs to", "is in", "element of", "member of"],
  "\\notin": ["not in", "not element of", "does not belong to"],
  "\\subset": ["proper subset", "is subset of"],
  "\\subseteq": ["subset or equal"],
  "\\neq": ["not equal", "unequal", "not equals", "is not equal to"],
  "\\leq": ["less than or equal to", "at most"],
  "\\geq": ["greater than or equal to", "at least"],
  "\\times": ["times", "multiplication", "multiply", "cross product"],
  "\\div": ["division", "divide", "divided by"],
  "\\pm": ["plus minus", "plus or minus"],
  "\\mp": ["minus plus", "minus or plus"],
  "\\approx": ["approximately equal", "almost equal", "approx"],
  "\\equiv": ["equivalent", "identity", "congruence", "congruent to"],
  "\\infty": ["infinity", "infinite", "lemniscate"],
  "\\emptyset": ["null set", "void set", "empty set"],
  "\\cup": ["union"],
  "\\cap": ["intersection"],
  "\\land": ["logical and", "conjunction"],
  "\\lor": ["logical or", "disjunction"],
  "\\neg": ["logical not", "negation"],
  "\\implies": ["implies", "if then"],
  "\\iff": ["if and only if", "iff"],
  "\\sum_{i=1}^{n}": ["summation", "sigma sum"],
  "\\prod_{i=1}^{n}": ["product", "pi product"],
  "\\int_{a}^{b}": ["integral", "integration"],
  "\\partial": ["partial derivative", "del"],
  "\\nabla": ["gradient", "del", "divergence", "curl"],
  "\\to": ["right arrow", "approaches", "tends to"],
  "\\perp": ["perpendicular", "orthogonal"],
  "\\parallel": ["parallel"],
  "\\mathbb{R}": ["real numbers"],
  "\\mathbb{N}": ["natural numbers"],
  "\\mathbb{Z}": ["integers"],
  "\\mathbb{Q}": ["rational numbers"],
  "\\mathbb{C}": ["complex numbers"],
};

function wordsOf(s: string) {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function allWordsOf(sym: Sym) {
  const words = wordsOf(sym.name);
  const extra = KEYWORDS_BY_LATEX[sym.latex.trim()] ?? [];
  for (const phrase of extra) {
    for (const w of wordsOf(phrase)) {
      if (!words.includes(w)) words.push(w);
    }
  }
  return words;
}

function scoreWord(q: string, raw: string, sym: Sym, words: string[], loose: boolean): number {
  const latex = sym.latex.trim();
  const lead = latex.match(LEADING_COMMAND)?.[1] ?? "";
  const leadLower = lead.toLowerCase();
  const isBareCommand = latex === `\\${lead}`;
  const allowPrefix = loose || q.length >= 3;

  if (isBareCommand && leadLower === q) return lead === raw ? 100 : 96; // \pi for "pi", \Pi for "Pi"
  if (sym.name.toLowerCase() === q) return 92;
  const extra = KEYWORDS_BY_LATEX[latex] ?? [];
  if (extra.some((p) => p.toLowerCase() === q)) return 92;
  if (leadLower === q) return 86; // \sqrt{x}, \frac{a}{b}, \pi(x)
  if (words.includes(q)) return 82;
  if (isBareCommand && leadLower === `var${q}`) return 72; // \varpi, \varPi
  if (allowPrefix && words.some((w) => w.startsWith(q))) return 50;
  if (allowPrefix && leadLower.startsWith(q)) return 46;
  return 0;
}

/** Words indicating "symbol" across common query variations */
const SYMBOL_WORD_RE = /^(symbols?|symboles?|s[ií]mbolos?|simboli)$/i;

function scoreTerms(terms: string[], rawTerms: string[], phrase: string, sym: Sym, words: string[], loose: boolean): number {
  const latex = sym.latex.trim();
  const extra = KEYWORDS_BY_LATEX[latex] ?? [];
  if (terms.length > 1) {
    if (sym.name.toLowerCase().includes(phrase) || extra.some((p) => p.toLowerCase().includes(phrase))) {
      return 90;
    }
  }
  let score = Infinity;
  for (let k = 0; k < terms.length && score > 0; k++) {
    score = Math.min(score, scoreWord(terms[k], rawTerms[k].replace(/^\\/, ""), sym, words, loose));
  }
  return score === Infinity ? 0 : score;
}

export function searchSymbols(all: Sym[], query: string, loose = false): Sym[] {
  const raw = query.trim().replace(/^\\/, "");
  if (!raw) return [];
  const rawTerms = raw.split(/\s+/).filter(Boolean);
  const terms = rawTerms.map((t) => t.toLowerCase().replace(/^\\/, ""));
  const phrase = terms.join(" ");

  // Handle queries containing "symbol" (e.g. "for all symbol", "pi symbol", "symbol for all")
  // so queries with or without "symbol" both find relevant symbols with high rank.
  const rawTermsWithoutSymbol: string[] = [];
  const termsWithoutSymbol: string[] = [];
  for (let k = 0; k < terms.length; k++) {
    if (!SYMBOL_WORD_RE.test(terms[k])) {
      termsWithoutSymbol.push(terms[k]);
      rawTermsWithoutSymbol.push(rawTerms[k]);
    }
  }
  const phraseWithoutSymbol = termsWithoutSymbol.join(" ");
  const hasModifier = termsWithoutSymbol.length > 0 && termsWithoutSymbol.length < terms.length;

  const scored: { s: Sym; score: number; i: number }[] = [];
  all.forEach((s, i) => {
    const words = allWordsOf(s);
    const directScore = scoreTerms(terms, rawTerms, phrase, s, words, loose);
    const strippedScore = hasModifier
      ? scoreTerms(termsWithoutSymbol, rawTermsWithoutSymbol, phraseWithoutSymbol, s, words, loose)
      : 0;

    const score = Math.max(directScore, strippedScore);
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
