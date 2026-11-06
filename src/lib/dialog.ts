// Themed replacements for window.confirm / window.prompt (async).
type Opts = { ok?: string; cancel?: string; defaultValue?: string; title?: string };

const CSS = `
.lee-dlg-back{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.45);backdrop-filter:blur(2px);animation:lee-dlg-fade .12s ease-out}
.lee-dlg{width:100%;max-width:400px;background:var(--color-elevated);color:var(--color-ink);border:1px solid var(--color-hairline);border-radius:var(--radius-md);box-shadow:var(--shadow-float);padding:20px;font-family:var(--font-sans);animation:lee-dlg-pop .14s ease-out}
.lee-dlg h2{margin:0 0 6px;font-size:16px;font-weight:600;letter-spacing:-.2px}
.lee-dlg p{margin:0;font-size:14px;line-height:1.5;color:var(--color-body)}
.lee-dlg input{margin-top:12px;width:100%;box-sizing:border-box;padding:8px 10px;font:inherit;font-size:14px;color:var(--color-ink);background:var(--color-canvas);border:1px solid var(--color-hairline);border-radius:var(--radius-sm);outline:none}
.lee-dlg input:focus{border-color:var(--color-link);box-shadow:0 0 0 3px var(--color-link-soft)}
.lee-dlg-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:20px}
.lee-dlg-actions button{cursor:pointer;font:inherit;font-size:14px;font-weight:500;padding:7px 16px;border-radius:var(--radius-pill);border:1px solid var(--color-hairline);background:var(--color-elevated);color:var(--color-ink)}
.lee-dlg-actions button:hover{background:var(--color-hairline-soft)}
.lee-dlg-actions button.ok{background:var(--color-ink);color:var(--color-on-ink);border-color:var(--color-ink)}
.lee-dlg-actions button.ok:hover{opacity:.85;background:var(--color-ink)}
@keyframes lee-dlg-fade{from{opacity:0}to{opacity:1}}
@keyframes lee-dlg-pop{from{opacity:0;transform:scale(.96) translateY(4px)}to{opacity:1;transform:none}}
`;

function open<T>(message: string, withInput: boolean, o: Opts, cancelVal: T, okVal: (v: string) => T): Promise<T> {
  if (!document.getElementById("lee-dlg-css")) {
    const s = document.createElement("style");
    s.id = "lee-dlg-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const prev = document.activeElement as HTMLElement | null;
  return new Promise((resolve) => {
    const back = document.createElement("div");
    back.className = "lee-dlg-back";
    const box = document.createElement("div");
    box.className = "lee-dlg";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    if (o.title) { const h = document.createElement("h2"); h.textContent = o.title; box.appendChild(h); }
    const p = document.createElement("p");
    p.textContent = message;
    box.appendChild(p);
    let input: HTMLInputElement | null = null;
    if (withInput) {
      input = document.createElement("input");
      input.value = o.defaultValue ?? "";
      box.appendChild(input);
    }
    const actions = document.createElement("div");
    actions.className = "lee-dlg-actions";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = o.cancel ?? "Cancel";
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "ok";
    ok.textContent = o.ok ?? "OK";
    actions.append(cancel, ok);
    box.appendChild(actions);
    back.appendChild(box);
    document.body.appendChild(back);
    (input ?? ok).focus();
    input?.select();

    const done = (v: T) => {
      document.removeEventListener("keydown", onKey, true);
      back.remove();
      prev?.focus?.();
      resolve(v);
    };
    const accept = () => done(okVal(input ? input.value : ""));
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(cancelVal); }
      else if (e.key === "Enter" && document.activeElement !== cancel) { e.preventDefault(); e.stopPropagation(); accept(); }
      else if (e.key === "Tab") {
        const f = [...box.querySelectorAll<HTMLElement>("input,button")];
        const i = f.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    }
    document.addEventListener("keydown", onKey, true);
    cancel.onclick = () => done(cancelVal);
    ok.onclick = accept;
    back.addEventListener("mousedown", (e) => { if (e.target === back) done(cancelVal); });
  });
}

export const confirmDialog = (message: string, o: Opts = {}) => open<boolean>(message, false, o, false, () => true);
export const promptDialog = (message: string, o: Opts = {}) => open<string | null>(message, true, o, null, (v) => v);
