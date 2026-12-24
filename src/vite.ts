import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const packageSrcDir = path.dirname(fileURLToPath(import.meta.url));
const canonicalThemeInitPath = path.join(packageSrcDir, "theme-init.js");

export interface ThemeInitPluginOptions {
  /** localStorage key read by `theme-init.js` (default: `"pd-theme"`). */
  readonly storageKey?: string | undefined;
  /** Default preference attribute (`"dark" | "light" | "system" | "auto"`). */
  readonly defaultTheme?: "dark" | "light" | "system" | "auto" | undefined;
  /** Fallback resolved theme when OS preference is absent (`"dark" | "light"`). */
  readonly fallbackTheme?: "dark" | "light" | undefined;
  /** Emitted public asset filename (default: `"theme-init.js"`). */
  readonly fileName?: string | undefined;
  /** Automatically inject `<script src="/theme-init.js">` into `<head>` (default: `true`). */
  readonly injectScript?: boolean | undefined;
}

/**
 * Vite plugin that serves and emits the canonical `@apadgett/design/theme-init.js`
 * script automatically so consumers never hand-copy or byte-sync `public/theme-init.js`.
 */
export function themeInitPlugin(options: ThemeInitPluginOptions = {}): Plugin {
  const fileName = (options.fileName ?? "theme-init.js").replace(/^\/+/, "");
  const storageKey = options.storageKey ?? "pd-theme";
  const injectScript = options.injectScript !== false;
  let base = "/";

  const getScriptSrc = () => `${base.endsWith("/") ? base : `${base}/`}${fileName}`;
  const readSource = () => fs.readFileSync(canonicalThemeInitPath, "utf8");

  return {
    name: "padgett-design-theme-init",
    configResolved(config) {
      base = config.base || "/";
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = req.url?.split("?")[0];
        const expectedPath = base.startsWith("/") ? getScriptSrc() : `/${fileName}`;
        if (urlPath === expectedPath || urlPath === `/${fileName}`) {
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.end(readSource());
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName,
        source: readSource(),
      });
    },
    transformIndexHtml: {
      order: "post",
      handler() {
        if (!injectScript) return [];
        const attrs: Record<string, string> = {
          src: getScriptSrc(),
          "data-storage-key": storageKey,
        };
        if (options.defaultTheme) attrs["data-default-theme"] = options.defaultTheme;
        if (options.fallbackTheme) attrs["data-fallback-theme"] = options.fallbackTheme;
        return [
          {
            tag: "script",
            attrs,
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
}
