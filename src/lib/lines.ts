/**
 * Multi-line equation structure: read a LaTeX string as a list of lines, and write
 * lines back out with a given alignment. Only the *top level* of the equation is
 * touched — matrices, cases, fractions… inside a line are left exactly as they are.
 *
 *   left      \begin{aligned} &a \\ &b \end{aligned}
 *   center    \begin{gathered} a \\ b \end{gathered}
 *   right     \begin{aligned} a \\ b \end{aligned}
 *   relation  \begin{aligned} x &= a \\ &= b \end{aligned}   (lines up the = signs)
 */

export type Align = "left" | "center" | "right" | "relation";

/** Extra space between lines, as the optional argument of `\\`. */
export const GAPS = { normal: "", relaxed: "[0.5em]", loose: "[1em]" } as const;
export type Gap = keyof typeof GAPS;

export interface Lines {
  /** Each line's content with the alignment markers (`&`) removed. */
  rows: string[];
  /** "custom" = an aligned block with several alignment points per line (alignat-style). */
  align: Align | "custom";
  gap: Gap;
  /** Wrapped in `\left\{ … \right.` (system of equations). */
  brace: boolean;
}

interface Row { cells: string[]; gap: string }

const CMD = /\\([a-zA-Z]+)|\\([^a-zA-Z])/y;
const GAP_ARG = /\s*(\[[^\]]*\])/y;

/** Split at top-level `\\` (lines) and `&` (cells). Braces and \begin…\end nest. */
function splitRows(s: string): Row[] {
  const rows: Row[] = [];
  let cells: string[] = [];
  let depth = 0, from = 0, i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "\\") {
      CMD.lastIndex = i;
      const m = CMD.exec(s);
      if (!m) { i++; continue; }
      if (m[1] === "begin") depth++;
      else if (m[1] === "end") depth--;
      else if (m[2] === "\\" && depth === 0) {
        cells.push(s.slice(from, i));
        let j = i + 2;
        GAP_ARG.lastIndex = j;
        const g = GAP_ARG.exec(s);
        if (g) j += g[0].length;
        rows.push({ cells, gap: g ? g[1] : "" });
        cells = [];
        from = i = j;
        continue;
      }
      i += m[0].length;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === "&" && depth === 0) { cells.push(s.slice(from, i)); from = i + 1; }
    i++;
  }
  cells.push(s.slice(from));
  rows.push({ cells, gap: "" });
  return rows;
}

/** True when braces and environments in `s` are balanced (so a wrapper really wraps it all). */
function balanced(s: string): boolean {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") {
      CMD.lastIndex = i;
      const m = CMD.exec(s);
      if (!m) continue;
      if (m[1] === "begin") depth++;
      else if (m[1] === "end") depth--;
      i += m[0].length - 1;
    } else if (c === "{") depth++;
    else if (c === "}") depth--;
    if (depth < 0) return false;
  }
  return depth === 0;
}

const ALIGNED_ENVS = new Set(["aligned", "align", "align*", "split", "flalign", "flalign*"]);
const ENV_RE = /^\\begin\{(aligned|gathered|align\*?|gather\*?|split|flalign\*?)\}([\s\S]*)\\end\{\1\}$/;

function unwrap(latex: string) {
  let s = latex.trim();
  let brace = false;
  const b = /^\\left\s*\\\{([\s\S]*)\\right\s*\.$/.exec(s);
  if (b && balanced(b[1])) { brace = true; s = b[1].trim(); }
  let env: string | null = null;
  let body = s;
  const e = ENV_RE.exec(s);
  if (e && balanced(e[2])) { env = e[1]; body = e[2]; }
  else {
    const d = /^\\displaylines\s*\{([\s\S]*)\}$/.exec(s);
    if (d && balanced(d[1])) { env = "displaylines"; body = d[1]; }
  }
  return { brace, env, body };
}

const rowText = (r: Row) => r.cells.map((c) => c.trim()).filter(Boolean).join(" ");

function gapOf(raw: string): Gap {
  const v = raw.replace(/\s+/g, "");
  if (!v) return "normal";
  const n = parseFloat(v.slice(1));
  return Number.isFinite(n) && n >= 0.8 ? "loose" : n > 0 ? "relaxed" : "normal";
}

export function parseLines(latex: string): Lines {
  const { brace, env, body } = unwrap(latex);
  const rows = splitRows(body);
  const gap = gapOf(rows[0]?.gap ?? "");
  let align: Lines["align"] = "center";
  if (env && ALIGNED_ENVS.has(env)) {
    const contentRows = rows.filter((r) => r.cells.some((c) => c.trim()));
    if (contentRows.length === 0) align = "center";
    else if (contentRows.some((r) => r.cells.length > 2)) align = "custom";
    else if (contentRows.every((r) => r.cells.length === 2 && !r.cells[0].trim())) align = "left";
    else if (contentRows.every((r) => r.cells.length === 1 || !r.cells[1].trim())) align = "right";
    else align = "relation";
  }
  return { rows: rows.map(rowText), align, gap, brace };
}

const REL_CMDS = new Set([
  "le", "leq", "ge", "geq", "ne", "neq", "lt", "gt", "approx", "equiv", "sim", "simeq", "cong", "propto",
  "to", "rightarrow", "Rightarrow", "longrightarrow", "Longrightarrow", "implies", "iff", "Leftrightarrow",
  "leftrightarrow", "mapsto", "in", "notin", "subset", "subseteq", "supset", "supseteq", "ll", "gg",
  "leqslant", "geqslant", "coloneqq", "doteq", "prec", "succ", "preceq", "succeq", "parallel", "perp",
]);
const DELIM_CMDS = /^(left|right|middle|[bB]igg?[lrm]?)$/;

/** Index of the first top-level relation symbol (=, <, ≤, →, ∈ …) in a line, or -1. */
export function relationIndex(s: string): number {
  let depth = 0;
  let afterDelim = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") {
      CMD.lastIndex = i;
      const m = CMD.exec(s);
      if (!m) continue;
      if (m[1] === "begin") depth++;
      else if (m[1] === "end") depth--;
      else if (depth === 0 && m[1] && REL_CMDS.has(m[1]) && !afterDelim) return i;
      afterDelim = !!m[1] && DELIM_CMDS.test(m[1]);
      i += m[0].length - 1;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (depth === 0 && !afterDelim && (c === "=" || c === "<" || c === ">")) return i;
    if (!/\s/.test(c)) afterDelim = false;
  }
  return -1;
}

