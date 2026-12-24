import { render } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import {
  Badge,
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
import { PrimitivesDemo } from "./PrimitivesDemo";
import { ResponsiveChartDemo } from "./ResponsiveChartDemo";
import "./preview.css";

const ACCENTS = [
  { id: "indigo", label: "Indigo · apadgett.com", note: "Editorial portfolio & technical writing" },
  { id: "sage", label: "Sage · personal-finance", note: "Household cash flow & wealth" },
  { id: "plum", label: "Plum · decision-lab", note: "Interactive studies & household launcher" },
  { id: "terracotta", label: "Terracotta · macros", note: "Nutrition & training tracking" },
  { id: "cerulean", label: "Cerulean · weather", note: "Ensemble forecasts & radar layers" },
  { id: "teal", label: "Teal · secondary", note: "Atmospheric contrast & auxiliary charts" },
  { id: "amber", label: "Amber · highlight", note: "Attention cues & threshold bands" },
  { id: "violet", label: "Violet · accent", note: "Deep analytical series & overlays" },
] as const;

type AccentId = (typeof ACCENTS)[number]["id"];
type SectionId = "overview" | "tokens" | "components";

const SECTION_OPTIONS = [
  { value: "overview", label: "Overview" },
  { value: "tokens", label: "Tokens" },
  { value: "components", label: "Components" },
] as const;

const FEATURED_ACCENTS = ACCENTS.slice(0, 6);

const SURFACE_TIERS = [
  {
    name: "surface-sunken",
    bgClass: "bg-surface-sunken border border-border",
    role: "Recessed wells & tracks",
  },
  { name: "bg", bgClass: "bg-bg border border-border", role: "Page canvas" },
  {
    name: "surface-panel",
    bgClass: "bg-surface-panel border border-border",
    role: "Primary tonal cards",
  },
  {
    name: "surface-raised",
    bgClass: "bg-surface-raised border border-border-strong shadow-raised",
    role: "Floating menus, toasts & active pills",
  },
] as const;

function TokensShowcase(props: {
  readonly accent: AccentId;
  readonly onApplyAccent: (next: AccentId) => void;
}) {
  const toast = useToast();

  return (
    <div class="flex flex-col gap-6">
      <Card class="flex flex-col gap-4">
        <h2 class="font-display text-xl font-medium text-text">Surface Elevation Ladder</h2>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <For each={SURFACE_TIERS}>
            {(tier) => (
              <div
                class={["flex flex-col gap-2 rounded-[var(--pd-radius-tile)] p-4", tier.bgClass]}
              >
                <span class="label-micro">{tier.name}</span>
                <p class="text-xs text-text-secondary">{tier.role}</p>
              </div>
            )}
          </For>
        </div>
      </Card>

      <section aria-label="Featured App Accents" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <For each={FEATURED_ACCENTS}>
          {(item) => (
            <div data-accent={item.id}>
              <Card tonal class="flex h-full flex-col justify-between gap-4">
                <div>
                  <div class="flex items-center justify-between gap-2">
                    <p class="font-display text-lg font-medium text-text">{item.label}</p>
                    <Show when={props.accent === item.id}>
                      <Badge tone="accent" class="shrink-0">
                        Active
                      </Badge>
                    </Show>
                  </div>
                  <p class="mt-1 text-xs text-muted">{item.note}</p>
                  <p class="mt-2 text-xs font-medium text-accent-ink">
                    WCAG AA small-text ink sample
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => toast.success(`Previewing ${item.label}`)}
                  >
                    Primary
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => props.onApplyAccent(item.id)}
                  >
                    Apply
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </For>
      </section>

      <Card class="flex flex-col gap-3">
        <h2 class="font-display text-xl font-medium text-text">Typography &amp; Italics</h2>
        <p class="font-display text-2xl text-text">
          Optical-sized Newsreader display with <em>true italic cuts</em>.
        </p>
        <p class="text-sm text-text-secondary">
          Crisp Plus Jakarta Sans UI body paired with <em>bundled native italic subsets</em> and{" "}
          <span class="num font-semibold text-text">$142,850.00</span> tabular numerals.
        </p>
        <div class="flex flex-wrap items-center gap-4 pt-1">
          <span class="label-micro">Table Header</span>
          <span class="label-micro">MSP · 44.98°N</span>
          <span class="label-micro">USD / YR</span>
        </div>
      </Card>
    </div>
  );
}

function PreviewContent() {
  const toast = useToast();
  const [accent, setAccent] = createSignal<AccentId>("indigo");
  const [sheetOpen, setSheetOpen] = createSignal(false);
  const [segment, setSegment] = createSignal<SectionId>("overview");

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
          <div class="flex flex-wrap items-center gap-3">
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
        class="safe-pb relative z-10 mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6"
      >
        <Card hero>
          <h1 class="font-display text-3xl font-medium tracking-tight text-text sm:text-4xl">
            One shared design language across every app.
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

        <Show when={segment() === "overview" || segment() === "tokens"}>
          <TokensShowcase accent={accent()} onApplyAccent={applyAccent} />
        </Show>

        <Show when={segment() === "overview" || segment() === "components"}>
          <ResponsiveChartDemo />
          <PrimitivesDemo onOpenSheet={() => setSheetOpen(true)} />
        </Show>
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
