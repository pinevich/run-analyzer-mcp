# Run Analyzer website

[English](https://pinevich.github.io/run-analyzer-mcp/?lang=en) · [Русский](https://pinevich.github.io/run-analyzer-mcp/ru/) · [Հայերեն](https://pinevich.github.io/run-analyzer-mcp/hy/)

Use Node.js 24 in `site/`. Run `npm ci`, then `npm run dev`. Open `/run-analyzer-mcp/` on the local server.

Edit all three languages in `src/messages.ts`. Astro hydrates the language selector, feature dialogs and setup switch. Keep the four weeks in `src/Interactive.tsx` fictional.

## Before publishing

1. Run `npm run check`, `npm run build` and `npm run preview`.
2. Check each language at 320px and on desktop. Names must fit in the selector and menu. Switching from Setup or Privacy should return to the top.
3. Check both setup modes. Expand Manual setup on mobile. Copy all three commands for Codex and OpenCode. Cloud should show three Worker steps. Check both prompts and guide links. With clipboard access blocked, the requested text should be selected.
4. Open all three illustrations. Up to 720px, swipe down to close the bottom drawer. Wider screens use a centered dialog. Arrow keys change weeks and Escape returns focus to the illustration.
5. Check links, illustrations, social preview and sitemap under the repository path. Stop the preview with `npm run preview -- stop`.

The homepage uses the saved language, then the browser language, then English. Direct links work with browser storage disabled.

[GitHub Actions](../.github/workflows/pages.yml) publishes `site/dist` from `main`. The website needs no Garmin key.
