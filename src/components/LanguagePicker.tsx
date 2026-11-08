import { useEffect, useRef, useState } from "react";
import { LANGS, setLang } from "../lib/i18n";
import { useT } from "../lib/useT";
import Flag from "./Flag";

/** Flag-only button in the top bar; opens a list of languages with their flags. */
export default function LanguagePicker() {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const current = LANGS.find((l) => l.id === lang)!;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    // focus the selected option so arrow keys work straight away
    root.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  function onListKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        className="btn w-10 !px-0"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("lang.label")}: ${current.native}`}
        data-tooltip={`${t("lang.label")}: ${current.native}`}
        onClick={() => setOpen((o) => !o)}
      >
        <Flag code={current.flag} className="h-3.5 w-[21px]" />
      </button>
      {open && (
        <div className="absolute end-0 top-full z-[100] mt-2 max-h-[min(70vh,520px)] w-60 overflow-y-auto rounded-md border border-hairline bg-elevated p-1 shadow-float">
          <p className="eyebrow px-2 pb-1 pt-1.5">{t("lang.label")}</p>
          <ul role="listbox" aria-label={t("lang.label")} onKeyDown={onListKey}>
            {LANGS.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={l.id === lang}
                  lang={l.html}
                  onClick={() => { setLang(l.id); setOpen(false); button.current?.focus(); }}
                  className="flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-start hover:bg-hairline-soft focus-visible:bg-hairline-soft aria-selected:bg-hairline-soft"
                >
                  <Flag code={l.flag} className="h-4 w-6" />
                  <span className="flex-1">
                    <span className="block text-ink">{l.native}</span>
                    <span className="block text-[12px] leading-4 text-mute">{l.country}</span>
                  </span>
                  {l.id === lang && (
                    <svg viewBox="0 0 16 16" className="h-4 w-4 text-ink" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
