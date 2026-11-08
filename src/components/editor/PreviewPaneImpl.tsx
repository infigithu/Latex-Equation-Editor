import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MathfieldElement } from "mathlive";
import { LANGS } from "../../lib/i18n";
import { useT } from "../../lib/useT";
import { tc } from "../../lib/i18n";
import { renderSymbol } from "../../lib/render";
import { KEYBOARD_LAYOUTS } from "../../lib/keyboard-layouts";
import { buildLines, formatLines, isEmptyStructure, parseLines, topLevelIndexOf, type Align, type Gap } from "../../lib/lines";

MathfieldElement.fontsDirectory = "/mathlive-fonts";
MathfieldElement.soundsDirectory = null;

export interface PreviewPaneHandle {
  insert: (text: string) => void;
  focus: () => void;
  hasFocus: () => boolean;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  register?: (h: PreviewPaneHandle) => void;
  onFocus?: () => void;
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
  return mf.getValue("latex-expanded");
}
// ---------------------------------------------------------------------------
// Lines
//
// The visual editor always edits a *single-column* block (\begin{gathered} a \\ b \end{gathered}):
// one cell per line, so a new line is exactly one empty line, never a row of empty boxes.
// Alignment is applied on the way out (see `exportLatex`) and removed on the way in
// (see `toEditModel`), so it never gets in the way of typing.
// ---------------------------------------------------------------------------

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

/** What the visual editor shows for a LaTeX string. */
function toEditModel(latex: string, on: boolean, style: LineStyle, pref: LinePref): string {
  const trimmed = latex.trim();
  if (!trimmed) return "";
  const d = parseLines(latex);
  if (d.rows.length < 2) {
    style.align = pref.align;
    style.gap = pref.gap;
    style.brace = false;
    return d.brace ? d.rows[0] : (d.rows[0] ?? trimmed);
  }
  style.align = d.align === "custom" ? pref.align : d.align;
  style.gap = d.gap;
  style.brace = d.brace;
  return buildLines(d.rows, "center");
}

/** What the rest of the app gets for the visual editor's content. */
function exportLatex(mf: MathfieldElement, on: boolean, style: LineStyle): string {
  const raw = rawLatex(mf);
  if (!raw.trim()) return "";
  const d = parseLines(raw);
  if (d.rows.length < 2) {
    style.brace = false;
    return d.rows[0] ?? raw;
  }
  if (!on) {
    return buildLines(d.rows, "center", style.gap, style.brace);
  }
  return buildLines(d.rows, style.align, style.gap, style.brace);
}

/**
 * Enter: split the current line at the caret and continue on a new one.
 */
function newLine(mf: MathfieldElement): boolean {
  const model = (mf as any)._mathfield?.model;
  if (!model) return false;

  // If the caret is at the end of an ArrayAtom, step inside its last cell
  if (model.at(mf.position)?.type === "array" && mf.position > 0) {
    mf.position = mf.position - 1;
  }

  // 1. If already in a multiline environment, addRowAfter natively
  if (model.parentEnvironment?.isMultiline) {
    const ok = mf.executeCommand("addRowAfter");
    if (ok) return true;
  }

  const existingArray = model.root?.children?.find((c: any) => c.type === "array");
  if (existingArray && existingArray.rows && existingArray.rows.length >= 1) {
    const ok = mf.executeCommand("addRowAfter");
    if (ok) return true;
  }

  // 2. If not inside a multiline environment (single line or empty):
  const pos = mf.position;
  const left = pos > 0 ? mf.getValue(0, pos) : "";
  const right = pos < mf.lastOffset ? mf.getValue(pos, mf.lastOffset) : "";

  mf.setValue(`\\begin{gathered}${left}\\\\${right}\\end{gathered}`, { silenceNotifications: true });

  // Position caret at the beginning of the second row using the new model
  const newModel = (mf as any)._mathfield?.model;
  const array = newModel?.root?.children?.find((c: any) => c.type === "array");
  if (array && array.rows && array.rows.length >= 2) {
    const cell = array.getCell(1, 0);
    if (cell && cell[0]) {
      mf.position = newModel.offsetOf(cell[0]);
      return true;
    }
  }
  mf.position = Math.max(0, mf.lastOffset - 1);
  return true;
}

/**
 * Backspace at line start: delete empty lines or join lines naturally.
 */
