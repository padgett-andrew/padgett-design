# `@apadgett/design`

Shared CSS-first design system and SolidJS 2 UI kit for `apadgett-com`, `padgett-home`, `personal-finance`, `macrome`, and `weather`.

## Usage

### Tailwind CSS v4 Apps (Astro, SolidJS/Vite)
```css
@import "tailwindcss";
@import "@apadgett/design/fonts.css";
@import "@apadgett/design/tailwind.css";
@import "@apadgett/design/base.css";
@import "@apadgett/design/primitives.css";
```

Set `<html lang="en" data-accent="blue">` (or `sage`, `plum`, `teal`, `amber`, `violet`).

### Plain CSS Apps (`padgett-home`)
Copy `tokens.css`, `accents.css`, `base.css`, `theme-init.js`, and `fonts/*.woff2` during `build:assets` and link them directly—zero bundler required.

### SolidJS 2 UI Kit
```tsx
import { Button, Card, Sheet, ThemeProvider, ToastProvider } from "@apadgett/design/solid";
```

## Development
```bash
npm install
npm run build:fonts   # Refresh self-hosted woff2 subsets from @fontsource-variable/*
npm run dev           # Launch interactive multi-accent preview page
npm run check         # Typecheck + unit tests + preview production build
```
