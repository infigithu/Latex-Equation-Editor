import { atom } from "nanostores";
import { readHashEq } from "./share";

export const DEFAULT_LATEX = String.raw`\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}`;
const DRAFT_KEY = "lee:draft";
const MACRO_KEY = "lee:macros";

function safeGet(k: string): string | null {
  try { return localStorage.getItem(k); } catch { return null; }
}
function safeSet(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* storage unavailable */ }
}

export const $latex = atom<string>(DEFAULT_LATEX);
/** id of the saved library entry being edited, or null for an unsaved draft */
export const $currentId = atom<string | null>(null);
export const $macros = atom<string>(String.raw`\RR:\mathbb{R}
\vec:\mathbf{#1}`);

let initialised = false;
/** Call once on the client. Priority: share link > ?load=id handled by editor > saved draft. */
export function initStore() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  const shared = readHashEq();
  const draft = safeGet(DRAFT_KEY);
  $latex.set(shared ?? draft ?? DEFAULT_LATEX);
  const m = safeGet(MACRO_KEY);
  if (m !== null) $macros.set(m);
  // Persist drafts off the keystroke path: a synchronous localStorage write per key
  // adds up with long equations. Flush on tab hide so nothing is lost.
  let pending: number | undefined;
  const flush = () => { clearTimeout(pending); pending = undefined; safeSet(DRAFT_KEY, $latex.get()); };
  $latex.listen(() => { clearTimeout(pending); pending = window.setTimeout(flush, 400); });
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden && pending !== undefined) flush(); });
  $macros.listen((v) => safeSet(MACRO_KEY, v));
}

/** Parse "\name:expansion" lines into a KaTeX macros object. */
export function parseMacros(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of src.split("\n")) {
    const i = line.indexOf(":");
    if (i < 2 || !line.startsWith("\\")) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return out;
}
