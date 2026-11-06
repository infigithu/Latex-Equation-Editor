import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MathfieldElement } from "mathlive";
import { LANGS } from "../../lib/i18n";
import { useT } from "../../lib/useT";
import { tc } from "../../lib/i18n-content";
import { renderSymbol } from "../../lib/render";
import { KEYBOARD_LAYOUTS } from "../../lib/keyboard-layouts";
import { buildLines, formatLines, isEmptyStructure, parseLines, topLevelIndexOf, type Align, type Gap } from "../../lib/lines";

MathfieldElement.fontsDirectory = "/mathlive-fonts";
MathfieldElement.soundsDirectory = null;

interface Props {
  value: string;
  onChange: (v: string) => void;
}

type Mode = "math" | "text" | "latex";

/**
 * Read the mathfield as KaTeX-friendly LaTeX:
 * - "latex-expanded" turns MathLive-only commands (\differentialD, \exponentialE…) into
 *   standard ones (\mathrm{d}, \mathrm{e}…), otherwise typing "dx" breaks the preview.
 * - empty \placeholder{} slots (left by "/", "sqrt", new matrix rows…) are dropped; KaTeX
 *   doesn't know \placeholder and the code pane shouldn't be littered with them.
 */
function rawLatex(mf: MathfieldElement) {
  return mf.getValue("latex-expanded").replace(/\\placeholder(?:\[[^\]]*\])?\{\}/g, "");
}
// ---------------------------------------------------------------------------
// Lines
//
// The visual editor always edits a *single-column* block (\begin{gathered} a \\ b \end{gathered}):
// one cell per line, so a new line is exactly one empty line, never a row of empty boxes.
// Alignment is applied on the way out (see `exportLatex`) and removed on the way in
// (see `toEditModel`), so it never gets in the way of typing.
// ---------------------------------------------------------------------------

/** Throwaway atoms dropped into the field to find out where a position sits in the line structure. */
const MARK = "\\maltese";
const MARK_END = "\\bigstar";
const PREF_KEY = "lee:align";
const ON_KEY = "lee:alignOn";
type LinePref = { align: Align; gap: Gap };
const DEFAULT_PREF: LinePref = { align: "relation", gap: "normal" };
function loadPref(): LinePref {
  try {
    const p = JSON.parse(localStorage.getItem(PREF_KEY) ?? "null");
    if (p && typeof p === "object") return { ...DEFAULT_PREF, ...p };
  } catch { /* ignore */ }
  return DEFAULT_PREF;
}
function loadAlignOn(): boolean {
  try { return localStorage.getItem(ON_KEY) !== "0"; } catch { return true; }
}

/** Alignment settings used when writing lines out. */
interface LineStyle { align: Align; gap: Gap; brace: boolean }

