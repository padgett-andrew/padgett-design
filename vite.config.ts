/// <reference types="vitest/config" />
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const themeInitPath = path.join(rootDir, "src", "theme-init.js");

function themeInitPlugin(): Plugin {
  let base = "/";
  const getScriptSrc = () => `${base.endsWith("/") ? base : `${base}/`}theme-init.js`;

  return {
    name: "padgett-design-theme-init",
    configResolved(config) {
      base = config.base || "/";
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = req.url?.split("?")[0];
        const expectedPath = base.startsWith("/") ? getScriptSrc() : "/theme-init.js";
        if (urlPath === expectedPath || urlPath === "/theme-init.js") {
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.end(fs.readFileSync(themeInitPath, "utf8"));
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "theme-init.js",
        source: fs.readFileSync(themeInitPath, "utf8"),
      });
    },
    transformIndexHtml: {
      order: "post",
      handler() {
        return [
          {
            tag: "script",
            attrs: {
              src: getScriptSrc(),
              "data-storage-key": "pd-preview-theme",
            },
            injectTo: "head",
          },
        ];
      },
    },
  };
}

export default defineConfig({
  root: "preview",
  plugins: [tailwindcss(), solid(), themeInitPlugin()],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
  test: {
    root: ".",
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
