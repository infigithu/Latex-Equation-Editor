import { useEffect, useMemo, useRef, useState } from "react";
import { deleteEquation, duplicateEquation, exportAll, importAll, listEquations, saveEquation, type SavedEquation } from "../../lib/db";
import { renderLatex } from "../../lib/render";
import { download } from "../../lib/exporters";
import { parseMacros } from "../../lib/store";
import { useT } from "../../lib/useT";
import { confirmDialog, promptDialog } from "../../lib/dialog";

export default function LibraryApp() {
  const { t } = useT();
  const [items, setItems] = useState<SavedEquation[] | null>(null);
  const [q, setQ] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const macros = useMemo(() => {
    try { return parseMacros(localStorage.getItem("lee:macros") ?? ""); } catch { return {}; }
  }, []);

  const refresh = async () => setItems(await listEquations());
  useEffect(() => { refresh(); }, []);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (items ?? []).filter((e) => (!onlyFav || e.favorite) && (!t || e.latex.toLowerCase().includes(t) || e.title.toLowerCase().includes(t) || e.tags.some((x) => x.toLowerCase().includes(t))));
  }, [items, q, onlyFav]);

  async function copy(e: SavedEquation) {
    await navigator.clipboard.writeText(e.latex);
    setMsg(t("lib.copied")); setTimeout(() => setMsg(""), 1800);
  }
  async function addTag(e: SavedEquation) {
    const tag = await promptDialog(t("lib.addTag"));
    if (tag?.trim()) { await saveEquation({ ...e, tags: [...new Set([...e.tags, tag.trim()])] }); refresh(); }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{t("lib.eyebrow")}</p>
          <h1 className="heading mt-2">{t("lib.heading")}</h1>
          <p className="mt-1">{t("lib.intro")} {items ? t("lib.count", { n: items.length }) : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn primary" href="/">{t("lib.new")}</a>
          <button className="btn" onClick={async () => download("equations.json", await exportAll(), "application/json")}>{t("lib.export")}</button>
          <button className="btn" onClick={() => file.current?.click()}>{t("lib.import")}</button>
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
          {!items.length && <a className="btn-pill" href="/">{t("lib.openEditor")}</a>}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((e) => (
            <li key={e.id} className="card flex flex-col overflow-hidden">
              <a href={`/?load=${e.id}`} className="grid min-h-[130px] place-items-center overflow-auto p-4 text-[22px] text-ink" aria-label={t("lib.open", { title: e.title || t("lib.untitled") })}
                dangerouslySetInnerHTML={{ __html: renderLatex(e.latex, macros, true).html || `<span class="text-error">${t("lib.invalid")}</span>` }} />
              <div className="border-t border-hairline p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-ink">{e.title || t("lib.untitled")}</p>
                  <button className="text-lg leading-none" aria-label={e.favorite ? t("lib.unfavorite") : t("lib.favorite")} title={e.favorite ? t("lib.unfavorite") : t("lib.favorite")} aria-pressed={e.favorite} onClick={async () => { await saveEquation({ ...e, favorite: !e.favorite }); refresh(); }}>{e.favorite ? "★" : "☆"}</button>
                </div>
                <p className="mt-1 truncate font-mono text-[12px] text-mute">{e.latex}</p>
                {e.tags.length > 0 && <p className="mt-2 flex flex-wrap gap-1">{e.tags.map((tag) => <span key={tag} className="rounded-full border border-hairline px-2 text-[12px]">{tag}</span>)}</p>}
                <div className="mt-3 flex flex-wrap gap-1">
                  <button className="btn" onClick={() => copy(e)}>{t("lib.copy")}</button>
                  <a className="btn" href={`/?load=${e.id}`}>{t("lib.edit")}</a>
                  <button className="btn" onClick={() => addTag(e)}>{t("lib.tag")}</button>
                  <button className="btn" onClick={async () => { await duplicateEquation(e.id); refresh(); }}>{t("lib.duplicate")}</button>
                  <button className="btn danger" onClick={async () => { if (await confirmDialog(t("lib.confirmDelete"))) { await deleteEquation(e.id); refresh(); } }}>{t("lib.delete")}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