/** Aligned environments are left alone (native MathLive rows) when alignment is off. */
const NATIVE_ALIGNED = /^\s*(\\left\s*\\\{\s*)?\\begin\{(aligned|align\*?|split|flalign\*?|alignat\*?)\}/;

/** What the visual editor shows for a LaTeX string. */
function toEditModel(latex: string, on: boolean, style: LineStyle, pref: LinePref): string {
  if (!on) return latex;
  const d = parseLines(latex);
  if (d.rows.length < 2) {
    style.align = pref.align; style.gap = pref.gap; style.brace = false;
    return d.brace ? d.rows[0] : latex;
  }
  style.align = d.align === "custom" ? pref.align : d.align;
  style.gap = d.gap;
  style.brace = d.brace;
  return buildLines(d.rows, "center");
}

/** What the rest of the app gets for the visual editor's content. */
function exportLatex(mf: MathfieldElement, on: boolean, style: LineStyle): string {
  const raw = rawLatex(mf);
  if (!on) return formatLines(raw);
  const d = parseLines(raw);
  if (d.rows.length < 2) { style.brace = false; return raw; }
  return buildLines(d.rows, style.align, style.gap, style.brace);
}

/** Cursor offset of the marker atom (and the marker removed). */
function caretToMarker(mf: MathfieldElement, mark = MARK): boolean {
  const last = mf.lastOffset;
  for (let p = 1; p <= last; p++) {
    if (mf.getValue(p - 1, p) === mark) {
      mf.selection = { ranges: [[p - 1, p]] } as any;
      mf.executeCommand("deleteBackward");
      mf.focus({ preventScroll: true } as any);
      return true;
    }
  }
  return false;
}

/** Index of the line holding `mark` at the top level, or -1 (inside a fraction, root, matrix…). */
const lineOf = (rows: string[], mark: string) => rows.findIndex((r) => topLevelIndexOf(r, mark) >= 0);

/** Rewrite the field's lines and put the caret where `MARK` is. */
function writeRows(mf: MathfieldElement, rows: string[]) {
  mf.setValue(buildLines(rows, "center", "normal", false, MARK), { silenceNotifications: true });
  if (!caretToMarker(mf)) mf.executeCommand("moveToMathfieldEnd");
}

/** Drop `mark` at `pos`, read the structure with it, and leave the field as it was. */
function withMarkers(mf: MathfieldElement, marks: [number, string][]) {
  const original = mf.value;
  const sel = mf.selection;
  // Right-most first so earlier offsets stay valid.
  for (const [pos, mark] of [...marks].sort((a, b) => b[0] - a[0])) {
    mf.position = pos;
    mf.insert(mark, { silenceNotifications: true });
  }
  const marked = rawLatex(mf);
  const restore = () => {
    mf.setValue(original, { silenceNotifications: true });
    try { mf.selection = sel; } catch { /* ignore */ }
  };
  return { marked, restore };
}

/** Are we at the very start of a line (or of any group)? The first atom of a cell has no LaTeX. */
const atCellStart = (mf: MathfieldElement, p = mf.position) => p > 0 && mf.getValue(p - 1, p) === "";
const atCellEnd = (mf: MathfieldElement, p = mf.position) => p < mf.lastOffset && mf.getValue(p, p + 1) === "";

/**
 * Enter: split the current line at the caret and continue on a new one.
 * Returns false when nothing was done.
 */
function newLine(mf: MathfieldElement): boolean {
  // Plain MathLive rows (aligned blocks written by hand, with alignment off).
  if (NATIVE_ALIGNED.test(rawLatex(mf))) {
    const before = mf.value;
    mf.executeCommand("addRowAfter");
    return mf.value !== before;
  }
  const pos = mf.position;
  const { marked, restore } = withMarkers(mf, [[pos, MARK]]);
  const doc = parseLines(marked);
  const at = doc.align === "custom" ? -1 : lineOf(doc.rows, MARK);
  if (at >= 0) {
    const r = doc.rows[at];
    const k = topLevelIndexOf(r, MARK);
    // MARK stays at the start of the new line.
    writeRows(mf, [...doc.rows.slice(0, at), r.slice(0, k).trim(), r.slice(k).trim(), ...doc.rows.slice(at + 1)]);
    return true;
  }
  restore();
  // Inside a fraction, root, matrix… the line can't be split there.
  const before = mf.value;
  mf.executeCommand("addRowAfter");
  if (mf.value !== before) return true;
  // Otherwise start the new line after everything.
  writeRows(mf, [...parseLines(rawLatex(mf)).rows, MARK]);
  return true;
}

/**
 * Backspace / Delete across a line break, or over a selection spanning several lines.
 * Returns true when handled (the caller then suppresses the default action).
 */
function deleteAcrossLines(mf: MathfieldElement, key: "Backspace" | "Delete"): boolean {
  const r = mf.selection.ranges;
  const lo = Math.min(...r.flat()), hi = Math.max(...r.flat());
  const collapsed = lo === hi;
  if (collapsed) {
    if (key === "Backspace" ? !atCellStart(mf, lo) : !atCellEnd(mf, lo)) return false;
    const { marked, restore } = withMarkers(mf, [[lo, MARK]]);
    const doc = parseLines(marked);
    const at = doc.align === "custom" ? -1 : lineOf(doc.rows, MARK);
    if (at < 0 || doc.rows.length < 2) { restore(); return false; }
    const rows = doc.rows.slice();
    const k = topLevelIndexOf(rows[at], MARK);
    const onlyMark = !rows[at].slice(0, k).trim() && key === "Backspace";
    const atEnd = !rows[at].slice(k + MARK.length).trim() && key === "Delete";
    if (key === "Backspace" ? at === 0 || !onlyMark : at === rows.length - 1 || !atEnd) { restore(); return false; }
    if (key === "Backspace") rows.splice(at - 1, 2, `${rows[at - 1]}${rows[at]}`);
    else rows.splice(at, 2, `${rows[at]}${rows[at + 1]}`);
    writeRows(mf, rows);
    return true;
  }
  const { marked, restore } = withMarkers(mf, [[lo, MARK], [hi, MARK_END]]);
  const doc = parseLines(marked);
  const a = doc.align === "custom" ? -1 : lineOf(doc.rows, MARK);
  const b = doc.align === "custom" ? -1 : lineOf(doc.rows, MARK_END);
  if (a < 0 || b <= a) { restore(); return false; }
  const head = doc.rows[a].slice(0, topLevelIndexOf(doc.rows[a], MARK));
  const tail = doc.rows[b].slice(topLevelIndexOf(doc.rows[b], MARK_END) + MARK_END.length);
  const rows = [...doc.rows.slice(0, a), `${head}${MARK}${tail}`, ...doc.rows.slice(b + 1)];
  // The lines in between are gone; so is anything between the two markers on their own lines.
  writeRows(mf, rows);
  return true;
}

/** True when the whole content is selected (Cmd/Ctrl + A). */
function allSelected(mf: MathfieldElement) {
  const r = mf.selection.ranges;
  return mf.lastOffset > 0 && r.length === 1 && Math.min(r[0][0], r[0][1]) <= 0 && Math.max(r[0][0], r[0][1]) >= mf.lastOffset;
}

/**
 * Keep the caret visible inside the (scrollable) editor box — and only there.
 * MathLive's own version scrolls the whole page on every keystroke, which is what made the
 * page jump while typing; the page is only moved when the caret would be off screen.
 */
function revealCaret(mf: MathfieldElement) {
  const box = mf.parentElement;
  const caret = mf.shadowRoot?.querySelector(".ML__caret, .ML__text-caret, .ML__latex-caret");
  if (!box || !caret) return;
  const c = caret.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (!c.height) return;
  if (c.bottom > b.bottom - 6) box.scrollTop += c.bottom - b.bottom + 12;
  else if (c.top < b.top + 6) box.scrollTop -= b.top - c.top + 12;
  if (c.right > b.right - 6) box.scrollLeft += c.right - b.right + 24;
  else if (c.left < b.left + 6) box.scrollLeft -= b.left - c.left + 24;
  const kb = (window as any).mathVirtualKeyboard;
  const floor = kb?.visible ? kb.boundingRect.top : window.innerHeight;
  const cr = caret.getBoundingClientRect();
  if (cr.bottom > floor - 8) window.scrollBy(0, cr.bottom - floor + 24);
  else if (cr.top < 60) window.scrollBy(0, cr.top - 120);
}

/** Keep the caret solid while keys are being pressed; it only blinks when idle. */
const CARET_CSS = `:host([data-typing]) .ML__caret::after,
:host([data-typing]) .ML__text-caret::after,
:host([data-typing]) .ML__latex-caret::after { animation: none !important; opacity: 1 !important; }`;

const NO_MODS = { alt: false, control: false, shift: false, meta: false };
type AnyItem = { id?: string; submenu?: unknown; visible?: unknown; onMenuSelect?: (...a: any[]) => void };
function findMenuItem(items: readonly unknown[], id: string): AnyItem | undefined {
  for (const raw of items) {
    const i = raw as AnyItem;
    if (i.id === id) return i;
    if (Array.isArray(i.submenu)) {
      const hit = findMenuItem(i.submenu, id);
      if (hit) return hit;
    }
  }
}
function cursorInArray(mf: MathfieldElement): boolean {
  try {
    const v = findMenuItem(mf.menuItems, "add-column-after")?.visible;
    return typeof v === "function" ? !!v(NO_MODS) : !!v;
  } catch {
    return /\\begin\{/.test(mf.value);
  }
}

// Same palettes as MathLive's built-in menu, as hex so KaTeX renders them identically.
const FOREGROUND: [string, string][] = [
  ["red", "#d7170b"], ["orange", "#fe8a2b"], ["yellow", "#ffc02b"], ["lime", "#63b215"],
  ["green", "#21ba3a"], ["teal", "#17cfcf"], ["cyan", "#13a7ec"], ["blue", "#0d80f2"],
  ["indigo", "#6633cc"], ["purple", "#a219e6"], ["magenta", "#eb4799"], ["black", "#000000"],
  ["dark grey", "#666666"], ["grey", "#a6a6a6"], ["light grey", "#d4d5d2"], ["white", "#ffffff"],
];
const BACKGROUND: [string, string][] = [
  ["red", "#fbbbb6"], ["orange", "#ffe0c2"], ["yellow", "#fff1c2"], ["lime", "#d0e8b9"],
  ["green", "#bceac4"], ["teal", "#b9f1f1"], ["cyan", "#b8e5c9"], ["blue", "#b6d9fb"],
  ["indigo", "#d1c2f0"], ["purple", "#e3baf8"], ["magenta", "#f9c8e0"], ["black", "#353535"],
  ["dark grey", "#8c8c8c"], ["grey", "#d0d0d0"], ["light grey", "#f0f0f0"], ["white", "#ffffff"],
];

/** Template tiles. `#@` wraps the current selection, `#?` is an empty slot. */
const TEMPLATES: { name: string; glyph: string; latex: string }[] = [
  { name: "Fraction", glyph: String.raw`\tfrac{a}{b}`, latex: String.raw`\frac{#@}{#?}` },
  { name: "Square root", glyph: String.raw`\sqrt{x}`, latex: String.raw`\sqrt{#@}` },
  { name: "nth root", glyph: String.raw`\sqrt[n]{x}`, latex: String.raw`\sqrt[#?]{#@}` },
  { name: "Power", glyph: String.raw`x^{n}`, latex: String.raw`#@^{#?}` },
  { name: "Subscript", glyph: String.raw`x_{i}`, latex: String.raw`#@_{#?}` },
  { name: "Absolute value", glyph: String.raw`|x|`, latex: String.raw`\left|#@\right|` },
  { name: "Parentheses", glyph: String.raw`(x)`, latex: String.raw`\left(#@\right)` },
  { name: "Binomial", glyph: String.raw`\tbinom{n}{k}`, latex: String.raw`\binom{#@}{#?}` },
  { name: "Log base", glyph: String.raw`\log_b x`, latex: String.raw`\log_{#?}{#@}` },
  { name: "Limit", glyph: String.raw`\lim_{x\to a}`, latex: String.raw`\lim_{#?\to #?}#@` },
  { name: "Derivative", glyph: String.raw`\tfrac{d}{dx}`, latex: String.raw`\frac{\mathrm{d}}{\mathrm{d}#?}#@` },
  { name: "nth derivative", glyph: String.raw`\tfrac{d^n}{dx^n}`, latex: String.raw`\frac{\mathrm{d}^{#?}}{\mathrm{d}#?^{#?}}#@` },
  { name: "Partial derivative", glyph: String.raw`\tfrac{\partial f}{\partial x}`, latex: String.raw`\frac{\partial #@}{\partial #?}` },
  { name: "Integral", glyph: String.raw`\textstyle\int_a^b`, latex: String.raw`\int_{#?}^{#?}#@\,\mathrm{d}#?` },
  { name: "Sum", glyph: String.raw`\textstyle\sum_{i}^{n}`, latex: String.raw`\sum_{#?}^{#?}#@` },
  { name: "Product", glyph: String.raw`\textstyle\prod_{i}^{n}`, latex: String.raw`\prod_{#?}^{#?}#@` },
  { name: "Cases", glyph: String.raw`\left\{\begin{smallmatrix}a\\b\end{smallmatrix}\right.`, latex: String.raw`\begin{cases}#@ & #?\\ #? & #?\end{cases}` },
  { name: "Aligned", glyph: String.raw`\begin{smallmatrix}a&=b\\&=c\end{smallmatrix}`, latex: String.raw`\begin{aligned}#@ & = #?\\ & = #?\end{aligned}` },
  { name: "Text", glyph: String.raw`\text{abc}`, latex: String.raw`\text{#@}` },
  { name: "Argument", glyph: String.raw`\arg z`, latex: String.raw`\arg(#@)` },
  { name: "Real part", glyph: String.raw`\Re z`, latex: String.raw`\Re(#@)` },
  { name: "Imaginary part", glyph: String.raw`\Im z`, latex: String.raw`\Im(#@)` },
];

const VARIANTS: { name: string; glyph: string; style: Record<string, string> }[] = [
  { name: "Blackboard", glyph: String.raw`\mathbb{R}`, style: { variant: "double-struck" } },
  { name: "Fraktur", glyph: String.raw`\mathfrak{F}`, style: { variant: "fraktur" } },
  { name: "Calligraphic", glyph: String.raw`\mathcal{C}`, style: { variant: "calligraphic" } },
  { name: "Roman (upright)", glyph: String.raw`\mathrm{x}`, style: { variantStyle: "up" } },
  { name: "Bold", glyph: String.raw`\boldsymbol{x}`, style: { variantStyle: "bold" } },
  { name: "Italic", glyph: String.raw`\mathit{x}`, style: { variantStyle: "italic" } },
];

const ACCENTS: [string, string][] = [
  ["Vector", "vec"], ["Right arrow", "overrightarrow"], ["Left arrow", "overleftarrow"], ["Dot", "dot"],
  ["Double dot", "ddot"], ["Bar", "bar"], ["Hat", "hat"], ["Tilde", "tilde"], ["Overline", "overline"],
  ["Underline", "underline"], ["Overbrace", "overbrace"], ["Underbrace", "underbrace"],
  ["Overgroup", "overgroup"], ["Undergroup", "undergroup"],
];
const DECORATIONS: [string, string][] = [["Boxed", "boxed"], ["Cancel", "cancel"], ["Back cancel", "bcancel"], ["Cross out", "xcancel"]];

const DELIMS = [
  { env: "pmatrix", glyph: "( )", id: "environment-parentheses", name: "Parentheses" },
  { env: "bmatrix", glyph: "[ ]", id: "environment-brackets", name: "Square brackets" },
  { env: "vmatrix", glyph: "| |", id: "environment-bar", name: "Bars (determinant)" },
  { env: "Bmatrix", glyph: "{ }", id: "environment-braces", name: "Braces" },
  { env: "matrix", glyph: "—", id: "environment-no-border", name: "No brackets" },
] as const;
const GRID = 6;

function Group({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={wide ? "sm:col-span-2" : undefined}>
      <h3 className="eyebrow mb-2">{title}</h3>
      {children}
    </section>
  );
}

function Tile({ glyph, label, onClick, disabled }: { glyph: string; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-10 min-w-10 place-items-center rounded-sm border border-hairline bg-elevated px-1.5 text-[14px] text-ink transition-colors hover:border-ink disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="pointer-events-none" dangerouslySetInnerHTML={{ __html: renderSymbol(glyph) }} />
    </button>
  );
}

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
);
const ALIGN_OPTIONS: { value: Align; label: "align.left" | "align.center" | "align.right" | "align.relation"; icon: ReactNode }[] = [
  { value: "left", label: "align.left", icon: icon("M2.5 4h11M2.5 8h6.5M2.5 12h9") },
  { value: "center", label: "align.center", icon: icon("M2.5 4h11M4.75 8h6.5M3.5 12h9") },
  { value: "right", label: "align.right", icon: icon("M2.5 4h11M7 8h6.5M4.5 12h9") },
  // Two lines whose "=" signs sit on the same vertical.
  { value: "relation", label: "align.relation", icon: icon("M1.5 4.75h3.5M7 3.75h2.5M7 5.75h2.5M11.25 4.75h3.25M7 10.25h2.5M7 12.25h2.5M11.25 11.25h2.25") },
];
const GAP_OPTIONS: { value: Gap; label: "align.gapNormal" | "align.gapRelaxed" | "align.gapLoose"; icon: ReactNode }[] = [
  { value: "normal", label: "align.gapNormal", icon: icon("M3 6.25h10M3 9.75h10") },
  { value: "relaxed", label: "align.gapRelaxed", icon: icon("M3 5h10M3 11h10") },
  { value: "loose", label: "align.gapLoose", icon: icon("M3 3h10M3 13h10") },
];

function Segmented<V extends string>({ label, value, options, onChange }: { label: string; value: V | null; options: { value: V; label: string; icon: ReactNode }[]; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-fit rounded-sm border border-hairline bg-elevated p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          aria-label={o.label}
          title={o.label}
          onClick={() => onChange(o.value)}
          className={`grid h-7 w-8 place-items-center rounded-[4px] transition-colors ${value === o.value ? "bg-ink text-on-ink" : "text-body hover:text-ink"}`}
        >
          {o.icon}
        </button>
      ))}
    </div>
  );
}

