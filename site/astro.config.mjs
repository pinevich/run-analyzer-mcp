import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://pinevich.github.io",
  base: "/run-analyzer-mcp/",
  output: "static",
  trailingSlash: "always",
  integrations: [react(), sitemap()],
});
