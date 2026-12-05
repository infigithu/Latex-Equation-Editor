# CLAUDE.md

Project context for Claude Code. Read this before making changes.

## What this is

Latex Equation Editor (https://latexequationeditor.com) is a static, client-only LaTeX equation editor. There is no backend: rendering, storage, sharing and export all happen in the browser. Keep it that way. Never add a feature that uploads a user's equations.

## Commands

```sh
npm run dev          # dev server on http://localhost:4321
npm run build        # static build into dist/ (must pass before committing)
npx astro check      # type-check .astro and .ts/.tsx files
```

## Architecture

- **Astro, static output, with React islands.** Pages in `src/pages/` are thin route files. The home page is pre-rendered with a static editor shell (`EditorFallback.astro`), which the React app replaces on hydration. The page bodies live in `src/views/` so that the default (English) route and the `/[lang]/` route render the same view.
- **Editor** (`src/components/editor/`). `EditorApp.tsx` wires three panes that share one source of truth, the `$latex` atom in `src/lib/store.ts` (Nano Stores):
  - `CodePane.tsx`: CodeMirror 6 with LaTeX highlighting and autocomplete
  - `PreviewPane.tsx` / `PreviewPaneImpl.tsx`: the MathLive visual editor plus the KaTeX-rendered output. MathLive is heavy, so it is code-split and lazy-loaded with React `lazy`/`Suspense`.
  - `SymbolPalette.tsx`: the searchable symbol grid
- **Rendering:** `src/lib/render.ts` handles LaTeX to KaTeX HTML/MathML. `src/lib/exporters.ts` handles copy formats and PNG/SVG export.
- **Multi-line equations:** `src/lib/lines.ts` parses and rebuilds aligned environments.
- **Persistence:** the library uses IndexedDB (`src/lib/db.ts`, via `idb`). Share links encode the equation in the URL hash (`src/lib/share.ts`).
- **Offline:** `public/sw.js` is network-first for pages and cache-first for assets.

## Internationalization (14 languages)

- The language registry and URL helpers are in `src/lib/locales.ts`. English is served at the root (`/symbols`). Every other language gets a prefix (`/fr/symbols`). Every indexable page emits hreflang links to its siblings.
- UI strings are in `src/lib/locales/<lang>.ts`. `en.ts` is the source of truth for the `Key` type, and missing keys fall back to English.
- Long-form page content (about, privacy, FAQs and so on) is in `src/lib/pages/<lang>.ts`.
- Symbol names in `src/lib/locales/names/<lang>.ts` are **positional** translations of `NAME_ORDER` (`names/order.ts`). Never reorder or insert entries in one file without updating all of them.
- Browsers load only the active language: see the dynamic imports in `src/lib/i18n.ts`.
- Arabic is right-to-left (`dir: "rtl"`), so check layout changes in RTL.
- **When adding a UI string:** add the key to `en.ts` first, then translate it in every other locale file.

## Conventions

- **Styling:** Tailwind CSS v4. Design tokens (colours, fonts) are defined in `@theme` in `src/styles/global.css`. Use the tokens instead of hard-coded hex values.
- **Light and dark themes** must both work for any UI change.
- **Cache busting:** when changing favicons or the OG image, bump the `?v=` query in `src/layouts/Layout.astro` and the `CACHE` name in `public/sw.js`.
- **SEO:** page titles stay at or under 60 characters. New indexable pages must be added to `LOCALIZED_PAGES` in `src/lib/locales.ts`, which drives the sitemap and hreflang links.
- **Commits:** use Conventional Commit prefixes (`feat:`, `fix:`, `perf:`, `refactor:`, `seo:`, `docs:`).
