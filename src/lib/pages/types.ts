/**
 * Long-form, per-language page content (server-rendered, never shipped to the browser).
 * Every language file must satisfy PageContent, so TypeScript flags anything left untranslated.
 *
 * Strings support a tiny inline markup: `code`, **bold** and [text](/path). Internal paths
 * are re-pointed to the page's own language; "{email}" becomes the contact address.
 */
export interface Meta {
  /** <title> and og:title. Written for what people search in that language, not a literal translation. */
  title: string;
  description: string;
  /** Comma-separated search phrases used in that language/market. */
  keywords?: string;
}

export interface Faq { q: string; a: string }

export type Block =
  | { h2: string; id?: string }
  | { p: string }
  | { ul: string[] }
  /** KaTeX display math (LaTeX source, language-independent) */
  | { math: string }
  /** Source code sample, shown verbatim */
  | { pre: string };

export interface PageContent {
  meta: {
    home: Meta;
    symbols: Meta;
    examples: Meta;
    library: Meta;
    about: Meta;
    contact: Meta;
    privacy: Meta;
    terms: Meta;
  };
  /** Home page article under the editor */
  home: {
    eyebrow: string;
    h1: string;
    blocks: Block[];
    faqHeading: string;
    faqs: Faq[];
    closing: string;
    /** Short schema.org description of the web app */
    schemaDescription: string;
  };
  symbolsFaqs: Faq[];
  /** Footer / info-link labels for the legal and company pages */
  company: { heading: string; about: string; contact: string; privacy: string; terms: string; aboutNav: string };
  doc: { updated: string; eyebrowAbout: string; eyebrowContact: string; eyebrowLegal: string };
  about: { heading: string; blocks: Block[] };
  contact: {
    heading: string;
    blocks: Block[];
    form: { name: string; email: string; message: string; send: string; note: string; subject: string };
    linksHeading: string;
  };
  privacy: { heading: string; blocks: Block[] };
  terms: { heading: string; blocks: Block[] };
}
