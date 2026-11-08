import { localePath, type Lang } from "./locales";
import { CONTACT_EMAIL } from "./site";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Render the tiny inline markup used in page content: `code`, **bold**, [text](/path). */
export function inline(src: string, lang: Lang): string {
  return esc(src.replaceAll("{email}", CONTACT_EMAIL))
    .replace(/`([^`]+)`/g, '<code class="font-mono text-ink">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="text-ink">$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text: string, href: string) => {
      const url = href.startsWith("/") ? localePath(lang, href) : href;
      return `<a class="text-link hover:underline" href="${url}">${text}</a>`;
    });
}

/** Plain text version (for JSON-LD and meta tags). */
export function plain(src: string): string {
  return src.replaceAll("{email}", CONTACT_EMAIL).replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
