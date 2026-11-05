import { renderLatex } from "./render";
import katexCss from "katex/dist/katex.min.css?inline";

export type CopyFormat =
  | "latex" | "inline" | "display" | "bracket" | "markdown" | "mathml" | "html";

export function formatText(latex: string, f: CopyFormat, mathml: () => string, html: () => string): string {
  switch (f) {
    case "latex": return latex;
    case "inline": return `$${latex}$`;
    case "display": return `$$\n${latex}\n$$`;
    case "bracket": return `\\[\n${latex}\n\\]`;
    case "markdown": return `$$${latex}$$`;
    case "mathml": return mathml();
    case "html": return html();
  }
}

export async function copyText(text: string, html?: string) {
  if (html && "ClipboardItem" in window) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([text], { type: "text/plain" }),
          "text/html": new Blob([html], { type: "text/html" }),
        }),
      ]);
      return;
    } catch {
      /* rich clipboard refused: fall back to plain text */
    }
  }
  await navigator.clipboard.writeText(text);
}

export interface ImageOptions {
  scale: number; // 1-4
  padding: number;
  color: string;
  background: string | null; // null = transparent
}

const fontFiles = import.meta.glob("/node_modules/katex/dist/fonts/*.woff2", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

let cssWithFonts: Promise<string> | null = null;
function embeddedCss(): Promise<string> {
  cssWithFonts ??= (async () => {
    let css = katexCss as string;
    const map = new Map<string, string>();
    for (const [path, url] of Object.entries(fontFiles)) map.set(path.split("/").pop()!, url);
    const refs = [...css.matchAll(/url\(([^)]*?([\w-]+\.woff2))\)/g)];
    for (const m of refs) {
      const url = map.get(m[2]);
      if (!url) continue;
      const buf = await (await fetch(url)).arrayBuffer();
      let bin = "";
      new Uint8Array(buf).forEach((b) => (bin += String.fromCharCode(b)));
      css = css.split(m[0]).join(`url(data:font/woff2;base64,${btoa(bin)})`);
    }
    // drop non-woff2 fallbacks, which we have no data for
    css = css.replace(/,\s*url\([^)]*\.(woff|ttf)\)\s*format\("[^"]*"\)/g, "");
    return css;
  })();
  return cssWithFonts;
}

/** Build a self-contained SVG (fonts embedded) from rendered KaTeX. */
export async function toSvg(latex: string, macros: Record<string, string>, o: ImageOptions) {
  const r = renderLatex(latex, macros, true);
  if (r.error) throw new Error(r.error);
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-9999px;top:0;font-size:32px;display:inline-block;";
  host.innerHTML = `<style>.katex-display{margin:0!important}</style>` + r.html;
  document.body.appendChild(host);
  await document.fonts.ready;
  const target = host.querySelector(".katex-display") ?? host.querySelector(".katex")!;
  const box = target.getBoundingClientRect();
  const used = new Set<string>();
  host.querySelectorAll("*").forEach((el) => {
    const f = getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim();
    if (f.startsWith("KaTeX")) used.add(f);
  });
  const w = Math.ceil(box.width) + o.padding * 2;
  const h = Math.ceil(box.height) + o.padding * 2;
  const inner = r.html;
  host.remove();
  const css = (await embeddedCss()).replace(/@font-face\{[^}]*\}/g, (m) => {
    const fam = m.match(/font-family:\s*"?([\w-]+)"?/)?.[1];
    return fam && used.has(fam) ? m : "";
  }) + ".katex-display{margin:0!important}";
  const bg = o.background ? `<rect width="100%" height="100%" fill="${o.background}"/>` : "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * o.scale}" height="${h * o.scale}" viewBox="0 0 ${w} ${h}">` +
    bg +
    `<foreignObject x="${o.padding}" y="${o.padding}" width="${w - o.padding * 2 + 4}" height="${h - o.padding * 2 + 2}">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="font-size:32px;color:${o.color};"><style>${css}</style>${inner}</div>` +
    `</foreignObject></svg>`;
  return { svg, width: w * o.scale, height: h * o.scale };
}

export async function toPngBlob(latex: string, macros: Record<string, string>, o: ImageOptions): Promise<Blob> {
  const { svg, width, height } = await toSvg(latex, macros, o);
  const img = new Image();
  const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error("Could not rasterise equation"));
    img.src = url;
  });
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  c.getContext("2d")!.drawImage(img, 0, 0, width, height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("PNG failed"))), "image/png"));
}

export function download(name: string, data: Blob | string, type = "text/plain") {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
