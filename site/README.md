# Run Analyzer website

[English](https://tunknownlegend.github.io/run-analyzer-mcp/) · [Русский](https://tunknownlegend.github.io/run-analyzer-mcp/ru/)

Use Node 24. Run these commands in `site/`:

```sh
npm ci
npm run dev
```

Open `/run-analyzer-mcp/` on the printed local address. `npm run check` checks strict TypeScript and Astro templates. Run `npm run build` then `npm run preview` to inspect the production output. Use `npm run preview -- stop` to stop a detached preview.

Edit both translations together. Keep `src/examples.ts` fictional and check it against `src/server.ts` in the repository root. Astro renders React 19 and Astryx at build time. Only the language selector hydrates. The chart uses native radios and SVG. A small script copies commands. Use `npm run astryx -- component Selector` for API details.

Check both routes on narrow and wide screens. Use arrow keys to change charts, copy each command and the JSON, and switch languages from `#setup`. Check the icon, social preview and sitemap under the repository path.

The homepage uses the saved choice, then the browser’s primary language (`ru` or `ru-*`), otherwise English. `/ru/` and `?lang=en` open a specific language. If local storage is blocked, switching works for the current URL.

In GitHub Pages, select **GitHub Actions**. The [workflow](../.github/workflows/pages.yml) builds PRs and publishes only `site/dist` from `main` on site changes or manual dispatch. No Garmin credentials or Worker are required. Change `site` and `base` in `astro.config.mjs` if the repository moves.