function handleBackspace(mf: MathfieldElement): boolean {
  const model = (mf as any)._mathfield?.model;
  if (!model) return false;
  const array = model.root?.children?.find((c: any) => c.type === "array");
  if (!array || !array.rows || array.rows.length < 2) {
    if (isEmptyStructure(rawLatex(mf))) {
      mf.setValue("", { silenceNotifications: true });
      return true;
    }
    return false;
  }

  const parsed = parseLines(mf.getValue());
  const rows = [...parsed.rows];
  if (rows.length < 2) return false;

  // Multiline array with 2 or more rows:
  for (let r = 1; r < array.rows.length; r++) {
    const cell = array.getCell(r, 0);
    if (cell && cell[0] && mf.position === model.offsetOf(cell[0])) {
      if (!rows[r] || !rows[r].trim()) {
        // Row is empty: remove row r
        rows.splice(r, 1);
        if (rows.length === 1) {
          mf.setValue(rows[0], { silenceNotifications: true });
          mf.position = mf.lastOffset;
        } else {
          mf.setValue(`\\begin{gathered}${rows.join("\\\\")}\\end{gathered}`, { silenceNotifications: true });
          const nextModel = (mf as any)._mathfield?.model;
          const nextArray = nextModel?.root?.children?.find((c: any) => c.type === "array");
          const targetCell = nextArray?.getCell(r - 1, 0);
          if (targetCell && targetCell.length > 0) {
            mf.position = nextModel.offsetOf(targetCell[targetCell.length - 1]);
          }
        }
        return true;
      } else {
        // Row has content: merge with previous row
        const prev = rows[r - 1];
        rows[r - 1] = prev + rows[r];
        rows.splice(r, 1);
        if (rows.length === 1) {
          mf.setValue(rows[0], { silenceNotifications: true });
          const newModel = (mf as any)._mathfield?.model;
          mf.position = Math.min(newModel?.lastOffset ?? 0, prev.length);
        } else {
          mf.setValue(`\\begin{gathered}${rows.join("\\\\")}\\end{gathered}`, { silenceNotifications: true });
          const newModel = (mf as any)._mathfield?.model;
          const newArray = newModel?.root?.children?.find((c: any) => c.type === "array");
          const targetCell = newArray?.getCell(r - 1, 0);
          if (targetCell && targetCell.length > 0) {
            mf.position = Math.min(newModel.lastOffset, newModel.offsetOf(targetCell[0]) + prev.length);
          }
        }
        return true;
      }
    }
  }
  return false;
}

/** Step inside the last cell of an array if caret is after the array atom */
function stepInsideArray(mf: MathfieldElement) {
  const ranges = mf.selection?.ranges;
  const isCollapsed = !ranges || ranges.length === 0 || (ranges.length === 1 && ranges[0][0] === ranges[0][1]);
  if (!isCollapsed) return;
  const model = (mf as any)._mathfield?.model;
  if (!model) return;
  if (mf.position === mf.lastOffset && mf.lastOffset > 0) {
    if (model.at(mf.position)?.type === "array") {
      mf.position = mf.position - 1;
    }
  }
}

/** Center the caret inside empty placeholder boxes (▢ in \frac, \sqrt, power...) */
function updatePlaceholderState(mf: MathfieldElement) {
  const model = (mf as any)._mathfield?.model;
  if (!model) return;
  const atPos = model.at(mf.position);
  const nextPos = model.at(mf.position + 1);
  const inPh = atPos?.type === "placeholder" || nextPos?.type === "placeholder" || (atPos?.type === "first" && nextPos?.type === "placeholder");
  if (inPh) mf.dataset.inPlaceholder = "";
  else delete mf.dataset.inPlaceholder;
}

/** Identify which row of a multiline array the caret is currently in. */
function getActiveRow(mf: MathfieldElement): number {
  const model = (mf as any)._mathfield?.model;
  const array = model?.root?.children?.find((c: any) => c.type === "array");
  if (!array || !array.rows || array.rows.length < 2) return 0;
  const pos = mf.position;
  for (let r = 0; r < array.rows.length; r++) {
    const cell = array.getCell(r, 0);
    if (!cell || cell.length === 0) continue;
    const start = model.offsetOf(cell[0]);
    const end = model.offsetOf(cell[cell.length - 1]);
    if (pos >= start && pos <= end) return r;
  }
  return 0;
}

