import { render } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import {
  Badge,
  Button,
  Card,
  ConfirmButton,
  EmptyState,
  Field,
  Input,
  PageSkeleton,
  ProgressBar,
  SegmentedControl,
  Select,
  Sheet,
  Skeleton,
  SkipLink,
  ThemeProvider,
  ThemeSegmentedControl,
  ThemeToggleButton,
  ToastProvider,
  useToast,
} from "../src/solid/index";
import { ResponsiveChartDemo } from "./ResponsiveChartDemo";
import "./preview.css";

const ACCENTS = [
  { id: "blue", label: "Blue · apadgett.com", note: "Editorial portfolio & technical writing" },
  { id: "sage", label: "Sage · personal-finance", note: "Household cash flow & wealth" },
  { id: "plum", label: "Plum · padgett-home", note: "Household services launcher" },
  { id: "terracotta", label: "Terracotta · macros", note: "Nutrition & training tracking" },
  { id: "cerulean", label: "Cerulean · weather", note: "Ensemble forecasts & radar layers" },
  { id: "teal", label: "Teal · secondary", note: "Atmospheric contrast & auxiliary charts" },
  { id: "amber", label: "Amber · highlight", note: "Attention cues & threshold bands" },
  { id: "violet", label: "Violet · accent", note: "Deep analytical series & overlays" },
] as const;

type AccentId = (typeof ACCENTS)[number]["id"];

const FEATURED_ACCENTS = ACCENTS.slice(0, 6);

