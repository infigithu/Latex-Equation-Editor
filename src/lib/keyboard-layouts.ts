/**
 * Virtual keyboard layouts for MathLive.
 *
 * Every layout here has exactly 4 rows, the same as MathLive's built-in "numeric",
 * "symbols" and "greek" layers, so switching tabs never changes the keyboard's height.
 * (MathLive's own "abc" layer has an extra digit row, which made the keyboard grow.)
 */

type Key = string | Record<string, unknown>;
interface Layout { label: string; tooltip: string; rows: Key[][] }

const k = (latex: string, extra: Record<string, unknown> = {}): Key => ({ latex, ...extra });
const small = (latex: string, extra: Record<string, unknown> = {}): Key => ({ latex, class: "small", ...extra });

/** Letter key: shift = upper case. Digits sit on the top row as an `aside` + long-press variant. */
function letter(ch: string, digit?: string): Key {
  return {
    label: ch,
    latex: ch,
    class: "hide-shift",
    shift: { label: ch.toUpperCase(), latex: ch.toUpperCase() },
    ...(digit ? { aside: digit, variants: [digit, ch.toUpperCase()] } : { variants: [ch.toUpperCase()] }),
  };
}

const ALPHABETIC: Layout = {
  label: "abc",
  tooltip: "Letters",
  rows: [
    [..."qwertyuiop"].map((c, i) => letter(c, String((i + 1) % 10))),
    ["[separator-5]", ...[..."asdfghjkl"].map((c) => letter(c)), "[separator-5]"],
    ["[shift]", ...[..."zxcvbnm"].map((c) => letter(c)), "[backspace]"],
    [
      "[-]", "[+]", "[=]",
      { label: " ", latex: "\\ ", width: 1.5 },
      { label: ",", latex: ",", shift: ";", variants: [".", ";", ":"], class: "hide-shift" },
      "[.]", "[left]", "[right]",
      { label: "[action]", width: 1.5 },
    ],
  ],
};

const CALCULUS: Layout = {
  label: "∫ d/dx",
  tooltip: "Calculus",
  rows: [
    [
      small("\\frac{\\mathrm{d}}{\\mathrm{d}x}#@"), small("\\frac{\\mathrm{d}^{2}}{\\mathrm{d}x^{2}}#@"),
      small("\\frac{\\partial}{\\partial #?}#@"), k("\\partial"), k("\\nabla"),
      "[separator-5]",
      small("\\int #@\\,\\mathrm{d}#?"), small("\\int_{#?}^{#?}#@\\,\\mathrm{d}#?"), small("\\iint"), small("\\oint"),
    ],
    [
      small("\\lim_{#?\\to #?}#@"), small("\\lim_{x\\to\\infty}"), k("\\to"), k("\\infty"), k("\\Delta"),
      "[separator-5]",
      small("\\sum_{#?}^{#?}#@"), small("\\sum_{n=0}^{\\infty}"), small("\\prod_{#?}^{#?}#@"), small("\\left.#@\\right|_{#?}^{#?}"),
    ],
    [
      k("#@'"), k("#@''"), k("\\dot{#@}"), k("\\ddot{#@}"), k("\\mathrm{d}x"),
      "[separator-5]",
      k("\\sin"), k("\\cos"), k("\\ln"), k("\\mathrm{e}^{#?}"),
    ],
    ["[(]", "[)]", "[^]", "[_]", "[separator-5]", "[left]", "[right]", "[backspace]", { label: "[action]", width: 2 }],
  ],
};

const SETS_LOGIC: Layout = {
  label: "∈ ∀",
  tooltip: "Sets & logic",
  rows: [
    [k("\\in"), k("\\notin"), k("\\subset"), k("\\subseteq"), k("\\supseteq"), "[separator-5]", k("\\mathbb{N}"), k("\\mathbb{Z}"), k("\\mathbb{Q}"), k("\\mathbb{R}")],
    [k("\\cup"), k("\\cap"), k("\\setminus"), k("\\emptyset"), k("A^{c}"), "[separator-5]", k("\\mathbb{C}"), small("\\left\\{#@\\right\\}"), small("\\left\\{#? \\mid #?\\right\\}"), k("\\left|#@\\right|")],
    [k("\\forall"), k("\\exists"), k("\\neg"), k("\\land"), k("\\lor"), "[separator-5]", k("\\implies"), k("\\iff"), k("\\therefore"), k("\\because")],
    ["[(]", "[)]", k("\\mid"), k(","), "[separator-5]", "[left]", "[right]", "[backspace]", { label: "[action]", width: 2 }],
  ],
};

const RELATIONS_ARROWS: Layout = {
  label: "≤ →",
  tooltip: "Relations & arrows",
  rows: [
    [k("\\le"), k("\\ge"), k("\\ne"), k("\\approx"), k("\\equiv"), "[separator-5]", k("\\to"), k("\\leftarrow"), k("\\leftrightarrow"), k("\\mapsto")],
    [k("\\ll"), k("\\gg"), k("\\sim"), k("\\cong"), k("\\propto"), "[separator-5]", k("\\Rightarrow"), k("\\Leftarrow"), k("\\Leftrightarrow"), k("\\rightleftharpoons")],
    [k("\\pm"), k("\\mp"), k("\\times"), k("\\div"), k("\\cdot"), "[separator-5]", k("\\uparrow"), k("\\downarrow"), small("\\xrightarrow{#?}"), k("\\perp")],
    ["[(]", "[)]", k("\\parallel"), k("\\circ"), "[separator-5]", "[left]", "[right]", "[backspace]", { label: "[action]", width: 2 }],
  ],
};

/** Order of the tabs along the top of the keyboard. */
export const KEYBOARD_LAYOUTS = ["numeric", "symbols", ALPHABETIC, "greek", CALCULUS, SETS_LOGIC, RELATIONS_ARROWS];
