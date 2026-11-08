import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { $currentId, $latex, $macros, initStore, parseMacros } from "../../lib/store";
import { getEquation, saveEquation } from "../../lib/db";
import { renderLatex } from "../../lib/render";
import { readHashTitle, shareUrl } from "../../lib/share";
import { useT } from "../../lib/useT";
import CodePane, { type CodePaneHandle } from "./CodePane";
import PreviewPane, { type PreviewPaneHandle } from "./PreviewPane";
import SymbolPalette from "./SymbolPalette";
import CopyMenu from "./CopyMenu";
import Splitter from "./Splitter";

const LAYOUT_KEY = "lee:layout";
const DEFAULT_SIZE = { code: 400, palette: 340, visual: 220, output: 0 };
const MIN_VISUAL = 180;
const MIN_OUTPUT = 160;
const setLatex = (v: string) => $latex.set(v);

function CopyCodeButton({ latex, onCopied }: { latex: string; onCopied: () => void }) {
  const { t } = useT();
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tip = done ? t("pane.copied") : t("pane.copyCode");
  return (
    <button
      type="button"
      className="grid h-7 w-7 place-items-center rounded-sm text-mute transition-colors hover:bg-hairline-soft hover:text-ink disabled:pointer-events-none disabled:opacity-40"
      aria-label={tip}
      data-tooltip={tip}
      disabled={!latex.trim()}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(latex);
          setDone(true);
          onCopied();
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setDone(false), 1600);
        } catch { /* clipboard blocked */ }
      }}
    >
      {done ? (
        <svg viewBox="0 0 16 16" className="h-4 w-4 text-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
      ) : (
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><rect x="5.25" y="5.25" width="8" height="8" rx="1.75" /><path d="M10.75 5.25V3.5a1.25 1.25 0 0 0-1.25-1.25H3.5A1.25 1.25 0 0 0 2.25 3.5v6a1.25 1.25 0 0 0 1.25 1.25h1.75" /></svg>
      )}
    </button>
  );
}

function IconButton({ label, onClick, children, className = "grid" }: { label: string; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      className={`${className} h-6 w-6 place-items-center rounded-[4px] text-mute transition-colors hover:bg-hairline-soft hover:text-ink`}
      aria-label={label}
      data-tooltip={label}
      onClick={onClick}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    </button>
  );
}

function ZoomBar({ zoom, onChange, onReset }: { zoom: number; onChange: (z: number) => void; onReset: () => void }) {
  const { t } = useT();
  const min = 0.5;
  const max = 2.5;
  const trackRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const clampZoom = (z: number) => Math.max(min, Math.min(max, Math.round(z * 100) / 100));

  const updateFromPointer = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const pad = 2;
      const thumbW = 16;
      const usableW = Math.max(1, rect.width - pad * 2 - thumbW);
      const offsetX = Math.max(0, Math.min(usableW, clientX - rect.left - pad - thumbW / 2));
      const r = offsetX / usableW;
      const nextZoom = clampZoom(min + r * (max - min));
      onChange(nextZoom);
    },
    [onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    isDragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    updateFromPointer(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDragging.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(clampZoom(zoom - 0.05));
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(clampZoom(zoom + 0.05));
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(min);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(max);
    }
  };

  const ratio = Math.max(0, Math.min(1, (zoom - min) / (max - min)));

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={t("zoom.aria")}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(zoom * 100)}
      aria-valuetext={`${Math.round(zoom * 100)}%`}
      data-tooltip={t("zoom.tip")}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      onDoubleClick={onReset}
      className="relative flex h-[20px] w-28 cursor-pointer touch-none select-none items-center overflow-hidden rounded-full border border-hairline bg-hairline-soft p-[2px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-link dark:border-[#2e3135] dark:bg-[#18191c] sm:w-32"
    >
      {/* Filled progress track */}
      <div
        className="pointer-events-none absolute bottom-[2px] left-[2px] top-[2px] rounded-l-full bg-[#8e8e93] dark:bg-[#6e757c]"
        style={{
          width: `calc(${ratio} * (100% - 20px) + 8px)`,
        }}
      />
      {/* Thumb spanning the full interior height */}
      <div
        className="pointer-events-none absolute bottom-[2px] top-[2px] w-[16px] rounded-[4px] border border-black/10 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.18)] dark:border-white/10 dark:bg-[#ededef] dark:shadow-[0_1px_3px_rgba(0,0,0,0.5)]"
        style={{
          left: `calc(2px + ${ratio} * (100% - 20px))`,
        }}
      />
    </div>
  );
}