/** Check if the current selection covers an entire row of a multiline array. */
function getSelectedRow(mf: MathfieldElement): number | null {
  const model = (mf as any)._mathfield?.model;
  const array = model?.root?.children?.find((c: any) => c.type === "array");
  if (!array || !array.rows || array.rows.length < 2) return null;
  const ranges = mf.selection?.ranges;
  if (!ranges || ranges.length === 0) return null;
  const selStart = Math.min(ranges[0][0], ranges[0][1]);
  const selEnd = Math.max(ranges[0][0], ranges[0][1]);
  for (let r = 0; r < array.rows.length; r++) {
    const cell = array.getCell(r, 0);
    if (!cell || cell.length === 0) continue;
    const start = model.offsetOf(cell[0]);
    const end = model.offsetOf(cell[cell.length - 1]);
    if (selStart <= start && selEnd >= end) return r;
  }
  return null;
}

/** Delete a specific line from a multiline equation without touching the others. */
function deleteRow(mf: MathfieldElement, rowIndex: number): boolean {
  const parsed = parseLines(mf.getValue());
  const rows = [...parsed.rows];
  if (rows.length < 2) return false;
  const r = Math.max(0, Math.min(rows.length - 1, rowIndex));
  rows.splice(r, 1);
  if (rows.length === 1) {
    mf.setValue(rows[0], { silenceNotifications: true });
    mf.position = mf.lastOffset;
  } else {
    mf.setValue(`\\begin{gathered}${rows.join("\\\\")}\\end{gathered}`, { silenceNotifications: true });
    const nextModel = (mf as any)._mathfield?.model;
    const nextArray = nextModel?.root?.children?.find((c: any) => c.type === "array");
    const targetRow = Math.min(r, rows.length - 1);
    const targetCell = nextArray?.getCell(targetRow, 0);
    if (targetCell && targetCell.length > 0) {
      mf.position = nextModel.offsetOf(targetCell[0]);
    }
  }
  return true;
}

/** True when the whole content is selected (Cmd/Ctrl + A). */
function allSelected(mf: MathfieldElement) {
  const r = mf.selection.ranges;
  return mf.lastOffset > 0 && r.length === 1 && Math.min(r[0][0], r[0][1]) <= 0 && Math.max(r[0][0], r[0][1]) >= mf.lastOffset;
}

/**
 * Keep the caret visible inside the (scrollable) editor box — and only there.
 * Avoid viewport jumping while typing.
 */
function revealCaret(mf: MathfieldElement) {
  const box = mf.parentElement;
  const caret = mf.shadowRoot?.querySelector(".ML__caret, .ML__text-caret, .ML__latex-caret");
  if (!box || !caret) return;
  const c = caret.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (!c.height) return;
  if (c.bottom > b.bottom - 8) box.scrollTop += c.bottom - b.bottom + 16;
  else if (c.top < b.top + 8) box.scrollTop -= b.top - c.top + 16;
  if (c.right > b.right - 8) box.scrollLeft += c.right - b.right + 24;
  else if (c.left < b.left + 8) box.scrollLeft -= b.left - c.left + 24;

  const kb = (window as any).mathVirtualKeyboard;
  if (kb?.visible && kb.boundingRect) {
    const floor = kb.boundingRect.top;
    if (c.bottom > floor - 8) window.scrollBy(0, c.bottom - floor + 24);
  }
}

/** Custom ON/OFF switch button for alignment */
function AlignSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const { t } = useT();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={t("align.switchAria")}
      title={checked ? t("align.tipOn") : t("align.tipOff")}
      onClick={() => onChange(!checked)}
      className="relative flex h-8 w-[74px] shrink-0 cursor-pointer items-center justify-between rounded-[10px] border-2 border-[#373b42] bg-[#18191c] px-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
    >
      {checked ? (
        <>
          <span className="select-none pl-1.5 font-sans text-[11px] font-bold tracking-wider text-[#e2e4e9]">
            ON
          </span>
          <span className="inline-block h-5 w-6 rounded-[6px] bg-[#ededed] shadow-sm transition-all duration-150" />
        </>
      ) : (
        <>
          <span className="inline-block h-5 w-6 rounded-[6px] bg-[#373b42] transition-all duration-150" />
          <span className="select-none pr-1 font-sans text-[11px] font-bold tracking-wider text-[#c4c7cf]">
            OFF
          </span>
        </>
      )}
    </button>
  );
}

