export function encodeEq(latex: string): string {
  return btoa(unescape(encodeURIComponent(latex))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeEq(s: string): string | null {
  try {
    const b = s.replace(/-/g, "+").replace(/_/g, "/");
    return decodeURIComponent(escape(atob(b + "=".repeat((4 - (b.length % 4)) % 4))));
  } catch {
    return null;
  }
}
export function shareUrl(latex: string, title?: string): string {
  const origin = typeof location !== "undefined" ? location.origin : "";
  const eq = `eq=${encodeEq(latex)}`;
  const t = title?.trim() ? `&title=${encodeURIComponent(title.trim())}` : "";
  return `${origin}/#${eq}${t}`;
}
export function readHashEq(): string | null {
  if (typeof location === "undefined") return null;
  const hash = location.hash.startsWith("#") ? location.hash.slice(1) : location.hash;
  const m = hash.match(/(?:^|&)eq=([^&]+)/) || location.search.match(/[?&]eq=([^&]+)/);
  return m ? decodeEq(m[1]) : null;
}
export function readHashTitle(): string | null {
  if (typeof location === "undefined") return null;
  const hash = location.hash.startsWith("#") ? location.hash.slice(1) : location.hash;
  const m = hash.match(/(?:^|&)title=([^&]+)/) || location.search.match(/[?&]title=([^&]+)/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1].replace(/\+/g, " "));
  } catch {
    return null;
  }
}
