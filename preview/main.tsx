import { render } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import {
  Button,
  Card,
  SegmentedControl,
  Sheet,
  SkipLink,
  ThemeProvider,
  ThemeSegmentedControl,
  ToastProvider,
  useToast,
} from "../src/solid/index";
import { AppSlicesShowcase } from "./components/AppSlicesShowcase";
import { ChartLabDemo } from "./components/ChartLabDemo";
import { ContrastMatrix } from "./components/ContrastMatrix";
import { ElevationSpecimen } from "./components/ElevationSpecimen";
import { MotionPlayground } from "./components/MotionPlayground";
import { PrimitivesGallery } from "./components/PrimitivesGallery";
import { SplitThemeComparator } from "./components/SplitThemeComparator";
import { TypographySpecimen } from "./components/TypographySpecimen";
import { FLAGSHIP_APPS, type FlagshipAccentId } from "./lib/specimen-data";
import "./preview.css";

type SectionId = "overview" | "tokens" | "components";

const SECTION_OPTIONS = [
  { value: "overview", label: "Overview" },
  { value: "tokens", label: "Tokens" },
  { value: "components", label: "Components" },
] as const;

function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" class="h-6 w-6 shrink-0" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="6"
        fill="var(--pd-color-surface-panel)"
        stroke="var(--pd-color-border-strong)"
        stroke-width="1.25"
      />
      <path
        d="M12 3h4a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-4V3Z"
        fill="var(--pd-color-text)"
        opacity="0.14"
      />
      <circle cx="8.5" cy="12" r="2.75" fill="var(--pd-color-accent-solid)" />
      <circle cx="15.5" cy="12" r="2.75" fill="var(--pd-color-accent-ink)" />
      <line
        x1="12"
        y1="3"
        x2="12"
        y2="21"
        stroke="var(--pd-color-border-strong)"
        stroke-width="1"
      />
    </svg>
  );
}

function SpecimenApp() {
  const toast = useToast();
  const [accent, setAccent] = createSignal<FlagshipAccentId>("indigo");
  const [segment, setSegment] = createSignal<SectionId>("overview");
  const [sheetOpen, setSheetOpen] = createSignal(false);

  const applyAccent = (next: FlagshipAccentId) => {
    setAccent(next);
    document.documentElement.setAttribute("data-accent", next);
  };

  return (
    <div class="relative min-h-dvh">
      <SkipLink />
      <div class="ambient-glow" aria-hidden="true" />

      <header class="glass-nav sticky top-0 z-20">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div class="flex items-center gap-2.5">
            <BrandMark />
            <span class="font-display text-lg font-medium tracking-tight text-text">
              @apadgett/design
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <SegmentedControl
              ariaLabel="Preview sections"
              value={segment()}
              onChange={setSegment}
              options={SECTION_OPTIONS}
            />
            <ThemeSegmentedControl />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        class="safe-pb relative z-10 mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:gap-12 sm:px-6 sm:py-10"
      >
        <Card hero class="flex flex-col gap-5">
          <div class="max-w-3xl">
            <h1 class="font-display specimen-type-display font-medium text-text">
              One shared design language across every app.
            </h1>
            <p class="mt-3 text-sm leading-relaxed text-text-secondary sm:text-base">
              Warm dark and light surface ladders, five signature mineral accents with separate fill
              and text roles, optical serif typography, smooth-curve charts, and accessible
              controls.
            </p>
          </div>

          <div class="scroll-strip" role="group" aria-label="Switch active app accent">
            <For each={FLAGSHIP_APPS}>
              {(item) => (
                <Button
                  size="sm"
                  class="shrink-0"
                  variant={accent() === item.id ? "primary" : "secondary"}
                  aria-pressed={accent() === item.id ? "true" : "false"}
                  onClick={() => applyAccent(item.id)}
                >
                  {item.mineralLabel} · {item.appName}
                </Button>
              )}
            </For>
          </div>
        </Card>

        <Show when={segment() === "overview" || segment() === "tokens"}>
          <SplitThemeComparator accent={accent()} />
          <AppSlicesShowcase accent={accent()} onSelectAccent={applyAccent} />
          <ElevationSpecimen />
          <TypographySpecimen />
        </Show>

        <Show when={segment() === "overview" || segment() === "components"}>
          <ChartLabDemo />
          <PrimitivesGallery onOpenSheet={() => setSheetOpen(true)} />
          <MotionPlayground />
        </Show>

        <Show when={segment() === "overview" || segment() === "tokens"}>
          <ContrastMatrix activeAccent={accent()} />
        </Show>

        <footer class="border-t border-border pt-6 text-xs text-muted">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Built by Andrew Padgett</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://apadgett.com/projects"
              class="inline-flex min-h-[44px] items-center text-text-secondary transition-colors hover:text-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-0"
            >
              Portfolio → apadgett.com/projects
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/padgett-andrew/padgett-design"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-[44px] items-center text-text-secondary transition-colors hover:text-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-0"
            >
              GitHub ↗
            </a>
          </div>
        </footer>
      </main>

      <Sheet
        open={sheetOpen()}
        onClose={() => setSheetOpen(false)}
        title="Example Sheet"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSheetOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setSheetOpen(false);
                toast.success("Saved", {
                  action: {
                    label: "Undo",
                    onClick: () => toast.info("Save reverted"),
                  },
                });
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <p class="text-sm text-text-secondary">
          Swipe down on mobile or press Escape to dismiss. Focus returns to the trigger button
          automatically.
        </p>
      </Sheet>
    </div>
  );
}

render(
  () => (
    <ThemeProvider storageKey="pd-preview-theme" defaultPreference="dark">
      <ToastProvider>
        <SpecimenApp />
      </ToastProvider>
    </ThemeProvider>
  ),
  document.getElementById("app")!
);