export default function EditorApp() {
  const { t } = useT();
  const latex = useStore($latex);
  const macrosSrc = useStore($macros);
  const currentId = useStore($currentId);
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState("");
  const [toast, setToast] = useState("");
  const [macrosOpen, setMacrosOpen] = useState(false);
  const [zoom, setZoom] = useState(() => {
    try {
      const z = parseFloat(localStorage.getItem("lee:output-zoom") || "1");
      return isNaN(z) ? 1 : Math.max(0.4, Math.min(2.5, z));
    } catch {
      return 1;
    }
  });
  const code = useRef<CodePaneHandle | null>(null);
  const toastTimer = useRef<number>(0);
  const [size, setSize] = useState(DEFAULT_SIZE);

  useEffect(() => {
    try {
      localStorage.setItem("lee:output-zoom", String(zoom));
    } catch { /* ignore */ }
  }, [zoom]);

  useEffect(() => {
    initStore();
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? "null");
      // The visual editor can't be shorter than one line of math plus its bars (MIN_VISUAL);
      // older saved layouts may hold a smaller value.
      if (saved && typeof saved === "object") {
        setSize((s) => ({
          ...s,
          ...saved,
          visual: Math.max(MIN_VISUAL, saved.visual ?? s.visual),
          output: saved.output ? Math.max(MIN_OUTPUT, saved.output) : 0,
        }));
      }
    } catch { /* ignore */ }
    const hashTitle = readHashTitle();
    const draftTitle = typeof localStorage !== "undefined" ? localStorage.getItem("lee:draft:title") : null;
    const id = new URLSearchParams(location.search).get("load");
    (async () => {
      if (id) {
        const e = await getEquation(id);
        if (e) { $latex.set(e.latex); $currentId.set(e.id); setTitle(e.title); }
      } else if (hashTitle !== null) {
        setTitle(hashTitle);
      } else if (draftTitle) {
        setTitle(draftTitle);
      }
      setReady(true);
    })();
    return () => clearTimeout(toastTimer.current);
  }, []);

  const handleTitleChange = (v: string) => {
    setTitle(v);
    try { localStorage.setItem("lee:draft:title", v); } catch { /* ignore */ }
  };

  // Persist pane sizes once dragging settles, not on every pointermove.
  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => {
      try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(size)); } catch { /* ignore */ }
    }, 300);
    return () => clearTimeout(id);
  }, [size, ready]);

  const macros = useMemo(() => parseMacros(macrosSrc), [macrosSrc]);
  // Render the output from a deferred copy so a long equation can't block typing:
  // React renders the preview in the background and drops stale renders.
  const deferredLatex = useDeferredValue(latex);
  const result = useMemo(() => renderLatex(deferredLatex, macros, true), [deferredLatex, macros]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2200);
  }, []);
  async function save() {
    const rec = await saveEquation({ id: currentId ?? undefined, latex, title });
    $currentId.set(rec.id);
    notify(t("editor.saved"));
  }
  function newEq() {
    $currentId.set(null);
    $latex.set("");
    setTitle("");
    try { localStorage.removeItem("lee:draft:title"); } catch { /* ignore */ }
    history.replaceState(null, "", "/");
  }

  // One listener for the page's lifetime; it always calls the latest save().
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const resize = (k: keyof typeof DEFAULT_SIZE, px: number) => setSize((s) => (s[k] === px ? s : { ...s, [k]: px }));
  const reset = (k: keyof typeof DEFAULT_SIZE) => resize(k, DEFAULT_SIZE[k]);
  const visual = useRef<PreviewPaneHandle | null>(null);
  const lastFocused = useRef<"visual" | "code">("visual");
  const registerCode = useCallback((h: CodePaneHandle) => { code.current = h; }, []);
  const registerVisual = useCallback((h: PreviewPaneHandle) => { visual.current = h; }, []);
  const insertSymbol = useCallback((text: string) => {
    if (lastFocused.current === "code" && code.current) {
      code.current.insert(text);
    } else {
      visual.current?.insert(text);
    }
  }, []);

  if (!ready) {
    return (
      <div
        className="mx-auto flex w-full max-w-[1800px] min-h-[calc(100dvh-125px)] flex-col px-3 pb-3 sm:px-4"
        style={{ "--w-code": `${size.code}px`, "--w-pal": `${size.palette}px`, "--h-vis": `${size.visual}px` } as React.CSSProperties}
      >
        <div className="sticky top-[57px] z-30 -mx-3 flex flex-wrap items-center gap-2 bg-canvas px-3 py-3 sm:-mx-4 sm:px-4">
          <div className="h-8 flex-1 rounded-sm border border-hairline bg-elevated/40 sm:max-w-md animate-pulse" />
          <div className="h-8 w-20 rounded-pill border border-hairline bg-elevated/40 animate-pulse" />
        </div>
        <div className="flex flex-1 flex-col gap-3 lg:min-h-[calc(100dvh-125px)] lg:flex-row lg:gap-0">
          <div className="card order-last min-h-[260px] flex-1 lg:order-none lg:w-(--w-code) lg:shrink-0 animate-pulse bg-elevated/20" />
          <div className="hidden lg:block w-3" />
          <div className="flex flex-1 flex-col gap-3 lg:gap-0">
            <div className="card min-h-[180px] shrink-0 animate-pulse bg-elevated/20 lg:h-(--h-vis)" />
            <div className="hidden lg:block h-3" />
            <div className="card min-h-[180px] flex-1 animate-pulse bg-elevated/20" />
            <div className="hidden lg:block h-3" />
          </div>
          <div className="hidden lg:block w-3" />
          <div className="card h-[520px] lg:h-auto lg:w-(--w-pal) lg:shrink-0 animate-pulse bg-elevated/20" />
        </div>
      </div>
    );
  }

  const vw = typeof window === "undefined" ? 1400 : window.innerWidth;
  const vh = typeof window === "undefined" ? 900 : window.innerHeight;

  return (
    <div
      className="mx-auto flex w-full max-w-[1800px] flex-col px-3 pb-3 sm:px-4"
      style={{ "--w-code": `${size.code}px`, "--w-pal": `${size.palette}px`, "--h-vis": `${size.visual}px` } as React.CSSProperties}
    >
      {/* Document bar: stays pinned under the site nav (57px) while the panes below scroll with the page. */}
      <div className="sticky top-[57px] z-30 -mx-3 flex flex-wrap items-center gap-2 bg-canvas px-3 py-3 sm:-mx-4 sm:px-4">
        {/* Title field and document actions share one bar. */}
        <div className="flex h-8 min-w-[220px] flex-1 items-center rounded-sm border border-hairline bg-elevated transition-colors focus-within:border-ink/40 sm:max-w-md">
          <svg viewBox="0 0 16 16" className="ml-2.5 h-3.5 w-3.5 shrink-0 text-faint" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 2.25H4.5A1.25 1.25 0 0 0 3.25 3.5v9a1.25 1.25 0 0 0 1.25 1.25h7a1.25 1.25 0 0 0 1.25-1.25V6L9 2.25Z" /><path d="M9 2.25V6h3.75" /></svg>
          <input
            className="h-full min-w-0 flex-1 bg-transparent px-2 text-[14px] text-ink outline-none placeholder:text-faint"
            placeholder={t("editor.titlePh")}
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            aria-label={t("editor.titleAria")}
          />
          <span className="h-4 w-px shrink-0 bg-hairline" aria-hidden="true" />
          <div className="flex shrink-0 items-center gap-0.5 px-1">
            <IconButton label={t("editor.new")} onClick={newEq}>
              <path d="M8 3.25v9.5M3.25 8h9.5" />
            </IconButton>
            <IconButton label={t("editor.share")} onClick={async () => { try { await navigator.clipboard.writeText(shareUrl(latex, title)); notify(t("editor.shareCopied")); } catch { /* clipboard blocked */ } }}>
              <path d="M6.75 9.25a2.75 2.75 0 0 0 3.9.05l1.9-1.9a2.75 2.75 0 0 0-3.9-3.9l-.85.85" /><path d="M9.25 6.75a2.75 2.75 0 0 0-3.9-.05l-1.9 1.9a2.75 2.75 0 0 0 3.9 3.9l.85-.85" />
            </IconButton>
            <IconButton label={t("editor.resetLayoutTitle")} onClick={() => setSize(DEFAULT_SIZE)} className="hidden lg:grid">
              <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="1.75" /><path d="M6.25 2.75v10.5M6.25 7.75h7.5" />
            </IconButton>
          </div>
        </div>
        <button className="btn" onClick={save} title="Ctrl/⌘ + S">{currentId ? t("editor.update") : t("editor.save")}</button>
        <div className="ml-auto flex items-center gap-2">
          <CopyMenu latex={latex} macros={macros} disabled={!!result.error || !latex.trim()} notify={notify} />
        </div>
      </div>

      {/* Panes. On desktop the row fills the viewport below the bars; when the middle
          column grows (tools drawer, extra lines) the page scrolls instead of anything
          shrinking. The side columns are taken out of the height calculation
          (absolute inset-0) and simply stretch to match the middle column. */}
      <div className="flex flex-col gap-3 lg:min-h-[calc(100dvh-125px)] lg:flex-row lg:gap-0">
        {/* LaTeX source + custom macros (one card). On mobile it sits below everything else. */}
        <div className="order-last flex min-h-[260px] min-w-0 flex-col lg:relative lg:order-none lg:min-h-0 lg:w-(--w-code) lg:shrink-0">
          <section className="card flex min-h-0 flex-1 flex-col overflow-hidden lg:absolute lg:inset-0">
            <div className="flex items-center justify-between gap-2 border-b border-hairline py-1 pl-4 pr-1.5">
              <h2 className="eyebrow">{t("pane.code")}</h2>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  className={`flex h-7 items-center gap-1 rounded-sm px-2 text-[12px] font-medium transition-colors hover:bg-hairline-soft hover:text-ink ${macrosOpen ? "bg-hairline-soft text-ink" : "text-mute"}`}
                  aria-expanded={macrosOpen}
                  aria-controls="macros-panel"
                  data-tooltip={t("macros.title")}
                  onClick={() => setMacrosOpen((o) => !o)}
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5 2.5 8 6 12.5M10 3.5l3.5 4.5-3.5 4.5" /></svg>
                  {t("macros.title")}
                </button>
                <CopyCodeButton latex={latex} onCopied={() => notify(t("pane.copied"))} />
              </div>
            </div>
            <div className="min-h-[160px] flex-1 overflow-hidden">
              <CodePane
                value={latex}
                onChange={setLatex}
                register={registerCode}
                onFocus={() => { lastFocused.current = "code"; }}
                error={result.error ? { message: result.error, position: result.position } : null}
              />
            </div>
            {result.error && (
              <p role="alert" className="max-h-28 shrink-0 overflow-auto border-t border-hairline bg-err-bg px-4 py-2 font-mono text-[12px] text-error-deep">{result.error}</p>
            )}
            {macrosOpen && (
              <div id="macros-panel" className="shrink-0 border-t border-hairline px-4 py-3">
                <p className="text-[12px] text-mute">{t("macros.helpBefore")} <code className="font-mono">\name:expansion</code>. {t("macros.helpAfter")}</p>
                <textarea className="input mt-2 h-24 w-full resize-y font-mono text-[13px]" value={macrosSrc} onChange={(e) => $macros.set(e.target.value)} aria-label={t("macros.title")} spellCheck={false} />
              </div>
            )}
          </section>
        </div>

        <Splitter axis="col" dir={1} size={size.code} min={240} max={Math.max(320, vw - 760)} onResize={(n) => resize("code", n)} onReset={() => reset("code")} label={t("split.code")} />

        {/* Visual editor + rendered output */}
        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:gap-0">
          {/* Height comes from the card inside (--h-vis); the tools drawer opens below it
              in normal flow and pushes the output card down rather than covering it. */}
          <div className="relative flex shrink-0 flex-col">
            <PreviewPane value={latex} onChange={setLatex} register={registerVisual} onFocus={() => { lastFocused.current = "visual"; }} />
          </div>
          <Splitter axis="row" dir={1} size={size.visual} min={MIN_VISUAL} max={Math.max(200, vh - 340)} onResize={(n) => resize("visual", n)} onReset={() => reset("visual")} label={t("split.visual")} />
          {/* Fixed size on desktop: whatever the viewport leaves below the visual editor's
              set height. Opening the drawer moves it down, it never resizes it. */}
          <section
            className={`card flex min-h-[180px] flex-1 flex-col overflow-hidden lg:min-h-0 lg:flex-none ${size.output ? "" : "lg:h-[max(160px,calc(100dvh-137px-var(--h-vis)))]"}`}
            style={size.output ? { height: `${size.output}px` } : undefined}
          >
            <div className="flex items-center justify-between border-b border-hairline py-1.5 pl-4 pr-3">
              <h2 className="eyebrow">{t("pane.output")}</h2>
              {/* Zoom controls matching UI reference design */}
              <ZoomBar zoom={zoom} onChange={setZoom} onReset={() => setZoom(1)} />
            </div>
            <div className="grid min-h-0 flex-1 place-items-center overflow-auto p-4 text-[28px] text-ink" aria-live="polite">
              {result.html ? (
                <div
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "center center",
                    transition: "transform 0.15s ease-out",
                  }}
                  dangerouslySetInnerHTML={{ __html: result.html }}
                />
              ) : (
                <span className="text-base text-faint">{result.error ? t("pane.fixError") : t("pane.startTyping")}</span>
              )}
            </div>
          </section>
          <Splitter
            axis="row"
            dir={1}
            size={size.output || Math.round(Math.max(MIN_OUTPUT, vh - 137 - size.visual))}
            min={MIN_OUTPUT}
            max={Math.max(800, vh * 2)}
            onResize={(n) => resize("output", n)}
            onReset={() => reset("output")}
            label={t("split.output")}
          />
        </div>

        <Splitter axis="col" dir={-1} size={size.palette} min={260} max={Math.max(360, vw - 760)} onResize={(n) => resize("palette", n)} onReset={() => reset("palette")} label={t("split.palette")} />

        <div className="flex h-[520px] min-w-0 flex-col lg:relative lg:h-auto lg:min-h-0 lg:w-(--w-pal) lg:shrink-0">
          <div className="flex h-full min-h-0 flex-col lg:absolute lg:inset-0">
            <SymbolPalette onInsert={insertSymbol} />
          </div>
        </div>
      </div>

      <div role="status" className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-on-ink transition-opacity ${toast ? "opacity-100" : "pointer-events-none opacity-0"}`}>{toast}</div>
    </div>
  );
}
