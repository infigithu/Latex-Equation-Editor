import katex from "katex";
import "katex/contrib/mhchem";
import "katex/dist/katex.min.css";

export interface RenderResult {
  html: string;
  error: string | null;
  position: number | null;
}

/**
 * Commands MathLive can emit (or that users paste from MathLive-based tools) that
 * KaTeX does not know. Without these the preview shows "Undefined control sequence".
 * User macros are applied on top, so they can still override any of these.
 */
const COMPAT_MACROS: Record<string, string> = {
  "\\differentialD": "\\mathrm{d}",
  "\\capitalDifferentialD": "\\mathrm{D}",
  "\\exponentialE": "\\mathrm{e}",
  "\\imaginaryI": "\\mathrm{i}",
  "\\imaginaryJ": "\\mathrm{j}",
  "\\placeholder": "\\square",
  "\\displaylines": "\\begin{gathered}#1\\end{gathered}",
};

const withCompat = (macros: Record<string, string>) => ({ ...COMPAT_MACROS, ...macros });

export function renderLatex(
  latex: string,
  macros: Record<string, string> = {},
  displayMode = true,
): RenderResult {
  try {
    const html = katex.renderToString(latex, {
      displayMode,
      throwOnError: true,
      macros: withCompat(macros),
      strict: "ignore",
      output: "htmlAndMathml",
    });
    return { html, error: null, position: null };
  } catch (e: any) {
    const msg = String(e?.message ?? e).replace(/^KaTeX parse error:\s*/, "");
    return { html: "", error: msg, position: typeof e?.position === "number" ? e.position : null };
  }
}

const symbolCache = new Map<string, string>();
/** Memoised inline render for palette tiles (display-mode fallback) — these never change, so render each once per session. */
export function renderSymbol(latex: string): string {
  let html = symbolCache.get(latex);
  if (html === undefined) {
    const r = renderLatex(latex, {}, false);
    // Display-only environments (split, CD, \tag…) can't render inline: retry in display mode.
    html = r.error ? renderLatex(latex, {}, true).html : r.html;
    symbolCache.set(latex, html);
  }
  return html;
}

export function toMathML(latex: string, macros: Record<string, string> = {}): string {
  const out = katex.renderToString(latex, { output: "mathml", displayMode: true, macros: withCompat(macros), strict: "ignore" });
  const m = out.match(/<math[\s\S]*<\/math>/);
  return m ? m[0].replace(/<annotation[\s\S]*?<\/annotation>/, "") : out;
}

export function toHTML(latex: string, macros: Record<string, string> = {}): string {
  return katex.renderToString(latex, { output: "html", displayMode: true, macros: withCompat(macros), strict: "ignore" });
}