function alignRow(row: string, align: Align, ignore: string): string {
  if (!row.trim()) return "";
  if (align === "left") return `&${row}`;
  if (align !== "relation") return row;
  const k = relationIndex(row);
  if (k < 0) return `&${row}`;
  const before = row.slice(0, k).trim();
  // A line that starts with the relation ("= …") continues the one above.
  if (!before.split(ignore).join("").trim()) return `&${before}${row.slice(k)}`;
  return `${before} &${row.slice(k)}`;
}

/**
 * Write lines back out. One line is returned as-is (nothing to align).
 * `ignore` is a marker string that should not count as content when deciding
 * whether a line starts with its relation symbol.
 */
export function buildLines(rows: string[], align: Align, gap: Gap = "normal", brace = false, ignore = "\u0000"): string {
  if (rows.length < 2) {
    const one = rows[0] ?? "";
    return brace && one.trim() ? `\\left\\{${one}\\right.` : one;
  }
  const env = align === "center" ? "gathered" : "aligned";
  const sep = ` \\\\${GAPS[gap]}\n`;
  const body = rows.map((r) => `  ${alignRow(r.trim(), align, ignore)}`.trimEnd()).join(sep);
  const out = `\\begin{${env}}\n${body}\n\\end{${env}}`;
  return brace ? `\\left\\{${out}\\right.` : out;
}

/**
 * Whitespace-only pretty print: put each top-level line of a multi-line block on its
 * own source line so the code pane mirrors the rendered layout. Never changes cells.
 */
export function formatLines(latex: string): string {
  const { brace, env, body } = unwrap(latex);
  if (!env) return latex;
  const rows = splitRows(body);
  if (rows.length < 2) return latex;
  const lines = rows.map((r, i) => {
    const cells = r.cells.map((c) => c.trim()).join(" &").trim();
    return `  ${cells}${i < rows.length - 1 ? ` \\\\${r.gap}` : ""}`.trimEnd();
  });
  const inner = env === "displaylines"
    ? `\\displaylines{\n${lines.join("\n")}\n}`
    : `\\begin{${env}}\n${lines.join("\n")}\n\\end{${env}}`;
  return brace ? `\\left\\{${inner}\\right.` : inner;
}

/** Is the content only empty structure (empty lines/cells) with nothing visible? */
export function isEmptyStructure(latex: string): boolean {
  return !latex
    .replace(/\\(begin|end)\{[^}]*\}/g, "")
    .replace(/\\displaylines|\\left\\\{|\\right\.|\\\\(\[[^\]]*\])?|\\placeholder(\[[^\]]*\])?\{\}|[&{}\s]/g, "");
}

/** Position of `needle` at the top level of `s` (not inside braces/environments), or -1. */
export function topLevelIndexOf(s: string, needle: string): number {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (depth === 0 && s.startsWith(needle, i)) return i;
    const c = s[i];
    if (c === "\\") {
      CMD.lastIndex = i;
      const m = CMD.exec(s);
      if (!m) continue;
      if (m[1] === "begin") depth++;
      else if (m[1] === "end") depth--;
      i += m[0].length - 1;
    } else if (c === "{") depth++;
    else if (c === "}") depth--;
  }
  return -1;
}