function PreviewContent() {
  const toast = useToast();
  const [accent, setAccent] = createSignal<AccentId>("blue");
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [showPageSkeleton, setShowPageSkeleton] = createSignal(false);
  const [segment, setSegment] = createSignal<"overview" | "tokens" | "components">("overview");

  const applyAccent = (next: AccentId) => {
    setAccent(next);
    document.documentElement.setAttribute("data-accent", next);
  };

  return (
    <div class="relative min-h-dvh">
      <SkipLink />
      <div class="ambient-glow" aria-hidden="true" />
      <header class="glass-nav sticky top-0 z-20">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <span class="font-display text-lg font-medium tracking-tight text-text">
            @apadgett/design
          </span>
          <ThemeSegmentedControl />
        </div>
      </header>

      <main
        id="main-content"
        class="safe-pb relative z-10 mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6"
      >
        <Card hero>
          <h1 class="font-display text-3xl font-medium tracking-tight text-text sm:text-4xl">
            One shared design language across all five apps.
          </h1>
          <div class="scroll-strip mt-5">
            <For each={ACCENTS}>
              {(item) => (
                <Button
                  size="sm"
                  class="shrink-0"
                  variant={accent() === item.id ? "primary" : "secondary"}
                  aria-pressed={accent() === item.id ? "true" : "false"}
                  onClick={() => applyAccent(item.id)}
                >
                  {item.label}
                </Button>
              )}
            </For>
          </div>
        </Card>

        <section aria-label="Featured App Accents" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <For each={FEATURED_ACCENTS}>
            {(item) => (
              <div data-accent={item.id}>
                <Card tonal class="h-full">
                  <div class="flex items-center justify-between gap-2">
                    <p class="font-display text-lg font-medium text-text">{item.label}</p>
                    <Show when={accent() === item.id}>
                      <Badge tone="accent" class="shrink-0">
                        Active
                      </Badge>
                    </Show>
                  </div>
                  <p class="mt-1 text-xs text-muted">{item.note}</p>
                  <div class="mt-4 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => toast.success(`Previewing ${item.label}`)}
                    >
                      Primary
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => applyAccent(item.id)}>
                      Apply
                    </Button>
                  </div>
                </Card>
              </div>
            )}
          </For>
        </section>

        <ResponsiveChartDemo />

        <section class="grid gap-6 lg:grid-cols-2">
          <div class="tonal-panel flex flex-col gap-4 p-5 sm:p-6">
            <h2 class="font-display text-xl font-medium text-text">
              Tonal Panel &amp; Borderless Tiles
            </h2>

            <div class="grid gap-3 sm:grid-cols-3">
              <div class="tonal-tile p-3.5">
                <p class="text-xs text-muted">Contrast Floor</p>
                <p class="num mt-1 font-display text-2xl font-medium text-text">≥ 4.8:1</p>
                <p class="mt-0.5 text-xs text-text-secondary">Soft pills on all surfaces</p>
              </div>
              <div class="tonal-tile p-3.5">
                <p class="text-xs text-muted">Mobile Target</p>
                <p class="num mt-1 font-display text-2xl font-medium text-text">44 px</p>
                <p class="mt-0.5 text-xs text-text-secondary">Minimum tap height</p>
              </div>
              <div class="tonal-tile p-3.5">
                <p class="text-xs text-muted">Font Subsets</p>
                <p class="num mt-1 font-display text-2xl font-medium text-text">9 woff2</p>
                <p class="mt-0.5 text-xs text-text-secondary">Self-hosted fonts</p>
              </div>
            </div>

            <div class="tonal-tile flex flex-wrap items-center gap-2 p-3.5">
              <span class="pill pill-accent">Needs Attention</span>
              <span class="pill pill-amber">Behind</span>
              <span class="pill pill-rose">Reconnect</span>
            </div>
          </div>

          <Card tonal class="flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="font-display text-xl font-medium text-text">Loading Skeletons</h2>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowPageSkeleton((prev) => !prev)}
              >
                {showPageSkeleton() ? "Show Samples" : "Preview PageSkeleton"}
              </Button>
            </div>

            <Show when={!showPageSkeleton()} fallback={<PageSkeleton rows={2} />}>
              <div class="tonal-tile flex flex-col gap-4 p-4">
                <div class="flex items-center gap-3">
                  <Skeleton variant="circle" class="h-11 w-11 shrink-0" />
                  <Skeleton variant="text" lines={2} class="flex-1" />
                </div>
                <Skeleton variant="rect" class="h-20 w-full" />
                <Skeleton variant="text" lines={3} aria-label="Loading summary lines" />
              </div>
            </Show>
          </Card>
        </section>

        <section class="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 class="font-display text-xl font-medium text-text">Controls &amp; Inputs</h2>
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <Button variant="primary" onClick={() => setSheetOpen(true)}>
                Open Sheet
              </Button>
              <Button variant="secondary" onClick={() => toast.info("Settings updated")}>
                Info Toast
              </Button>
              <Button variant="ghost" onClick={() => toast.error("Something went wrong")}>
                Error Toast
              </Button>
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm Delete"
                onConfirm={() => toast.success("Deleted")}
              />
              <ThemeToggleButton />
            </div>

            <div class="mt-5">
              <SegmentedControl
                ariaLabel="Preview sections"
                value={segment()}
                onChange={setSegment}
                options={[
                  { value: "overview", label: "Overview" },
                  { value: "tokens", label: "Tokens", badge: 6 },
                  { value: "components", label: "Components" },
                ]}
              />
            </div>

            <div class="mt-5 grid gap-3 sm:grid-cols-2">
              <Field label="Location" hint="Search city or station">
                <Input placeholder="Minneapolis, MN" />
              </Field>
              <Field label="Units">
                <Select>
                  <option value="us">Imperial (°F, in)</option>
                  <option value="metric">Metric (°C, mm)</option>
                </Select>
              </Field>
            </div>
          </Card>

          <Card calm>
            <h2 class="font-display text-xl font-medium text-text">Semantic Mineral Palette</h2>
            <div class="mt-4 flex flex-wrap gap-2">
              <Badge tone="neutral">Neutral</Badge>
              <Badge tone="accent">Accent</Badge>
              <Badge tone="blue">Blue</Badge>
              <Badge tone="sage">Sage</Badge>
              <Badge tone="plum">Plum</Badge>
              <Badge tone="terracotta">Terracotta</Badge>
              <Badge tone="cerulean">Cerulean</Badge>
              <Badge tone="teal">Teal</Badge>
              <Badge tone="amber">Amber</Badge>
              <Badge tone="violet">Violet</Badge>
              <Badge tone="rose">Rose</Badge>
            </div>
            <div class="mt-5 flex flex-col gap-3">
              <div>
                <div class="mb-1 flex justify-between text-xs text-text-secondary">
                  <span>Protein Target (Terracotta)</span>
                  <span class="num font-semibold text-text">84%</span>
                </div>
                <ProgressBar pct={84} tone="terracotta" />
              </div>
              <div>
                <div class="mb-1 flex justify-between text-xs text-text-secondary">
                  <span>Ensemble Agreement (Cerulean)</span>
                  <span class="num font-semibold text-text">68%</span>
                </div>
                <ProgressBar pct={68} tone="cerulean" />
              </div>
            </div>
            <div class="mt-6">
              <EmptyState title="No saved views yet" />
            </div>
          </Card>
        </section>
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
                toast.success("Saved");
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <p class="text-sm text-text-secondary">Swipe down on mobile or press Escape to dismiss.</p>
      </Sheet>
    </div>
  );
}

render(
  () => (
    <ThemeProvider storageKey="pd-preview-theme">
      <ToastProvider>
        <PreviewContent />
      </ToastProvider>
    </ThemeProvider>
  ),
  document.getElementById("app")!
);
