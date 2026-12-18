---
name: copy-restraint
description: Enforce end-user value and copy restraint whenever adding, editing, or reviewing any visible text, UI labels, cards, eyebrows, charts, tooltips, project pages, or essays across repositories. Use before writing or finalizing any user-facing copy.
---

# Copy Restraint & End-User Value

Apply this skill whenever adding, rewriting, or reviewing user-facing text in any repository—UI components, cards, dashboards, charts, project pages, essays, or site chrome.

## The Core Test

Before keeping or adding any visible word, ask:

> *"Does this make sense in context for the reader on this screen, and does it add genuine value or understanding?"*

If the answer is no, cut it or rewrite it in plain, concrete language.

## 1. Audit in Top-to-Bottom Visual Reading Order

Never audit only body paragraphs. Inspect every visible string as a cold visitor actually reads the screen top-to-bottom:

- Page titles, eyebrows, kickers, pills, badges, and subtitles
- Card headers, metric labels, sublabels, and card footers
- Chart titles, subtitles, axis labels, legends, callouts, and captions
- Tabs, preset chips, checkboxes, sliders, table headers, and empty states

## 2. Cut Useless Metadata, Counts & Internal Trivia

- **No useless version numbers:** Omit package, runtime, framework, and standard versions (`v1.5`, `v2`, `@v2`, `Go 1.26`, `Node 24`, `SolidJS 2.0`, `WCAG 2.1 AA`, `Draft 2020-12`, `1.0.0`) unless a specific version is itself essential to the reader's understanding.
- **No internal plumbing leaks:** Keep CLI names, config/script filenames, linter rules, test runners, function names, HTTP paths, and `AGENTS.md` architecture checklists out of product pages, cards, and UI chrome. Translate technical strength into plain user outcomes.
- **No inventory chrome or unbuilt teasers:** Cut counts like `"2 live studies"`, arbitrary numbering (`"Study 01"`, `"01 ·"`), redundant headings (`"More Projects"`), unclickable `"Upcoming"` / `"Coming soon"` cards, and dates/timeframes that make active projects look stale.
- **No raw jargon or acronyms:** Expand or replace unexplained acronyms (`bps`, `WP`, `TO`, `ASOS/METAR`, `CI`, `PCI`, `bus-factor`, `ex-ante`) and internal feature codenames with plain English.

## 3. One Source of Truth Per Metric & Fact

- **Never repeat the same figure across adjacent blocks:** Do not print identical numbers in prose, a stat strip, a chart legend, and a KPI row on the same viewport. Cut redundant stat strips and fold legend swatches inline onto stat labels where possible.
- **No echo subtitles or captions:** Omit eyebrows, subtitles, and captions that merely restate the heading, active chip/tab, or controls right next to them.
- **Never show context-free numbers:** Every metric must be interpretable by a cold visitor on that exact screen (always name the comparison baseline, e.g. `"vs. punting"`, and cut secondary caveats that require context not yet introduced).

## 4. Verify Every Dynamic State & Chart Surface

- **Check controls in every state:** Verify checkbox/toggle sublabels both checked and unchecked (so text never reads backwards), ensure unit/scale captions update live when sliders move, and ensure chart subtitles and legends stay accurate when switching tabs.
- **Strict visual parity:** Every bar or series color must match the legend, and every total or badge must reconcile with the breakdown beneath it (never show an off-by-one summary count).
- **Match nouns and precision to the domain:** Adapt labels when switching datasets (never say `"healthy people"` on fraud or AI views) and strip noisy precision (trailing `.0`, fractional speeds, or fake decimals on abstract scores).
- **Zero visual collisions:** Confirm SVG charts and labels do not clip or overlap across mobile (`320px`) and desktop viewports.

## 5. Never Let Brittle Copy Tests Protect Bad Copy

- Keep real invariants intact (security, CSP, privacy, accessibility, contrast, solo voice, and data schemas).
- If an existing test asserts cluttered or obsolete copy (such as `"2 live studies"` or a redundant stat strip), flag and update the test—never keep bad copy to appease a stale string check.

## 6. Pre-Finish Checklist

Before finalizing any UI or content change:
1. Read the rendered visible text of every touched page top-to-bottom with cold eyes.
2. Confirm zero version trivia, internal plumbing names, redundant eyebrows/stat strips, or context-free sublabels remain.
3. Toggle every affected tab, preset, checkbox, and slider to verify every dynamic label makes sense.
4. Run the repository's canonical verification command (`npm run verify` / `make verify`).
