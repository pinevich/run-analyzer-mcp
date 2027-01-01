import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://tunknownlegend.github.io",
  base: "/run-analyzer-mcp/",
  output: "static",
  trailingSlash: "always",
  integrations: [react(), sitemap()],
});
