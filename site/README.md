# Run Analyzer website

[English](https://tunknownlegend.github.io/run-analyzer-mcp/?lang=en) · [Русский](https://tunknownlegend.github.io/run-analyzer-mcp/ru/) · [Հայերեն](https://tunknownlegend.github.io/run-analyzer-mcp/hy/)

Use Node.js 24 in `site/`. Run `npm ci`, then `npm run dev`. Open `/run-analyzer-mcp/` on the local server.

Edit all three languages in `src/messages.ts`. Astro renders Astryx and React at build time. Only the language selector hydrates.

## Before publishing

1. Run `npm run check`, `npm run build` and `npm run preview`.
2. Check each language at 320px and on desktop. Names must fit in the selector and menu. Switching from Setup or Privacy should return to the top.
3. Check that the copied prompt matches its preview. Block clipboard access and confirm the prompt opens with its text selected.
4. Check links, illustrations, social preview and sitemap under the repository path. Stop the preview with `npm run preview -- stop`.

The homepage uses the saved language, then the browser language, then English. Direct links work with browser storage disabled.

[GitHub Actions](../.github/workflows/pages.yml) publishes `site/dist` from `main`. The website needs no Garmin key.