/** Keep the caret solid while keys are being pressed; it only blinks when idle. Center inside placeholder box. */
const CARET_CSS = `:host([data-typing]) .ML__caret::after,
:host([data-typing]) .ML__text-caret::after,
:host([data-typing]) .ML__latex-caret::after { animation: none !important; opacity: 1 !important; }
:host([data-in-placeholder]) .ML__caret::after { left: 0.35em !important; }`;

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
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  const showTooltip = (e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>, text: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      text,
      x: rect.left + rect.width / 2,
      y: rect.top - 6,
    });
  };

  return (
    <div role="radiogroup" aria-label={label} className="relative inline-flex w-fit rounded-sm border border-hairline bg-elevated p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          aria-label={o.label}
          data-tooltip={o.label}
          onClick={() => onChange(o.value)}
          onMouseEnter={(e) => showTooltip(e, o.label)}
          onFocus={(e) => showTooltip(e, o.label)}
          onMouseLeave={() => setTooltip(null)}
          onBlur={() => setTooltip(null)}
          className={`grid h-7 w-8 place-items-center rounded-[4px] transition-colors ${value === o.value ? "bg-ink text-on-ink" : "text-body hover:text-ink"}`}
        >
          {o.icon}
        </button>
      ))}
      {tooltip && typeof document !== "undefined" && createPortal(
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 whitespace-nowrap rounded-md border border-hairline bg-elevated px-2 py-1 text-[12px] font-medium text-ink shadow-md backdrop-blur-sm"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            transform: "translate(-50%, -100%)",
          }}
        >
          {tooltip.text}
          <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-hairline" aria-hidden="true" />
          <span className="absolute left-1/2 top-full -translate-x-1/2 -mt-0.5 border-[3.5px] border-transparent border-t-elevated" aria-hidden="true" />
        </div>,
        document.body
      )}
    </div>
  );
}

