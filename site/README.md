# Run Analyzer website

[English](https://tunknownlegend.github.io/run-analyzer-mcp/?lang=en) · [Русский](https://tunknownlegend.github.io/run-analyzer-mcp/ru/) · [Հայերեն](https://tunknownlegend.github.io/run-analyzer-mcp/hy/)

Use Node 24. Run these commands in `site/`:

```sh
npm ci
npm run dev
```

Open `/run-analyzer-mcp/` on the printed local address. `npm run check` checks strict TypeScript and Astro templates. Run `npm run build` then `npm run preview` to inspect the production output. Use `npm run preview -- stop` to stop a detached preview.

Edit all translations together in `src/messages.ts`. Keep `src/examples.ts` fictional and check it against `src/server.ts` in the repository root. Astro renders React 19 and Astryx at build time. Only the language selector hydrates. The chart uses native radios and SVG. A small script copies commands. Use `npm run astryx -- component Selector` for API details.

Check every language at 320px and on desktop. Confirm full names in the selector and menu. Use arrow keys to change charts, open each illustrated example, and copy each command and the JSON. Switch languages from `#setup` and `#privacy`: the new page should start at the top without a fragment. Check the icon, social preview and sitemap under the repository path.

The 10K example uses 12 weeks of synthetic mileage. The chat assistant suggests a week of running. Run Analyzer reads the history and cannot write workouts to Garmin. Check that switching charts keeps the next section in place and that reduced motion disables chart animation.

In **Get started**, the copied agent prompt must match its preview. If clipboard access fails, open and select the text. Keep key entry and optional live verification in the user's own terminal.

The homepage uses the saved choice, then the browser’s primary language (Russian or Armenian), otherwise English. `/ru/`, `/hy/` and `?lang=en` open a specific language. If local storage is blocked, switching works for the current URL.

In GitHub Pages, select **GitHub Actions**. The [workflow](../.github/workflows/pages.yml) builds PRs and publishes only `site/dist` from `main` on site changes or manual dispatch. No Garmin credentials or Worker are required. Change `site` and `base` in `astro.config.mjs` if the repository moves.
