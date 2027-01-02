# Run Analyzer website

[English](https://pinevich.github.io/run-analyzer-mcp/?lang=en) · [Русский](https://pinevich.github.io/run-analyzer-mcp/ru/) · [Հայերեն](https://pinevich.github.io/run-analyzer-mcp/hy/)

Use Node.js 24 in `site/`. Run `npm ci`, then `npm run dev`. Open `/run-analyzer-mcp/` on the local server.

Edit all three languages in `src/messages.ts`. Astro hydrates the language selector, feature dialogs and setup switch. Keep the four weeks in `src/Interactive.tsx` fictional.

Omit final periods (`.` or `։`) on standalone lines. Check each rendered link, list item, setup hint and footer separately. Keep punctuation in multi-sentence privacy paragraphs and prompts.

For Armenian, use informal Eastern Armenian (դու). Keep commands and app names intact. Use short labels and familiar terms like AI, պրոմպտ, տեմպ and պուլս.

## Before publishing

1. Run `npm run check`, `npm run build` and `npm run preview`.
   With Chrome installed, run `npm run test:layout` against the build. It checks that feature text stays put as illustrations load in all three languages at 320, 390 and 1440px.
2. Check each language at 320px and on desktop. Names must fit in the selector and menu. The header shows section links only above 720px. Switching from Setup or FAQ should return to the top. The FAQ keeps the `#privacy` anchor. Check the questions with the keyboard and JavaScript disabled.
3. Choose Local or Cloud, then Codex, OpenCode or Claude Code. Check both copy buttons against the numbered preview and selected assistant. Expand manual setup and check local commands or Cloud links. With clipboard access blocked, the requested text should be selected.
4. Check that illustrations stay still on load and reload. Hover each feature row. Its background stays transparent. Tab to check the focus outline. Open all three illustrations. Up to 720px, swipe down to close the bottom drawer. Wider screens use a centered dialog. Arrow keys change weeks and Escape returns focus to the illustration.
5. Compare inline link typography with the surrounding text in Cloud steps, prompts and FAQ answers. Check the ChatGPT example URL wraps on phones. With manual setup expanded, switching back to Local should reclaim the space used by the longer Cloud guide.
6. Tab through all five footer actions. Check icons, destinations, mobile spacing, illustrations, social preview and sitemap under the repository path. Stop the preview with `npm run preview -- stop`.

Delay font requests by 550ms on the first visit, then reload twice without throttling. Compare text positions and line breaks across visits as well as load CLS. The production stylesheet includes the four Latin Figtree weights so they are ready for first paint.

Also compare positions after input: the browser excludes recent clicks from CLS. Switching modes or apps should keep the copy button and FAQ in place. Check prompt previews, week controls, touch labels and reduced motion.

The homepage uses the saved language, then the browser language, then English. Direct links work with browser storage disabled.

[GitHub Actions](../.github/workflows/pages.yml) publishes `site/dist` from `main`. The website needs no Garmin key.
