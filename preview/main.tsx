import { render } from "@solidjs/web";
import { createSignal, For } from "solid-js";
import {
  Badge,
  Button,
  Card,
  ConfirmButton,
  EmptyState,
  Field,
  Input,
  ProgressBar,
  SegmentedControl,
  Select,
  Sheet,
  ThemeProvider,
  ThemeSegmentedControl,
  ToastProvider,
  useToast,
} from "../src/solid/index";
import "./preview.css";

const ACCENTS = [
  { id: "blue", label: "Blue · apadgett.com" },
  { id: "sage", label: "Sage · personal-finance" },
  { id: "plum", label: "Plum · padgett-home" },
  { id: "terracotta", label: "Terracotta · macros" },
  { id: "cerulean", label: "Cerulean · weather" },
  { id: "teal", label: "Teal · alt" },
] as const;

type AccentId = (typeof ACCENTS)[number]["id"];

function PreviewContent() {
  const toast = useToast();
  const [accent, setAccent] = createSignal<AccentId>("blue");
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [segment, setSegment] = createSignal<"overview" | "tokens" | "components">("overview");

  const applyAccent = (next: AccentId) => {
    setAccent(next);
    document.documentElement.setAttribute("data-accent", next);
  };

  return (
    <div class="relative min-h-dvh">
      <div class="ambient-glow" aria-hidden="true" />
      <header class="glass-nav sticky top-0 z-20">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div class="flex items-center gap-3">
            <span class="font-display text-lg font-medium tracking-tight text-text">
              @apadgett/design
            </span>
            <Badge tone="accent">v1.0.0</Badge>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <ThemeSegmentedControl />
          </div>
        </div>
      </header>

      <main class="relative z-10 mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
        <Card hero>
          <p class="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
            Warm Midnight Sanctuary · Warm Alabaster Linen
          </p>
          <h1 class="mt-2 font-display text-3xl font-medium tracking-tight text-text sm:text-4xl">
            One shared design language across all five apps.
          </h1>
          <p class="mt-2 max-w-2xl text-sm text-text-secondary">
            Switch between dark and light themes above, or swap the active app accent below to
            verify contrast, surfaces, borders, and typography side-by-side.
          </p>
          <div class="mt-5 flex flex-wrap gap-2">
            <For each={ACCENTS}>
              {(item) => (
                <Button
                  size="sm"
                  variant={accent() === item.id ? "primary" : "secondary"}
                  onClick={() => applyAccent(item.id)}
                >
                  {item.label}
                </Button>
              )}
            </For>
          </div>
        </Card>

        <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <For each={ACCENTS}>
            {(item) => (
              <div data-accent={item.id}>
                <Card interactive>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-semibold uppercase tracking-wider text-accent">
                      {item.id}
                    </span>
                    <Badge tone="accent">Active Accent</Badge>
                  </div>
                  <p class="mt-2 font-display text-lg font-medium text-text">{item.label}</p>
                  <p class="mt-1 text-xs text-muted">
                    Calibrated accent, soft wash, and on-accent contrast in both themes.
                  </p>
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

        <section class="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 class="font-display text-xl font-medium text-text">Controls &amp; Inputs</h2>
            <div class="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => setSheetOpen(true)}>
                Open Sheet
              </Button>
              <Button variant="secondary" onClick={() => toast.show("Neutral info toast")}>
                Info Toast
              </Button>
              <Button variant="ghost" onClick={() => toast.error("Something went wrong")}>
                Error Toast
              </Button>
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm Delete"
                onConfirm={() => toast.success("Confirmed destructive action")}
              />
            </div>

            <div class="mt-5">
              <SegmentedControl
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
              <Badge tone="teal">Teal</Badge>
              <Badge tone="amber">Amber</Badge>
              <Badge tone="violet">Violet</Badge>
              <Badge tone="rose">Rose</Badge>
            </div>
            <div class="mt-5 flex flex-col gap-3">
              <div>
                <div class="mb-1 flex justify-between text-xs text-text-secondary">
                  <span>Protein Target</span>
                  <span class="num font-semibold text-text">84%</span>
                </div>
                <ProgressBar pct={84} tone="accent" />
              </div>
              <div>
                <div class="mb-1 flex justify-between text-xs text-text-secondary">
                  <span>Ensemble Agreement</span>
                  <span class="num font-semibold text-text">68%</span>
                </div>
                <ProgressBar pct={68} tone="teal" />
              </div>
            </div>
            <div class="mt-6">
              <EmptyState
                title="Calm Empty State"
                description="Used consistently across finance, macros, and weather."
              />
            </div>
          </Card>
        </section>
      </main>

      <Sheet
        open={sheetOpen()}
        onClose={() => setSheetOpen(false)}
        title="Shared Bottom Sheet / Modal"
        subtitle="Native <dialog> with mobile swipe-to-dismiss"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSheetOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setSheetOpen(false);
                toast.success("Saved from shared sheet");
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <p class="text-sm text-text-secondary">
          This exact component is shared across personal-finance, macrome, and weather with
          consistent focus handling, escape disarming, and theme tokens.
        </p>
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
