import { useEffect, useMemo, useRef, useState } from "react";
import { deleteEquation, duplicateEquation, exportAll, importAll, listEquations, saveEquation, type SavedEquation } from "../../lib/db";
import { renderLatex } from "../../lib/render";
import { download } from "../../lib/exporters";
import { parseMacros } from "../../lib/store";
import { shareUrl } from "../../lib/share";
import { useT } from "../../lib/useT";
import { localePath } from "../../lib/locales";
import { confirmDialog, promptDialog } from "../../lib/dialog";

export default function LibraryApp() {
  const { t, lang } = useT();
  const home = localePath(lang, "/");
  const [items, setItems] = useState<SavedEquation[] | null>(null);
  const [q, setQ] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [msg, setMsg] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const macros = useMemo(() => {
    try { return parseMacros(localStorage.getItem("lee:macros") ?? ""); } catch { return {}; }
  }, []);

  const refresh = async () => setItems(await listEquations());
  useEffect(() => { refresh(); }, []);

  // Close three-dot menu on click outside or escape
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-menu-root]")) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (items ?? []).filter(
      (e) =>
        (!onlyFav || e.favorite) &&
        (!term ||
          e.latex.toLowerCase().includes(term) ||
          e.title.toLowerCase().includes(term) ||
          e.tags.some((x) => x.toLowerCase().includes(term)))
    );
  }, [items, q, onlyFav]);

  async function copy(e: SavedEquation) {
    try {
      await navigator.clipboard.writeText(e.latex);
      setMsg(t("lib.copied"));
      setTimeout(() => setMsg(""), 1800);
    } catch { /* clipboard blocked */ }
  }

  async function share(e: SavedEquation) {
    try {
      await navigator.clipboard.writeText(shareUrl(e.latex, e.title));
      setMsg(t("editor.shareCopied") || "Link copied!");
      setTimeout(() => setMsg(""), 1800);
    } catch { /* clipboard blocked */ }
  }

  async function addTag(e: SavedEquation) {
    const tag = await promptDialog(t("lib.addTag"));
    if (tag?.trim()) {
      await saveEquation({ ...e, tags: [...new Set([...e.tags, tag.trim()])] });
      refresh();
    }
  }

  async function handleExport() {
    const confirmed = await confirmDialog(
      "Download all your saved equations as a JSON file. Use it as a backup or to move equations to another device.",
      {
        title: "Export Equations",
        ok: "Export",
        cancel: "Cancel",
      }
    );
    if (!confirmed) return;
    download("equations.json", await exportAll(), "application/json");
  }

  async function handleImport() {
    const confirmed = await confirmDialog(
      "Upload equations from a JSON backup file. All valid equations will be safely added to your library.",
      {
        title: "Import Equations",
        ok: "Choose File",
        cancel: "Cancel",
      }
    );
    if (!confirmed) return;
    file.current?.click();
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{t("lib.eyebrow")}</p>
          <h1 className="heading mt-2">{t("lib.heading")}</h1>
          <p className="mt-1">{t("lib.intro")} {items ? t("lib.count", { n: items.length }) : ""}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* New Equation Button with icon and hover expansion */}
          <a
            href={home}
            className="group relative flex h-9 items-center rounded-full border border-hairline bg-elevated px-2.5 text-[13px] font-medium text-ink shadow-xs transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-ink/40 hover:bg-hairline-soft focus-visible:ring-2 focus-visible:ring-ink"
            aria-label={t("lib.new")}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 3.25v9.5M3.25 8h9.5" />
            </svg>
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:max-w-[140px] group-hover:pl-2 group-hover:opacity-100 group-focus-visible:max-w-[140px] group-focus-visible:pl-2 group-focus-visible:opacity-100">
              {t("lib.new")}
            </span>
          </a>

          {/* Export Button with icon and hover expansion */}
          <button
            type="button"
            className="group relative flex h-9 cursor-pointer items-center rounded-full border border-hairline bg-elevated px-2.5 text-[13px] font-medium text-ink shadow-xs transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-ink/40 hover:bg-hairline-soft focus-visible:ring-2 focus-visible:ring-ink"
            onClick={handleExport}
            aria-label={t("lib.export")}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.75 10.5v2.25a1 1 0 0 0 1 1h8.5a1 1 0 0 0 1-1V10.5" />
              <path d="M8 9.5V2.25M5.25 5L8 2.25 10.75 5" />
            </svg>
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:max-w-[140px] group-hover:pl-2 group-hover:opacity-100 group-focus-visible:max-w-[140px] group-focus-visible:pl-2 group-focus-visible:opacity-100">
              {t("lib.export")}
            </span>
          </button>

          {/* Import Button with icon and hover expansion */}
          <button
            type="button"
            className="group relative flex h-9 cursor-pointer items-center rounded-full border border-hairline bg-elevated px-2.5 text-[13px] font-medium text-ink shadow-xs transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-ink/40 hover:bg-hairline-soft focus-visible:ring-2 focus-visible:ring-ink"
            onClick={handleImport}
            aria-label={t("lib.import")}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.75 10.5v2.25a1 1 0 0 0 1 1h8.5a1 1 0 0 0 1-1V10.5" />
              <path d="M8 2.25v7.25M5.25 7l2.75 2.75L10.75 7" />
            </svg>
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:max-w-[140px] group-hover:pl-2 group-hover:opacity-100 group-focus-visible:max-w-[140px] group-focus-visible:pl-2 group-focus-visible:opacity-100">
              {t("lib.import")}
            </span>
          </button>

          <input ref={file} type="file" accept="application/json" hidden onChange={async (ev) => {
            const f = ev.target.files?.[0]; if (!f) return;
            try { setMsg(t("lib.imported", { n: await importAll(await f.text()) })); refresh(); } catch { setMsg(t("lib.importFailed")); }
            ev.target.value = "";
          }} />
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <input className="input w-full max-w-sm" type="search" placeholder={t("lib.searchPh")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("lib.searchAria")} />
        <button className="chip" aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>★ {t("lib.favorites")}</button>
        {msg && <span role="status" className="text-mute">{msg}</span>}
      </div>

      {items === null ? <p className="text-mute">{t("lib.loading")}</p> : shown.length === 0 ? (
        <div className="card grid place-items-center gap-3 px-6 py-16 text-center">
          <p className="subheading">{items.length ? t("lib.noMatches") : t("lib.empty")}</p>
          <p>{items.length ? t("lib.tryAnother") : t("lib.emptyHint")}</p>
          {!items.length && <a className="btn-pill" href={home}>{t("lib.openEditor")}</a>}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((e) => (
            <li key={e.id} className="card flex flex-col overflow-visible">
              <a href={`${home}?load=${e.id}`} className="grid min-h-[130px] place-items-center overflow-auto p-4 text-[22px] text-ink" aria-label={t("lib.open", { title: e.title || t("lib.untitled") })}
                dangerouslySetInnerHTML={{ __html: renderLatex(e.latex, macros, true).html || `<span class="text-error">${t("lib.invalid")}</span>` }} />
              <div className="border-t border-hairline p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-ink">{e.title || t("lib.untitled")}</p>
                  <button className="text-lg leading-none" aria-label={e.favorite ? t("lib.unfavorite") : t("lib.favorite")} data-tooltip={e.favorite ? t("lib.unfavorite") : t("lib.favorite")} aria-pressed={e.favorite} onClick={async () => { await saveEquation({ ...e, favorite: !e.favorite }); refresh(); }}>{e.favorite ? "★" : "☆"}</button>
                </div>
                <p className="mt-1 truncate font-mono text-[12px] text-mute">{e.latex}</p>
                {e.tags.length > 0 && <p className="mt-2 flex flex-wrap gap-1">{e.tags.map((tag) => <span key={tag} className="rounded-full border border-hairline px-2 text-[12px]">{tag}</span>)}</p>}
                
                {/* Actions row: Keep only Share and Copy accessible, with Three-dot menu for other actions */}
                <div className="mt-3 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    {/* Share button */}
                    <button
                      type="button"
                      className="btn flex items-center gap-1.5 !px-2.5"
                      onClick={() => share(e)}
                      data-tooltip={t("editor.share") || "Share equation link"}
                      aria-label="Share equation link"
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M6.75 9.25a2.75 2.75 0 0 0 3.9.05l1.9-1.9a2.75 2.75 0 0 0-3.9-3.9l-.85.85" />
                        <path d="M9.25 6.75a2.75 2.75 0 0 0-3.9-.05l-1.9 1.9a2.75 2.75 0 0 0 3.9 3.9l.85-.85" />
                      </svg>
                      <span>{t("editor.share") || "Share"}</span>
                    </button>

                    {/* Copy LaTeX button */}
                    <button
                      type="button"
                      className="btn flex items-center gap-1.5 !px-2.5"
                      onClick={() => copy(e)}
                      data-tooltip={t("lib.copy")}
                      aria-label={t("lib.copy")}
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
                        <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
                        <path d="M10.75 5.25V3.5a1.25 1.25 0 0 0-1.25-1.25H3.5A1.25 1.25 0 0 0 2.25 3.5v6a1.25 1.25 0 0 0 1.25 1.25h1.75" />
                      </svg>
                      <span>{t("lib.copy")}</span>
                    </button>
                  </div>

                  {/* Three-dot menu */}
                  <div className="relative" data-menu-root>
                    <button
                      type="button"
                      className="grid h-8 w-8 place-items-center rounded-sm text-mute transition-colors hover:bg-hairline-soft hover:text-ink focus-visible:ring-2 focus-visible:ring-ink"
                      onClick={() => setOpenMenu(openMenu === e.id ? null : e.id)}
                      data-tooltip="More options"
                      aria-label="More options"
                      aria-expanded={openMenu === e.id}
                    >
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                        <circle cx="8" cy="3.5" r="1.25" />
                        <circle cx="8" cy="8" r="1.25" />
                        <circle cx="8" cy="12.5" r="1.25" />
                      </svg>
                    </button>

                    {openMenu === e.id && (
                      <div
                        className="absolute right-0 bottom-full z-40 mb-1.5 min-w-[140px] rounded-md border border-hairline bg-elevated p-1 shadow-float"
                        role="menu"
                      >
                        <a
                          href={`${home}?load=${e.id}`}
                          className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13px] text-ink hover:bg-hairline-soft"
                          role="menuitem"
                          onClick={() => setOpenMenu(null)}
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-mute" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M11 2.5l2.5 2.5L5 13.5H2.5V11L11 2.5z" /></svg>
                          {t("lib.edit")}
                        </a>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13px] text-ink hover:bg-hairline-soft"
                          role="menuitem"
                          onClick={() => { setOpenMenu(null); addTag(e); }}
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-mute" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2.5 8.5V2.5h6l5 5-6 6-5-5z" /><circle cx="5" cy="5" r="1" fill="currentColor" /></svg>
                          {t("lib.tag")}
                        </button>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13px] text-ink hover:bg-hairline-soft"
                          role="menuitem"
                          onClick={async () => { setOpenMenu(null); await duplicateEquation(e.id); refresh(); }}
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-mute" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="5" y="5" width="8" height="8" rx="1.5" /><path d="M11 5V3a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 0 2 3v6a1.5 1.5 0 0 0 1.5 1.5H5" /></svg>
                          {t("lib.duplicate")}
                        </button>
                        <div className="my-1 border-t border-hairline" />
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13px] text-error hover:bg-err-bg"
                          role="menuitem"
                          onClick={async () => {
                            setOpenMenu(null);
                            if (await confirmDialog(t("lib.confirmDelete"))) {
                              await deleteEquation(e.id);
                              refresh();
                            }
                          }}
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 4.5h10M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5v8.5a1.5 1.5 0 0 0 1.5 1.5h4a1.5 1.5 0 0 0 1.5-1.5V4.5" /></svg>
                          {t("lib.delete")}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
