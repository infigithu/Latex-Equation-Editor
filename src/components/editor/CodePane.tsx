import { useEffect, useRef } from "react";
import { Compartment, EditorState, StateEffect, StateField } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, drawSelection, placeholder, Decoration, type DecorationSet } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { StreamLanguage, bracketMatching, syntaxHighlighting, HighlightStyle } from "@codemirror/language";
import { stex } from "@codemirror/legacy-modes/mode/stex";
import { autocompletion, closeBrackets, closeBracketsKeymap, type CompletionContext } from "@codemirror/autocomplete";
import { tags as t } from "@lezer/highlight";
import { SYMBOL_GROUPS } from "../../lib/symbols";
import { useT } from "../../lib/useT";

const COMMANDS = Array.from(
  new Set([
    ...SYMBOL_GROUPS.flatMap((g) => g.items.map((i) => i.latex.match(/^\\[a-zA-Z]+/)?.[0]).filter(Boolean) as string[]),
    "\\frac", "\\sqrt", "\\left", "\\right", "\\begin", "\\end", "\\text", "\\mathrm", "\\mathbb", "\\mathcal",
    "\\color", "\\boxed", "\\cancel", "\\overbrace", "\\underbrace", "\\quad", "\\qquad", "\\cdot", "\\cdots", "\\ldots",
    "\\times", "\\pm", "\\infty", "\\ce", "\\pu", "\\displaystyle", "\\tfrac", "\\dfrac",
  ]),
);

function complete(ctx: CompletionContext) {
  const w = ctx.matchBefore(/\\[a-zA-Z]*/);
  if (!w || (w.from === w.to && !ctx.explicit)) return null;
  return { from: w.from, options: COMMANDS.map((label) => ({ label, type: "keyword" })), validFor: /^\\[a-zA-Z]*$/ };
}

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: "#7928ca" },
  { tag: t.comment, color: "#8f8f8f" },
  { tag: [t.atom, t.number], color: "#0070f3" },
  { tag: t.bracket, color: "#4d4d4d" },
  { tag: t.tagName, color: "#0284c7" },
]);

const setErrorEffect = StateEffect.define<{ from: number; to: number } | null>();

const errorField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    decorations = decorations.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(setErrorEffect)) {
        if (!e.value) {
          decorations = Decoration.none;
        } else {
          const mark = Decoration.mark({ class: "cm-latex-error" });
          decorations = Decoration.set([mark.range(e.value.from, e.value.to)]);
        }
      }
    }
    return decorations;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export interface CodePaneHandle {
  insert: (text: string) => void;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  register?: (h: CodePaneHandle) => void;
  onFocus?: () => void;
  error?: { message: string; position: number | null } | null;
}

const localized = new Compartment();
const localizedExt = (ph: string, aria: string) => [placeholder(ph), EditorView.contentAttributes.of({ "aria-label": aria })];

export default function CodePane({ value, onChange, register, onFocus, error }: Props) {
  const { t } = useT();
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onFocusRef = useRef(onFocus);
  onFocusRef.current = onFocus;

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          bracketMatching(),
          closeBrackets(),
          autocompletion({ override: [complete] }),
          StreamLanguage.define(stex),
          syntaxHighlighting(highlight),
          errorField,
          EditorView.lineWrapping,
          localized.of(localizedExt(t("code.placeholder"), t("code.aria"))),
          keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap]),
          // drawSelection() hides the native caret and draws its own, black by default:
          // invisible on the dark theme. Tie it (and the selection) to the theme tokens.
          EditorView.theme({
            ".cm-content": { caretColor: "var(--color-ink)", minHeight: "100%" },
            ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--color-ink)", borderLeftWidth: "1.5px" },
            "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "var(--color-link-soft)" },
          }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current(u.state.doc.toString());
            if (u.focusChanged && v.hasFocus) onFocusRef.current?.();
          }),
        ],
      }),
    });
    view.current = v;
    register?.({
      insert(text) {
        const sel = v.state.selection.main;
        v.dispatch({
          changes: { from: sel.from, to: sel.to, insert: text },
          selection: { anchor: sel.from + text.length },
        });
        v.focus();
      },
    });
    return () => v.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow the UI language.
  useEffect(() => {
    view.current?.dispatch({ effects: localized.reconfigure(localizedExt(t("code.placeholder"), t("code.aria"))) });
  }, [t]);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [value]);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    if (!error) {
      v.dispatch({ effects: setErrorEffect.of(null) });
      return;
    }
    const doc = v.state.doc.toString();
    const len = doc.length;
    if (len === 0) {
      v.dispatch({ effects: setErrorEffect.of(null) });
      return;
    }

    let from = 0;
    let to = len;

    if (error.position !== null && error.position !== undefined) {
      const pos = Math.max(0, Math.min(len, error.position));
      if (pos >= len) {
        from = Math.max(0, len - 1);
        to = len;
      } else {
        from = pos;
        if (doc[pos] === "\\") {
          const match = doc.slice(pos).match(/^\\[a-zA-Z]+/);
          to = match ? pos + match[0].length : pos + 1;
        } else {
          const match = doc.slice(pos).match(/^[^\s\\{}^_]+/);
          to = match ? pos + match[0].length : pos + 1;
        }
      }
    } else {
      const cmdMatch = error.message.match(/(\\[a-zA-Z]+)/);
      if (cmdMatch) {
        const idx = doc.indexOf(cmdMatch[1]);
        if (idx !== -1) {
          from = idx;
          to = idx + cmdMatch[1].length;
        }
      }
    }

    from = Math.max(0, Math.min(len, from));
    to = Math.max(from, Math.min(len, to));
    if (from < to) {
      v.dispatch({ effects: setErrorEffect.of({ from, to }) });
    } else {
      v.dispatch({ effects: setErrorEffect.of(null) });
    }
  }, [error]);

  return (
    <div
      ref={host}
      className="h-full min-h-[160px] cursor-text"
      // Clicking the empty area below the last line focuses the editor at the end.
      onMouseDown={(e) => {
        const v = view.current;
        const content = v?.contentDOM;
        if (!v || !content || content.contains(e.target as Node)) return;
        if (e.clientY <= content.getBoundingClientRect().bottom) return;
        e.preventDefault();
        v.focus();
        v.dispatch({ selection: { anchor: v.state.doc.length } });
      }}
    />
  );
}
