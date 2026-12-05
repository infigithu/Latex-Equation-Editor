<div align="center">

<img src="public/web-app-manifest-192x192.png" alt="Latex Equation Editor logo" width="88" />

# Latex Equation Editor

**A fast, private, browser-based LaTeX equation editor with live preview, a visual math editor, and one-click export.**

[**latexequationeditor.com**](https://latexequationeditor.com) · [Symbols](https://latexequationeditor.com/symbols) · [Examples](https://latexequationeditor.com/examples)

![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-F38020?logo=cloudflare&logoColor=white)

</div>

![Latex Equation Editor: code, visual editor, rendered output and symbol palette](docs/screenshots/editor.png)

## About

Latex Equation Editor is a free web app for writing mathematical equations. Type LaTeX on the left or build the equation visually in the middle. The rendered output updates as you type. You can then copy the equation in the format you need, or export it as an image.

Everything runs in your browser. Equations are never uploaded to a server, you don't need an account, and the app keeps working offline after your first visit.

## Features

- **Three linked panes.** A LaTeX code editor with syntax highlighting and autocomplete, a WYSIWYG visual editor, and a live rendered preview all stay in sync.
- **Symbol palette.** Search or browse more than 870 symbols across structures, operators, Greek letters, relations, arrows, sets and logic, calculus, and chemistry. Click a symbol to insert it.
- **On-screen math keyboard.** Includes numeric, symbol, Greek, calculus, sets/logic, and relations/arrows layouts.
- **Copy in any format.** LaTeX, inline `$…$`, display `$$…$$`, `\[ … \]`, Markdown, MathML (pastes into Word), and HTML.
- **Image export.** PNG (download or copy to clipboard) and SVG, with configurable scale, background, and color.
- **Multi-line equations.** Equations are aligned automatically at the relation sign, with adjustable line spacing.
- **Custom macros.** Define your own `\newcommand`-style shortcuts.
- **Equation library.** Save, tag, favorite, search, duplicate, import, and export your equations. They're stored locally in IndexedDB.
- **Shareable links.** The whole equation is encoded in the URL, so sharing needs no backend.
- **Works offline.** A service worker caches the app after the first visit, and it can be installed as a PWA.
- **14 languages.** English, 中文, 日本語, 한국어, Français, Deutsch, Español, Português, Italiano, Nederlands, Svenska, Norsk, Dansk, and العربية (with right-to-left layout).
- **Light and dark themes.**

## Screenshots

| LaTeX symbols reference | Equation examples |
| :---: | :---: |
| ![Searchable LaTeX symbols list](docs/screenshots/symbols.png) | ![Gallery of classic equations](docs/screenshots/examples.png) |

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | [Astro](https://astro.build) (static output) with [React](https://react.dev) islands |
| Math rendering | [KaTeX](https://katex.org) |
| Visual editor and math keyboard | [MathLive](https://cortexjs.io/mathlive/) |
| Code editor | [CodeMirror 6](https://codemirror.net) |
| State | [Nano Stores](https://github.com/nanostores/nanostores) |
| Storage | IndexedDB via [idb](https://github.com/jakearchibald/idb) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) with Geist fonts |
| Hosting | Cloudflare Pages |

## Getting started

**Requirements:** Node.js 22 or later.

```sh
git clone https://github.com/infigithu/Latex-Equation-Editor.git
cd Latex-Equation-Editor
npm install
npm run dev        # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the local dev server |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the production build locally |

## Project structure

```text
src/
├── pages/            # Routes: editor, symbols, examples, library, info pages, /[lang]/… variants, sitemap, robots
├── views/            # Page bodies shared by the default and localized routes
├── components/
│   ├── editor/       # Editor app: code pane, visual + preview panes, symbol palette, copy/export menu
│   ├── library/      # Saved-equation library
│   └── symbols/      # Symbols reference page
├── lib/
│   ├── exporters.ts  # Copy formats, PNG and SVG export
│   ├── lines.ts      # Multi-line parsing and alignment
│   ├── db.ts         # IndexedDB library storage
│   ├── share.ts      # URL-encoded share links
│   ├── symbols*.ts   # Symbol catalogue and search
│   ├── locales/      # UI translations (14 languages)
│   └── pages/        # Localized page content
├── layouts/          # Base HTML layout, SEO and meta tags
└── styles/           # Global styles and design tokens
public/               # Icons, manifests, KaTeX fonts, service worker
```

## Privacy

Latex Equation Editor has no accounts and no backend that stores your data. Your equations, library, and settings live in your browser's local storage and never leave your device. See the [privacy policy](https://latexequationeditor.com/privacy) for details.

## Built with Claude Code

This project went from an empty Astro template to a live, 14-language product in about four weeks (November 2026). I built it with [Claude Code](https://claude.com/claude-code) as my pair programmer. I set the product direction, design and priorities; Claude Code worked in the codebase with me to implement, debug and refactor.

Milestones from the commit history:

- **Editor core:** three synced panes (CodeMirror, MathLive, KaTeX), a custom tooltip system, inline error highlighting, resizable output and a zoom control.
- **Internationalization:** UI and page content in 14 languages, all 875 symbol names translated into 13 languages, right-to-left support for Arabic, and per-language URLs with hreflang.
- **Performance:** MathLive is code-split and lazy-loaded, the editor is pre-rendered as a static shell, and stylesheets are inlined for a faster first paint.
- **Quality and SEO:** TypeScript and `astro check` errors resolved, a generated multilingual sitemap, and page titles tuned for search.

[`CLAUDE.md`](CLAUDE.md) holds the project context Claude Code works from: the architecture, the i18n rules and the conventions that keep changes consistent across 14 languages.

## Acknowledgements

Math rendering by [KaTeX](https://katex.org), visual editing by [MathLive](https://cortexjs.io/mathlive/), and code editing by [CodeMirror](https://codemirror.net).

## License

Copyright © 2026 Ritik Sharma. All rights reserved. See [LICENSE](LICENSE).

The source code is published for viewing and evaluation. Please don't redistribute it or deploy copies of the site without permission.