export default function PreviewPane({ value, onChange, register, onFocus }: Props) {
  const { t, lang } = useT();
  const ref = useRef<HTMLElement & MathfieldElement>(null);
  const cb = useRef(onChange);
  cb.current = onChange;
  const onFocusRef = useRef(onFocus);
  onFocusRef.current = onFocus;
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
  const isExplicitSelectAll = useRef(false);
  const activeRowRef = useRef(0);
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
      updatePlaceholderState(mf);
      emit();
      reveal();
    };
    const onBeforeInput = (e: InputEvent) => {
      if (e.inputType === "insertLineBreak") {
        e.preventDefault();
        busy = true;
        try { newLine(mf); } finally { busy = false; }
        mf.focus({ preventScroll: true } as any);
        emit();
        setInArray(cursorInArray(mf));
        reveal();
      }
    };
    let typingTimer = 0;
    let tapCount = 0;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    const onPointerDown = (e: PointerEvent) => {
      stepInsideArray(mf);
      const now = Date.now();
      if (now - lastTapTime < 500 && Math.abs(e.clientX - lastTapX) < 20 && Math.abs(e.clientY - lastTapY) < 20) {
        tapCount++;
      } else {
        tapCount = 1;
      }
      lastTapTime = now;
      lastTapX = e.clientX;
      lastTapY = e.clientY;

      if (tapCount >= 3 || e.detail >= 3) {
        const model = (mf as any)._mathfield?.model;
        const array = model?.root?.children?.find((c: any) => c.type === "array");
        if (array && array.rows && array.rows.length >= 2) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const r = activeRowRef.current;
          const cell = array.getCell(r, 0);
          if (cell && cell.length > 0) {
            const start = model.offsetOf(cell[0]);
            const end = model.offsetOf(cell[cell.length - 1]);
            mf.selection = { ranges: [[start, end]], direction: "forward" };
          }
          return;
        }
      }

      const ranges = mf.selection?.ranges;
      const isCollapsed = !ranges || ranges.length === 0 || (ranges.length === 1 && ranges[0][0] === ranges[0][1]);
      if (isCollapsed) {
        activeRowRef.current = getActiveRow(mf);
        isExplicitSelectAll.current = false;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      mf.dataset.typing = "";
      clearTimeout(typingTimer);
      typingTimer = window.setTimeout(() => { delete mf.dataset.typing; }, 700);
      if (e.isComposing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        isExplicitSelectAll.current = true;
        return;
      }

      // Select-all + delete / type / cut
      if (allSelected(mf) && mf.mode !== "latex") {
        const isMulti = parseLines(mf.getValue()).rows.length > 1;
        const printable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
        if (e.key === "Backspace" || e.key === "Delete") {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (isExplicitSelectAll.current || !isMulti) {
            mf.executeCommand("deleteAll");
            if (mf.value) mf.setValue("", { silenceNotifications: true });
            emit();
            return;
          }
          // Multi-line equation and NOT explicit Select All (e.g. triple-clicked line):
          busy = true;
          try {
            deleteRow(mf, activeRowRef.current);
          } finally {
            busy = false;
          }
          emit();
          setInArray(cursorInArray(mf));
          reveal();
          return;
        }
        if (printable) {
          if (isExplicitSelectAll.current || !isMulti) {
            mf.setValue("", { silenceNotifications: true }); // the key itself is then inserted normally
            return;
          }
          busy = true;
          try {
            const parsed = parseLines(mf.getValue());
            const rows = [...parsed.rows];
            const r = Math.max(0, Math.min(rows.length - 1, activeRowRef.current));
            rows[r] = e.key;
            mf.setValue(`\\begin{gathered}${rows.join("\\\\")}\\end{gathered}`, { silenceNotifications: true });
            const nextModel = (mf as any)._mathfield?.model;
            const nextArray = nextModel?.root?.children?.find((c: any) => c.type === "array");
            const targetCell = nextArray?.getCell(r, 0);
            if (targetCell && targetCell.length > 0) {
              mf.position = nextModel.offsetOf(targetCell[targetCell.length - 1]);
            }
          } finally {
            busy = false;
          }
          e.preventDefault();
          e.stopImmediatePropagation();
          emit();
          setInArray(cursorInArray(mf));
          reveal();
          return;
        }
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "x") {
          setTimeout(() => { if (mf.value && isEmptyStructure(rawLatex(mf))) { mf.setValue("", { silenceNotifications: true }); emit(); } });
          return;
        }
      }

      // Cmd + Delete / Cmd + Backspace (Mac) or Ctrl + Backspace / Ctrl + Delete (Win/Linux) to delete equation or line
      if ((e.metaKey || e.ctrlKey) && (e.key === "Backspace" || e.key === "Delete")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const parsed = parseLines(mf.getValue());
        const isMulti = parsed.rows.length > 1;
        if (!isMulti || isExplicitSelectAll.current || allSelected(mf)) {
          mf.executeCommand("deleteAll");
          if (mf.value) mf.setValue("", { silenceNotifications: true });
          emit();
          setInArray(false);
          reveal();
          return;
        }
        // Multi-line equation: delete current row/equation
        busy = true;
        try {
          deleteRow(mf, activeRowRef.current);
        } finally {
          busy = false;
        }
        emit();
        setInArray(cursorInArray(mf));
        reveal();
        return;
      }

      if (e.altKey || e.ctrlKey || e.metaKey || mf.mode === "latex") return; // latex mode: Enter confirms a typed \command

      // If an entire row is selected in a multiline equation, delete that row
      if (e.key === "Backspace" || e.key === "Delete") {
        const selRow = getSelectedRow(mf);
        if (selRow !== null) {
          e.preventDefault();
          e.stopImmediatePropagation();
          busy = true;
          try {
            deleteRow(mf, selRow);
          } finally {
            busy = false;
          }
          emit();
          setInArray(cursorInArray(mf));
          reveal();
          return;
        }
      }

      // Backspace handling at beginning of line / empty line
      if (e.key === "Backspace") {
        const ranges = mf.selection?.ranges;
        const isCollapsed = !ranges || ranges.length === 0 || (ranges.length === 1 && ranges[0][0] === ranges[0][1]);
        if (isCollapsed) {
          busy = true;
          let handled = false;
          try {
            handled = handleBackspace(mf);
          } finally {
            busy = false;
          }
          if (handled) {
            e.preventDefault();
            e.stopImmediatePropagation();
            emit();
            setInArray(cursorInArray(mf));
            reveal();
            return;
          }
        }
      }

      // MathLive treats Enter as "commit" and does nothing visible. Make it start a new line.
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopImmediatePropagation();
        busy = true;
        try { newLine(mf); } finally { busy = false; }
        mf.focus({ preventScroll: true } as any);
        emit();
        setInArray(cursorInArray(mf));
        reveal();
        return;
      }
    };
    const onSel = () => {
      stepInsideArray(mf);
      const ranges = mf.selection?.ranges;
      const isCollapsed = !ranges || ranges.length === 0 || (ranges.length === 1 && ranges[0][0] === ranges[0][1]);
      if (isCollapsed) {
        activeRowRef.current = getActiveRow(mf);
        isExplicitSelectAll.current = false;
      }
      updatePlaceholderState(mf);
      setInArray(cursorInArray(mf));
      reveal();
    };
    const onMode = () => {
      updatePlaceholderState(mf);
      setMode(mf.mode as Mode);
    };
    const onFocusIn = () => onFocusRef.current?.();
    mf.addEventListener("pointerdown", onPointerDown, { capture: true });
    mf.addEventListener("input", onInput);
    mf.addEventListener("beforeinput", onBeforeInput as any);
    mf.addEventListener("keydown", onKeyDown, { capture: true });
    mf.addEventListener("selection-change", onSel);
    mf.addEventListener("mode-change", onMode);
    mf.addEventListener("focusin", onFocusIn);

    register?.({
      insert: (text: string) => {
        const m = ref.current;
        if (!m) return;
        m.focus();
        m.insert(text, { selectionMode: "placeholder", focus: true });
        updatePlaceholderState(m);
        emit();
        reveal();
      },
      focus: () => {
        const m = ref.current;
        if (!m) return;
        m.focus();
        stepInsideArray(m);
        updatePlaceholderState(m);
      },
      hasFocus: () => !!ref.current?.hasFocus(),
    });

    const kb = (window as any).mathVirtualKeyboard;
    // Same-height layers (incl. a 4-row "abc") plus calculus / sets / relations tabs.
    try { if (kb) kb.layouts = KEYBOARD_LAYOUTS; } catch { /* keep MathLive's defaults */ }
    const onVis = () => setKbOpen(!!kb?.visible);
    kb?.addEventListener?.("virtual-keyboard-toggle", onVis);
    return () => {
      mf.removeEventListener("pointerdown", onPointerDown, { capture: true });
      mf.removeEventListener("input", onInput);
      mf.removeEventListener("beforeinput", onBeforeInput as any);
      mf.removeEventListener("keydown", onKeyDown, { capture: true });
      mf.removeEventListener("selection-change", onSel);
      mf.removeEventListener("mode-change", onMode);
      mf.removeEventListener("focusin", onFocusIn);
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
    try {
      mf.position = Math.min(pos, mf.lastOffset);
      stepInsideArray(mf);
      updatePlaceholderState(mf);
    } catch { /* ignore */ }
  }).current;

  const initialValue = useRef(true);
  useEffect(() => {
    const mf = ref.current;
    if (!mf) return;
    // The field mounts empty: fill it right away rather than after the debounce, or it
    // paints one line tall and then grows, pushing everything below it (a layout shift).
    if (initialValue.current) { initialValue.current = false; applyExternal(value); return; }
    if (value === lastEmitted.current) return; // echo of our own edit
    if (mf.hasFocus()) return; // visual editor has focus, don't clobber active typing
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
  const run = (cmd: string) => act((mf) => mf.executeCommand(cmd as never));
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
  const curAlign: Align | null = multi ? (lines.align === "custom" ? null : (styleRef.current.align ?? pref.align)) : pref.align;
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
      <section className="card relative z-10 flex min-h-[180px] shrink-0 flex-col overflow-hidden transition-colors focus-within:border-ink/30 lg:min-h-(--h-vis)">
        <div className="flex items-center justify-between gap-2 border-b border-hairline py-1 pl-4 pr-1.5">
          <h2 className="eyebrow">{t("pane.visual")}</h2>
          <div className="flex items-center gap-0.5">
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
        <div
          className="relative max-h-[45vh] min-h-0 flex-1 overflow-auto cursor-text"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              const m = ref.current;
              if (m) {
                m.focus();
                stepInsideArray(m);
                updatePlaceholderState(m);
              }
            }
          }}
        >
          <math-field ref={ref} aria-label={t("mf.aria")} className="min-h-full block" />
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
              {/* Alignment switch and options in the drawer */}
              <section aria-label={t("align.title")} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-hairline pb-4 sm:col-span-2 2xl:col-span-3">
                <AlignSwitch checked={alignOn} onChange={setAlignOn} />
                {alignOn && (
                  <>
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
                  </>
                )}
              </section>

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
                  <button type="button" className="btn" onClick={() => { isExplicitSelectAll.current = true; run("selectAll"); }}>{t("drawer.selectAll")}</button>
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
