# Run Analyzer website

[English](https://tunknownlegend.github.io/run-analyzer-mcp/) · [Русский](https://tunknownlegend.github.io/run-analyzer-mcp/ru/)

Use Node 24. Run these commands in `site/`:

```sh
npm ci
npm run dev
```

Open `/run-analyzer-mcp/` on the printed local address. `npm run check` checks strict TypeScript and Astro templates. Run `npm run build` then `npm run preview` to inspect the production output. Use `npm run preview -- stop` to stop a detached preview.

The two routes share Astro components. Edit both translations together. Keep examples in `src/examples.ts` fictional and check them against `src/server.ts` in the repository root. React 19 renders the Astryx theme and links at build time. Use `npm run astryx -- component Button` for API details. Only copying and preserving the section during language changes require JavaScript.

Check both routes on narrow and wide screens. Use arrow keys to change charts, copy each command and the JSON, and switch languages from `#setup`. Check the icon, social preview and sitemap under the repository path.

In GitHub Pages, select **GitHub Actions**. The [workflow](../.github/workflows/pages.yml) builds PRs and publishes only `site/dist` from `main` on site changes or manual dispatch. No Garmin credentials or Worker are required. Change `site` and `base` in `astro.config.mjs` if the repository moves.
