import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// A browser blocks module scripts in a page opened by double-click, so the build is one classic script.
export default defineConfig({
  base: "./",
  build: { modulePreload: false, rolldownOptions: { output: { format: "iife" } } },
  plugins: [
    react(),
    {
      name: "open-by-double-click",
      apply: "build",
      transformIndexHtml: {
        order: "post",
        handler: (html) => html.replace('type="module"', "defer").replaceAll(" crossorigin", ""),
      },
    },
  ],
});
