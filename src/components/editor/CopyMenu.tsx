import { useEffect, useRef, useState } from "react";
import { toHTML, toMathML } from "../../lib/render";
import { copyText, download, formatText, toPngBlob, toSvg, type CopyFormat, type ImageOptions } from "../../lib/exporters";
import { useT } from "../../lib/useT";
import type { Key } from "../../lib/i18n";

interface Props {
  latex: string;
  macros: Record<string, string>;
  disabled: boolean;
  notify: (msg: string) => void;
}

const FORMATS: { id: CopyFormat; label: string; hint: Key }[] = [
  { id: "latex", label: "LaTeX", hint: "copy.rawCode" },
  { id: "inline", label: "Inline $…$", hint: "copy.forText" },
  { id: "display", label: "Display $$…$$", hint: "copy.block" },
  { id: "bracket", label: "\\[ … \\]", hint: "copy.latexDisplay" },
  { id: "markdown", label: "Markdown", hint: "copy.block" },
  { id: "mathml", label: "MathML", hint: "copy.word" },
  { id: "html", label: "HTML", hint: "copy.katex" },
];

export default function CopyMenu({ latex, macros, disabled, notify }: Props) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(2);
  const [bg, setBg] = useState<"transparent" | "white">("transparent");
  const [color, setColor] = useState("#171717");
  const root = useRef<HTMLDivElement>(null);
  const opts: ImageOptions = { scale, padding: 12, color, background: bg === "white" ? "#ffffff" : null };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  async function copy(f: CopyFormat) {
    try {
      const text = formatText(latex, f, () => toMathML(latex, macros), () => toHTML(latex, macros));
      await copyText(text, f === "mathml" ? text : undefined);
      notify(t("copy.copied", { label: FORMATS.find((x) => x.id === f)!.label }));
      setOpen(false);
    } catch (e: any) { notify(e.message ?? t("copy.failed")); }
  }
  async function image(kind: "png-copy" | "png" | "svg") {
    try {
      if (kind === "svg") download("equation.svg", (await toSvg(latex, macros, opts)).svg, "image/svg+xml");
      else {
        const blob = await toPngBlob(latex, macros, opts);
        if (kind === "png") download("equation.png", blob);
        else await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      }
      notify(kind === "png-copy" ? t("copy.copiedPng") : t("copy.exported"));
    } catch (e: any) { notify(e.message ?? t("copy.exportFailed")); }
  }

  return (
    <div ref={root} className="relative flex">
      {/* One button: the label copies LaTeX, the chevron opens every other format. */}
      <div className={`inline-flex h-8 items-stretch overflow-hidden rounded-sm bg-ink text-on-ink ${disabled ? "opacity-45" : ""}`}>
        <button type="button" className="inline-flex items-center gap-1.5 pl-3 pr-2.5 text-[14px] font-medium transition-opacity hover:opacity-85 disabled:cursor-not-allowed" disabled={disabled} onClick={() => copy("latex")}>
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><rect x="5.25" y="5.25" width="8" height="8" rx="1.75" /><path d="M10.75 5.25V3.5a1.25 1.25 0 0 0-1.25-1.25H3.5A1.25 1.25 0 0 0 2.25 3.5v6a1.25 1.25 0 0 0 1.25 1.25h1.75" /></svg>
          {t("copy.latex")}
        </button>
        <span className="my-1.5 w-px bg-on-ink/25" aria-hidden="true" />
        <button
          type="button"
          className="grid w-8 place-items-center transition-opacity hover:opacity-85 disabled:cursor-not-allowed"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={t("copy.more")}
          title={t("copy.more")}
          onClick={() => setOpen(!open)}
        >
          <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </button>
      </div>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-72 rounded-md border border-hairline bg-elevated p-2 shadow-float">
          {FORMATS.map((f) => (
            <button key={f.id} role="menuitem" className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left hover:bg-hairline-soft" onClick={() => copy(f.id)}>
              <span className="text-ink">{f.label}</span><span className="text-mute">{t(f.hint)}</span>
            </button>
          ))}
          <hr className="my-2 border-hairline" />
          <p className="eyebrow px-2 pb-2">{t("copy.image")}</p>
          <div className="grid grid-cols-3 gap-2 px-2 pb-2">
            <label className="flex flex-col gap-1">{t("copy.scale")}
              <select className="input" value={scale} onChange={(e) => setScale(+e.target.value)}>
                {[1, 2, 3, 4].map((s) => <option key={s} value={s}>{s}×</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">{t("copy.background")}
              <select className="input" value={bg} onChange={(e) => setBg(e.target.value as any)}>
                <option value="transparent">{t("copy.bgNone")}</option><option value="white">{t("copy.bgWhite")}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">{t("copy.color")}
              <input type="color" className="input h-[34px] p-1" value={color} onChange={(e) => setColor(e.target.value)} />
            </label>
          </div>
          <div className="flex flex-wrap gap-1 px-2 pb-1">
            <button className="btn" onClick={() => image("png-copy")}>{t("copy.png")}</button>
            <button className="btn" onClick={() => image("png")}>PNG</button>
            <button className="btn" onClick={() => image("svg")}>SVG</button>
          </div>
        </div>
      )}
    </div>
  );
}
