import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://pinevich.github.io",
  base: "/run-analyzer-mcp/",
  output: "static",
  trailingSlash: "always",
  integrations: [react(), sitemap()],
  // Keep the first painted font when the bundled theme fonts arrive late.
  vite: {
    css: {
      postcss: {
        plugins: [
          {
            postcssPlugin: "stable-theme-fonts",
            Declaration: {
              "font-display": (decl) => {
                if (decl.value === "fallback") decl.value = "optional";
              },
            },
          },
        ],
      },
    },
  },
});
