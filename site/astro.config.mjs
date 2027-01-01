import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://pinevich.github.io",
  base: "/run-analyzer-mcp/",
  output: "static",
  trailingSlash: "always",
  integrations: [react(), sitemap()],
  // Include the four Latin weights in the render-blocking CSS so cold and
  // cached visits use the same metrics. Keep Vite defaults for other assets.
  vite: {
    build: {
      assetsInlineLimit(path) {
        if (/\/figtree-latin-\d+-normal\.woff2$/.test(path)) return true;
      },
    },
  },
});