export default function PreviewPane({ value, onChange }: Props) {
  const { t, lang } = useT();
  const ref = useRef<HTMLElement & MathfieldElement>(null);
  const cb = useRef(onChange);
  cb.current = onChange;
  // The last LaTeX string the mathfield itself reported. Anything equal to this
  // came *from* the visual editor and must never be written back into it —
  // doing so resets the caret to the start and drops keystrokes typed in between.
  const lastEmitted = useRef<string | null>(null);
  const [kbOpen, setKbOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mode, setMode] = useState<Mode>("math");
  const [inArray, setInArray] = useState(false);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [delim, setDelim] = useState<(typeof DELIMS)[number]["env"]>("pmatrix");
  const [pref, setPref] = useState<LinePref>(loadPref);
  const prefRef = useRef(pref);
  prefRef.current = pref;
  const [alignOn, setAlignOn] = useState(loadAlignOn);
  const onRef = useRef(alignOn);
  onRef.current = alignOn;
  const styleRef = useRef<LineStyle>({ ...pref, brace: false });
  const readOut = (mf: MathfieldElement) => exportLatex(mf, onRef.current, styleRef.current);
  const loadValue = (mf: MathfieldElement, v: string) =>
    mf.setValue(toEditModel(v, onRef.current, styleRef.current, prefRef.current), { silenceNotifications: true });

  useEffect(() => {
    MathfieldElement.locale = LANGS.find((l) => l.id === lang)?.mathlive ?? "en";
  }, [lang]);

  useEffect(() => {
    const mf = ref.current!;
    mf.mathVirtualKeyboardPolicy = "manual";
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CARET_CSS);
      if (mf.shadowRoot) mf.shadowRoot.adoptedStyleSheets = [...mf.shadowRoot.adoptedStyleSheets, sheet];
    } catch { /* older browsers: caret just keeps blinking */ }

    // MathLive's own scroll-into-view moves the whole page on every keystroke.
    mf.onScrollIntoView = () => revealCaret(mf);
    let raf = 0;
    const reveal = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => revealCaret(mf)); };
    const emit = () => {
      const v = readOut(mf);
      lastEmitted.current = v;
      cb.current(v);
    };
    let busy = false; // our own multi-step edits (new line) shouldn't trigger the cleanup below
    const onInput = (e: Event) => {
      if (busy) return;
      // Deleting everything can leave empty line/cell scaffolding behind (\begin{aligned}&\\&\end{aligned}).
      // Nothing visible is left, so clear it completely.
      const type = (e as InputEvent).inputType ?? "";
      if (type.startsWith("delete") && mf.value && isEmptyStructure(rawLatex(mf))) mf.setValue("", { silenceNotifications: true });
      emit();
      reveal();
    };
    let typingTimer = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      mf.dataset.typing = "";
      clearTimeout(typingTimer);
      typingTimer = window.setTimeout(() => { delete mf.dataset.typing; }, 700);
      if (e.isComposing) return;

      // Select-all + delete / type / cut must remove *everything*, including empty lines.
      if (allSelected(mf) && mf.mode !== "latex") {
        const printable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
        if (e.key === "Backspace" || e.key === "Delete") {
          e.preventDefault();
          e.stopImmediatePropagation();
          mf.executeCommand("deleteAll");
          if (mf.value) mf.setValue("", { silenceNotifications: true });
          emit();
          return;
        }
        if (printable) {
          mf.setValue("", { silenceNotifications: true }); // the key itself is then inserted normally
          return;
        }
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "x") {
          setTimeout(() => { if (mf.value && isEmptyStructure(rawLatex(mf))) { mf.setValue("", { silenceNotifications: true }); emit(); } });
          return;
        }
      }

      if (e.altKey || e.ctrlKey || e.metaKey || mf.mode === "latex") return; // latex mode: Enter confirms a typed \command

      // Deleting across a line break (or a selection spanning lines) joins the lines.
      const del = e.key === "Backspace" || e.key === "Delete";
      const typing = e.key.length === 1;
      if (del || typing) {
        const r = mf.selection.ranges;
        const spans = r.length === 1 && r[0][0] !== r[0][1];
        if (del || spans) {
          let done = false;
          busy = true;
          try { done = deleteAcrossLines(mf, del ? (e.key as "Backspace" | "Delete") : "Backspace"); } finally { busy = false; }
          if (done) {
            // A joined selection leaves the caret at the join: typed characters go there next.
            if (del) { e.preventDefault(); e.stopImmediatePropagation(); }
            emit();
            reveal();
          }
        }
        return;
      }

      // MathLive treats Enter as "commit" and does nothing visible. Make it start a new line.
      if (e.key !== "Enter") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      busy = true;
      try { newLine(mf); } finally { busy = false; }
      mf.focus({ preventScroll: true } as any);
      emit();
      setInArray(cursorInArray(mf));
      reveal();
    };
    const onSel = () => { setInArray(cursorInArray(mf)); reveal(); };
    const onMode = () => setMode(mf.mode as Mode);
    mf.addEventListener("input", onInput);
    mf.addEventListener("keydown", onKeyDown, { capture: true });
    mf.addEventListener("selection-change", onSel);
    mf.addEventListener("mode-change", onMode);
    const kb = (window as any).mathVirtualKeyboard;
    // Same-height layers (incl. a 4-row "abc") plus calculus / sets / relations tabs.
    try { if (kb) kb.layouts = KEYBOARD_LAYOUTS; } catch { /* keep MathLive's defaults */ }
    const onVis = () => setKbOpen(!!kb?.visible);
    kb?.addEventListener?.("virtual-keyboard-toggle", onVis);
    return () => {
      mf.removeEventListener("input", onInput);
      mf.removeEventListener("keydown", onKeyDown, { capture: true });
      mf.removeEventListener("selection-change", onSel);
      mf.removeEventListener("mode-change", onMode);
      kb?.removeEventListener?.("virtual-keyboard-toggle", onVis);
      kb?.hide?.();
      cancelAnimationFrame(raf);
      clearTimeout(typingTimer);
    };
  }, []);

  // External changes (code pane, symbol palette…) are applied lazily: re-parsing
  // and laying out the whole mathfield on every keystroke in the code pane was the main
  // source of input lag on long equations. Flushed immediately when the field gets focus,
  // so it can never emit stale content.
  const pending = useRef<{ timer: number; value: string } | null>(null);
  const applyExternal = useRef((v: string) => {
    const mf = ref.current;
    if (pending.current) { clearTimeout(pending.current.timer); pending.current = null; }
    if (!mf || readOut(mf) === v) return;
    // keep the caret position instead of jumping to the start
    const pos = mf.position;
    loadValue(mf, v);
    lastEmitted.current = null;
    try { mf.position = Math.min(pos, mf.lastOffset); } catch { /* ignore */ }
  }).current;

  useEffect(() => {
    const mf = ref.current;
    if (!mf) return;
    if (value === lastEmitted.current) return; // echo of our own edit
    if (mf.hasFocus()) return applyExternal(value);
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = { value, timer: window.setTimeout(() => applyExternal(value), 120) };
  }, [value]);

  useEffect(() => {
    const mf = ref.current!;
    const flush = () => { if (pending.current) applyExternal(pending.current.value); };
    mf.addEventListener("pointerdown", flush, { capture: true });
    mf.addEventListener("focusin", flush);
    return () => {
      mf.removeEventListener("pointerdown", flush, { capture: true });
      mf.removeEventListener("focusin", flush);
      if (pending.current) clearTimeout(pending.current.timer);
    };
  }, []);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDrawer(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  function toggleKeyboard() {
    const kb = (window as any).mathVirtualKeyboard;
    if (!kb) return;
    if (kb.visible) kb.hide();
    else { ref.current?.focus(); kb.show(); }
  }

  /**
   * Run a drawer action against the mathfield, then make sure the rest of the editor
   * sees the result. Some programmatic edits (styles, environment changes) don't fire
   * an `input` event, so compare and emit by hand.
   */
  function act(fn: (mf: MathfieldElement) => void) {
    const mf = ref.current;
    if (!mf) return;
    if (pending.current) applyExternal(pending.current.value);
    mf.focus();
    fn(mf);
    const v = readOut(mf);
    if (v !== lastEmitted.current) { lastEmitted.current = v; cb.current(v); }
    setInArray(cursorInArray(mf));
  }
  const run = (cmd: Parameters<MathfieldElement["executeCommand"]>[0]) => act((mf) => mf.executeCommand(cmd));
  const insert = (latex: string) => act((mf) => mf.insert(latex, { selectionMode: "placeholder", focus: true }));
  const style = (s: Record<string, string>, toggle = true) => act((mf) => mf.applyStyle(s as any, toggle ? { operation: "toggle" } : undefined));
  const menu = (id: string) => act((mf) => findMenuItem(mf.menuItems, id)?.onMenuSelect?.());
  const insertMatrix = (r: number, c: number) => {
    const row = Array(c).fill("#?").join(" & ");
    insert(`\\begin{${delim}}${Array(r).fill(row).join("\\\\")}\\end{${delim}}`);
  };
  // Keep the caret/selection in the mathfield when pressing drawer buttons.
  const keepFocus = (e: React.PointerEvent) => e.preventDefault();

  // Alignment of multi-line equations. With a single line the choice is remembered
  // and used as soon as Enter starts a second line.
  const lines = useMemo(() => parseLines(value), [value]);
  const multi = lines.rows.length > 1;
  const curAlign: Align | null = multi ? (lines.align === "custom" ? null : lines.align) : pref.align;
  const curGap: Gap = multi ? lines.gap : pref.gap;
  function setLines(patch: { align?: Align; gap?: Gap; brace?: boolean }) {
    const next: LinePref = { align: patch.align ?? curAlign ?? pref.align, gap: patch.gap ?? curGap };
    setPref(next);
    try { localStorage.setItem(PREF_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    styleRef.current = { ...next, brace: patch.brace ?? styleRef.current.brace };
    if (multi) act(() => {}); // re-export with the new style
  }

  // Alignment on/off: the field keeps its content, only the line layout and output change.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    try { localStorage.setItem(ON_KEY, alignOn ? "1" : "0"); } catch { /* ignore */ }
    const mf = ref.current;
    if (!mf) return;
    loadValue(mf, lastEmitted.current ?? value);
    const v = readOut(mf);
    lastEmitted.current = v;
    if (v !== value) cb.current(v);
  }, [alignOn]); // eslint-disable-line react-hooks/exhaustive-deps

  const swatch = "h-6 w-6 rounded-full border-2 border-elevated ring-1 ring-hairline transition-shadow hover:ring-ink";

  return (
    <div className="relative flex flex-col">
      {/* At least --h-vis tall; grows with extra lines (up to a cap, then scrolls) so the
          line being typed and the caret are never hidden below the edge. */}
      <section className="card relative z-10 flex min-h-[200px] shrink-0 flex-col overflow-hidden transition-colors focus-within:border-ink/30 lg:min-h-(--h-vis)">
        <div className="flex items-center justify-between gap-2 border-b border-hairline py-1 pl-4 pr-1.5">
          <h2 className="eyebrow">{t("pane.visual")}</h2>
          <div className="flex items-center gap-0.5">
          <button
            type="button"
            className={`flex h-7 items-center gap-1 rounded-sm px-2 text-[12px] font-medium transition-colors hover:bg-hairline-soft hover:text-ink ${alignOn ? "bg-hairline-soft text-ink" : "text-mute"}`}
            aria-pressed={alignOn}
            title={t("align.toggleTitle")}
            onPointerDown={keepFocus}
            onClick={() => setAlignOn((o) => !o)}
          >
            {icon("M2.5 4h11M2.5 8h6.5M2.5 12h9")}
            {t("align.toggle")}
            <span className="font-mono text-[10px] uppercase">{alignOn ? t("align.on") : t("align.off")}</span>
          </button>
          <button
            type="button"
            className={`grid h-7 w-7 place-items-center rounded-sm transition-colors hover:bg-hairline-soft hover:text-ink ${drawer ? "bg-hairline-soft text-ink" : "text-mute"}`}
            aria-expanded={drawer}
            aria-controls="mf-drawer"
            aria-label={t("mf.tools")}
            title={t("mf.tools")}
            onPointerDown={keepFocus}
            onClick={() => setDrawer((d) => !d)}
          >
            <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2.75" y="3.25" width="14.5" height="13.5" rx="3" />
              <path d="M2.75 12.25h14.5" />
              <path d={drawer ? "M7.5 8.5 10 6l2.5 2.5" : "M7.5 6.5 10 9l2.5-2.5"} />
            </svg>
          </button>
          </div>
        </div>
        <div className="relative max-h-[45vh] min-h-0 flex-1 overflow-auto">
          <math-field ref={ref} aria-label={t("mf.aria")} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline px-3 py-2">
          <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-mute" aria-label={t("mf.shortcuts")}>
            {([["/", "mf.hint.fraction"], ["^", "mf.hint.power"], ["_", "mf.hint.index"], ["↵", "mf.hint.newline"]] as const).map(([k, label]) => (
              <li key={k} className="flex items-center gap-1">
                <kbd className="inline-grid h-[18px] min-w-[18px] place-items-center rounded border border-hairline bg-hairline-soft px-1 font-mono text-[11px] text-ink">{k}</kbd>
                {t(label)}
              </li>
            ))}
          </ul>
          <button type="button" className="btn shrink-0" aria-pressed={kbOpen} onClick={toggleKeyboard} title={t("mf.keyboardTitle")}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <rect x="2" y="5" width="16" height="10" rx="2" />
              <path d="M5.5 8h.01M8.5 8h.01M11.5 8h.01M14.5 8h.01M5.5 11h.01M14.5 11h.01M8 11.5h4" />
            </svg>
            {kbOpen ? t("mf.keyboardHide") : t("mf.keyboard")}
          </button>
        </div>
      </section>

      {/* Tools drawer: tucked under the card, in normal flow, so opening it pushes the
          output card down instead of covering it. */}
      <div
        id="mf-drawer"
        inert={!drawer}
        className={`relative z-0 grid shrink-0 transition-[grid-template-rows,margin] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${drawer ? "-mt-4 grid-rows-[1fr]" : "pointer-events-none mt-0 grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`rounded-b-[16px] border border-t-0 border-hairline bg-hairline-soft pt-4 transition duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${drawer ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"}`}
            onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) keepFocus(e); }}
          >
            <div className="grid max-h-[60vh] gap-x-6 gap-y-5 overflow-auto px-4 pb-5 pt-4 sm:grid-cols-2 lg:max-h-[min(38vh,400px)] 2xl:grid-cols-3">
              {/* Alignment bar: one slim row at the top of the drawer. */}
              {alignOn && <section aria-label={t("align.title")} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline pb-4 sm:col-span-2 2xl:col-span-3">
                <h3 className="eyebrow">{t("align.title")}</h3>
                <Segmented
                  label={t("align.title")}
                  value={curAlign}
                  onChange={(a) => setLines({ align: a })}
                  options={ALIGN_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
                />
                <Segmented
                  label={t("align.spacing")}
                  value={curGap}
                  onChange={(g) => setLines({ gap: g })}
                  options={GAP_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
                />
                <button
                  type="button"
                  aria-pressed={multi && lines.brace}
                  disabled={!multi}
                  title={t("align.braceTitle")}
                  onClick={() => setLines({ brace: !lines.brace })}
                  className={`flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${multi && lines.brace ? "border-ink bg-ink text-on-ink" : "border-hairline bg-elevated text-ink hover:border-ink"}`}
                >
                  <span className="font-mono text-[15px] leading-none" aria-hidden="true">{"{"}</span>
                  {t("align.brace")}
                </button>
                <p className="basis-full text-[12px] text-mute">{multi ? t("align.hintMulti") : t("align.hintSingle")}</p>
              </section>}

              <Group title={t("drawer.matrixSize")}>
                <div className="flex flex-wrap items-start gap-4">
                  <div>
                    <div className="grid w-fit grid-cols-6 gap-1" onPointerLeave={() => setHover(null)}>
                      {Array.from({ length: GRID * GRID }, (_, i) => {
                        const r = Math.floor(i / GRID) + 1;
                        const c = (i % GRID) + 1;
                        const on = hover && r <= hover[0] && c <= hover[1];
                        return (
                          <button
                            key={i}
                            type="button"
                            aria-label={t("drawer.matrixPick", { r, c })}
                            title={t("drawer.matrixPick", { r, c })}
                            onPointerEnter={() => setHover([r, c])}
                            onFocus={() => setHover([r, c])}
                            onClick={() => insertMatrix(r, c)}
                            className={`h-5 w-5 rounded-[4px] border transition-colors ${on ? "border-link bg-link-soft" : "border-hairline bg-elevated"}`}
                          />
                        );
                      })}
                    </div>
                    <p className="mt-1.5 font-mono text-[12px] text-mute" aria-live="polite">
                      {hover ? `${hover[0]} × ${hover[1]}` : t("drawer.matrixHint")}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <p className="text-[12px] text-mute">{t("drawer.borders")}</p>
                    <div className="flex flex-wrap gap-1">
                      {DELIMS.map((d) => (
                        <button
                          key={d.env}
                          type="button"
                          title={inArray ? t("drawer.appliesMatrix", { name: tc(lang, d.name) }) : tc(lang, d.name)}
                          aria-label={tc(lang, d.name)}
                          aria-pressed={delim === d.env}
                          onClick={() => { setDelim(d.env); if (inArray) menu(d.id); }}
                          className={`h-8 min-w-9 rounded-sm border px-2 font-mono text-[13px] transition-colors ${delim === d.env ? "border-ink bg-ink text-on-ink" : "border-hairline bg-elevated text-ink hover:border-ink"}`}
                        >
                          {d.glyph}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Group>

              <Group title={t("drawer.rows")}>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="btn" onClick={() => run("addRowBefore")}>{t("drawer.rowAbove")}</button>
                  <button type="button" className="btn" onClick={() => run("addRowAfter")}>{t("drawer.rowBelow")}</button>
                  <button type="button" className="btn" disabled={!inArray} onClick={() => run("addColumnBefore")}>{t("drawer.colLeft")}</button>
                  <button type="button" className="btn" disabled={!inArray} onClick={() => run("addColumnAfter")}>{t("drawer.colRight")}</button>
                  <button type="button" className="btn danger" disabled={!inArray} onClick={() => run("removeRow")}>{t("drawer.delRow")}</button>
                  <button type="button" className="btn danger" disabled={!inArray} onClick={() => run("removeColumn")}>{t("drawer.delCol")}</button>
                </div>
                {!inArray && <p className="mt-1.5 text-[12px] text-mute">{t("drawer.rowsHint")}</p>}
              </Group>

              <Group title={t("drawer.insert")} wide>
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATES.map((i) => <Tile key={i.name} glyph={i.glyph} label={tc(lang, i.name)} onClick={() => insert(i.latex)} />)}
                </div>
              </Group>

              <Group title={t("drawer.font")}>
                <div className="flex flex-wrap gap-1.5">
                  {VARIANTS.map((v) => <Tile key={v.name} glyph={v.glyph} label={tc(lang, v.name)} onClick={() => style(v.style)} />)}
                </div>
              </Group>

              <Group title={t("drawer.decoration")}>
                <div className="flex flex-wrap gap-1.5">
                  {DECORATIONS.map(([name, cmd]) => <Tile key={cmd} glyph={`\\${cmd}{x}`} label={tc(lang, name)} onClick={() => insert(`\\${cmd}{#@}`)} />)}
                </div>
              </Group>

              <Group title={t("drawer.accent")} wide>
                <div className="flex flex-wrap gap-1.5">
                  {ACCENTS.map(([name, cmd]) => <Tile key={cmd} glyph={`\\${cmd}{${/brace|group|arrow|line/.test(cmd) ? "ab" : "x"}}`} label={tc(lang, name)} onClick={() => insert(`\\${cmd}{#@}`)} />)}
                </div>
              </Group>

              <Group title={t("drawer.color")}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" className="grid h-6 w-6 place-items-center rounded-full border border-hairline bg-elevated hover:border-ink" title={t("drawer.colorDefault")} aria-label={t("drawer.colorDefault")} onClick={() => style({ color: "none" }, false)}>
                    <span className="h-3 w-3 rounded-full bg-ink" />
                  </button>
                  {FOREGROUND.map(([name, hex]) => (
                    <button key={hex} type="button" className={swatch} style={{ background: hex }} aria-label={tc(lang, name)} title={tc(lang, name)} onClick={() => style({ color: hex })} />
                  ))}
                </div>
              </Group>

              <Group title={t("drawer.background")}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" className="grid h-6 w-6 place-items-center rounded-full border border-hairline bg-elevated text-mute hover:border-ink hover:text-ink" title={t("drawer.bgNone")} aria-label={t("drawer.bgNone")} onClick={() => style({ backgroundColor: "none" }, false)}>
                    <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true"><path d="M2 10 10 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                  </button>
                  {BACKGROUND.map(([name, hex]) => (
                    <button key={hex} type="button" className={swatch} style={{ background: hex }} aria-label={t("drawer.bgOf", { name: tc(lang, name) })} title={t("drawer.bgOf", { name: tc(lang, name) })} onClick={() => style({ backgroundColor: hex })} />
                  ))}
                </div>
              </Group>

              <Group title={t("drawer.mode")}>
                <div role="radiogroup" aria-label={t("drawer.mode")} className="inline-flex w-fit rounded-sm border border-hairline bg-elevated p-0.5">
                  {(["math", "text", "latex"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={mode === m}
                      className={`h-7 rounded-[4px] px-3 text-[13px] font-medium transition-colors ${mode === m ? "bg-ink text-on-ink" : "text-body hover:text-ink"}`}
                      onClick={() => { run(["switchMode", m] as any); setMode(m); }}
                    >
                      {t(m === "math" ? "drawer.modeMath" : m === "text" ? "drawer.modeText" : "drawer.modeLatex")}
                    </button>
                  ))}
                </div>
              </Group>

              <Group title={t("drawer.edit")} wide>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="btn" onClick={() => run("undo")}>
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.5 3 2.5 6l3 3" /><path d="M2.5 6h7a4 4 0 0 1 0 8H7" /></svg>
                    {t("drawer.undo")}
                  </button>
                  <button type="button" className="btn" onClick={() => run("redo")}>
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.5 3l3 3-3 3" /><path d="M13.5 6h-7a4 4 0 0 0 0 8H9" /></svg>
                    {t("drawer.redo")}
                  </button>
                  <button type="button" className="btn" onClick={() => run("cutToClipboard")}>{t("drawer.cut")}</button>
                  <button type="button" className="btn" onClick={() => run("copyToClipboard")}>{t("drawer.copy")}</button>
                  <button type="button" className="btn" onClick={() => run("pasteFromClipboard")}>{t("drawer.paste")}</button>
                  <button type="button" className="btn" onClick={() => run("selectAll")}>{t("drawer.selectAll")}</button>
                  <button type="button" className="btn danger" onClick={() => run("deleteAll")}>{t("drawer.clear")}</button>
                </div>
              </Group>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
