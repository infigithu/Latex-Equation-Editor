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
export function shareUrl(latex: string): string {
  return `${location.origin}/#eq=${encodeEq(latex)}`;
}
export function readHashEq(): string | null {
  const m = location.hash.match(/eq=([^&]+)/);
  return m ? decodeEq(m[1]) : null;
}
