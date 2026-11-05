/**
 * Shrink rendered math so it always fits inside its box instead of spilling out or
 * overlapping neighbours. Each target is the inner element (the rendered KaTeX); its
 * parent is the box. One shared ResizeObserver re-fits when boxes change size.
 */
const PAD = 8; // breathing room inside the box, px

function paintedRect(el: HTMLElement) {
  let l = Infinity, t = Infinity, rt = -Infinity, b = -Infinity;
  const add = (q: DOMRect) => {
    if (!q.width && !q.height) return;
    l = Math.min(l, q.left); t = Math.min(t, q.top); rt = Math.max(rt, q.right); b = Math.max(b, q.bottom);
  };
  const root = el.querySelector(".katex-html") ?? el;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent?.trim()) continue;
    range.selectNodeContents(n);
    add(range.getBoundingClientRect());
  }
  root.querySelectorAll("svg, .frac-line, .hline, .hdashline, .overline-line, .underline-line, .fbox, .boxpad, .stretchy").forEach((e) => add(e.getBoundingClientRect()));
  if (l === Infinity) return el.getBoundingClientRect();
  return new DOMRect(l, t, rt - l, b - t);
}

export function fitToParent(el: HTMLElement) {
  const box = el.parentElement;
  if (!box) return;
  el.style.transform = "";
  const cs = getComputedStyle(box);
  const availW = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - PAD;
  const availH = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - PAD;
  // KaTeX paints outside its own box (tall matrices, vlists, delimiters), so measure
  // the union of what is actually drawn (glyphs and SVG delimiters/lines), skipping
  // the invisible struts KaTeX uses for vertical layout.
  const r = paintedRect(el);
  const w = r.width;
  const h = r.height;
  if (!w || !h || availW <= 0 || availH <= 0) return;
  const k = Math.min(1, availW / w, availH / h);
  const sc = Math.max(0.25, k);
  // Scale about the element's own centre (transform-origin: center), then move the
  // painted content's centre onto the box's centre. Overflowing grid items are start-
  // aligned, so the element's own centre is not necessarily the box's centre.
  const own = el.getBoundingClientRect();
  const bx = box.getBoundingClientRect();
  const cx = own.left + own.width / 2, cy = own.top + own.height / 2;
  const px = r.left + r.width / 2, py = r.top + r.height / 2;
  const tx = bx.left + bx.width / 2 - cx - sc * (px - cx);
  const ty = bx.top + bx.height / 2 - cy - sc * (py - cy);
  const parts: string[] = [];
  if (Math.abs(tx) > 0.5 || Math.abs(ty) > 0.5) parts.push(`translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`);
  if (k < 1) parts.push(`scale(${sc.toFixed(3)})`);
  el.style.transform = parts.join(" ");
}

let ro: ResizeObserver | null = null;
const targets = new WeakMap<Element, HTMLElement>();

/** Fit now and keep it fitted. Returns a cleanup function. */
export function keepFitted(el: HTMLElement): () => void {
  fitToParent(el);
  const box = el.parentElement;
  if (!box || typeof ResizeObserver === "undefined") return () => {};
  ro ??= new ResizeObserver((entries) => {
    for (const e of entries) {
      const t = targets.get(e.target);
      if (t) fitToParent(t);
    }
  });
  targets.set(box, el);
  ro.observe(box);
  // Web fonts change glyph widths once loaded.
  document.fonts?.ready.then(() => fitToParent(el));
  return () => { ro?.unobserve(box); targets.delete(box); };
}
