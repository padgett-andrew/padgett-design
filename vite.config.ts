/// <reference types="vitest/config" />
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { themeInitPlugin } from "./src/vite.ts";

export default defineConfig({
  root: "preview",
  plugins: [
    tailwindcss(),
    solid(),
    themeInitPlugin({ storageKey: "pd-preview-theme", defaultTheme: "dark" }),
  ],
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
