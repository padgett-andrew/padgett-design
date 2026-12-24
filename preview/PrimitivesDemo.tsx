import { createSignal, Show } from "solid-js";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmButton,
  ConfirmDialog,
  Disclosure,
  EmptyState,
  Field,
  IconButton,
  Input,
  Menu,
  MetricTile,
  PageSkeleton,
  ProgressBar,
  Select,
  Skeleton,
  Slider,
  Switch,
  TabPanel,
  Tabs,
  Textarea,
  ThemeToggleButton,
  Tooltip,
  useToast,
} from "../src/solid/index";

const TAB_ITEMS = [
  { value: "form", label: "Forms & Toggles" },
  { value: "feedback", label: "Feedback & Overlays" },
  { value: "skeletons", label: "Skeletons" },
] as const;

type DemoTab = (typeof TAB_ITEMS)[number]["value"];

export function PrimitivesDemo(props: { readonly onOpenSheet: () => void }) {
  const toast = useToast();
  const [tab, setTab] = createSignal<DemoTab>("form");
  const [checked, setChecked] = createSignal(true);
  const [alertsEnabled, setAlertsEnabled] = createSignal(true);
  const [allocation, setAllocation] = createSignal(72);
  const [email, setEmail] = createSignal("not-an-email");
  const [showLabels, setShowLabels] = createSignal(true);
  const [showBands, setShowBands] = createSignal(true);
  const [confirmOpen, setConfirmOpen] = createSignal(false);
  const [showPageSkeleton, setShowPageSkeleton] = createSignal(false);

  const emailError = () =>
    email().includes("@")
      ? undefined
      : "Enter a valid email address to verify error border styling";

  return (
    <div class="flex flex-col gap-6">
      <div class="grid gap-3 sm:grid-cols-3">
        <MetricTile
          label="Target Allocation"
          value={`${allocation()}%`}
          delta="+4.2%"
          deltaTone="positive"
          detail="Rebalanced quarterly"
        />
        <MetricTile
          label="Contrast Floor"
          value=">= 4.5:1"
          delta="WCAG AA"
          deltaTone="accent"
          detail="Solid & ink across all tiers"
        />
        <MetricTile label="Font Subsets" value="12 woff2" detail="Newsreader + Jakarta italic" />
      </div>

      <Card class="flex flex-col gap-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-display text-xl font-medium text-text">Interactive Controls</h2>
          <div class="flex items-center gap-2">
            <Tooltip content="Portaled actions menu with checkboxes and keyboard nav">
              <Menu
                trigger="Options"
                ariaLabel="Preview options"
                items={[
                  {
                    id: "labels",
                    label: "Show axis labels",
                    checked: showLabels(),
                    closeOnSelect: false,
                    onSelect: () => setShowLabels((v) => !v),
                  },
                  {
                    id: "bands",
                    label: "Show confidence band",
                    checked: showBands(),
                    closeOnSelect: false,
                    onSelect: () => setShowBands((v) => !v),
                  },
                  {
                    id: "reset",
                    label: "Reset allocation",
                    trailing: "72%",
                    separatorBefore: true,
                    onSelect: () => {
                      setAllocation(72);
                      toast.info("Allocation reset to 72%");
                    },
                  },
                  {
                    id: "delete",
                    label: "Delete snapshot",
                    tone: "danger",
                    onSelect: () => setConfirmOpen(true),
                  },
                ]}
              />
            </Tooltip>
            <IconButton
              aria-label="Open example sheet"
              variant="secondary"
              onClick={() => props.onOpenSheet()}
            >
              <svg
                viewBox="0 0 20 20"
                class="h-4 w-4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M4 6h12M4 10h12M4 14h8" />
              </svg>
            </IconButton>
            <ThemeToggleButton />
          </div>
        </div>

        <Tabs items={TAB_ITEMS} value={tab()} onChange={setTab} ariaLabel="Primitive demos" />

        <TabPanel value="form" activeValue={tab()} class="flex flex-col gap-5">
          <div class="grid gap-4 sm:grid-cols-2">
            <Field label="Location" hint="City, state, or station">
              <Input placeholder="Minneapolis, MN" />
            </Field>
            <Field label="Units">
              <Select>
                <option value="us">Imperial (°F, in)</option>
                <option value="metric">Metric (°C, mm)</option>
              </Select>
            </Field>
            <Field label="Alert Email" error={emailError()}>
              <Input
                type="email"
                value={email()}
                onInput={(e) => setEmail(e.currentTarget.value)}
              />
            </Field>
            <Field label="Notes">
              <Textarea rows={2} placeholder="Optional observation notes" />
            </Field>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="surface-tile flex flex-col gap-2 p-4">
              <Checkbox
                checked={checked()}
                onChange={setChecked}
                label="Include ensemble spread"
                description="Shade 10th to 90th percentile confidence intervals"
              />
              <Switch
                checked={alertsEnabled()}
                onChange={setAlertsEnabled}
                label="Severe advisories"
                description="Surface time-sensitive warnings above the fold"
              />
            </div>
            <div class="surface-tile flex flex-col justify-between gap-3 p-4">
              <Slider
                label="Target equity weight"
                min={20}
                max={100}
                step={2}
                value={allocation()}
                onChange={setAllocation}
                formatValue={(v) => `${v}%`}
              />
              <ProgressBar
                pct={allocation()}
                bandRange={[60, 80]}
                tone="accent"
                aria-label="Target equity allocation"
              />
            </div>
          </div>

          <Disclosure title="Methodology & Assumptions" summary="2026 baseline">
            <p class="leading-relaxed">
              Dual-role mineral tokens separate jewel-tone graphical fills from contrast-calibrated
              small-text ink across warm obsidian and alabaster surfaces.
            </p>
          </Disclosure>
        </TabPanel>

        <TabPanel value="feedback" activeValue={tab()} class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={() => props.onOpenSheet()}>
              Open Sheet
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                toast.success("Saved changes", {
                  action: {
                    label: "Undo",
                    onClick: () => toast.info("Changes reverted"),
                  },
                })
              }
            >
              Toast with Undo
            </Button>
            <Button variant="ghost" onClick={() => toast.error("Network request timed out")}>
              Error Toast
            </Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Confirm Dialog
            </Button>
            <ConfirmButton
              label="Delete Inline"
              confirmLabel="Confirm Delete"
              onConfirm={() => toast.success("Deleted")}
            />
          </div>

          <div class="surface-tile flex flex-wrap items-center gap-2 p-4">
            <Badge tone="neutral">Neutral</Badge>
            <Badge tone="accent">Accent</Badge>
            <Badge tone="indigo">Indigo</Badge>
            <Badge tone="cerulean">Cerulean</Badge>
            <Badge tone="sage">Sage</Badge>
            <Badge tone="terracotta">Terracotta</Badge>
            <Badge tone="plum">Plum</Badge>
            <Badge tone="teal">Teal</Badge>
            <Badge tone="amber">Amber</Badge>
            <Badge tone="violet">Violet</Badge>
            <Badge tone="rose">Rose</Badge>
          </div>

          <EmptyState title="No saved views yet" />
        </TabPanel>

        <TabPanel value="skeletons" activeValue={tab()} class="flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs text-muted">
              Borderless shimmer placeholders with reduced-motion fallback
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowPageSkeleton((prev) => !prev)}
            >
              {showPageSkeleton() ? "Show Samples" : "Preview PageSkeleton"}
            </Button>
          </div>
          <Show when={!showPageSkeleton()} fallback={<PageSkeleton rows={2} />}>
            <div class="surface-tile flex flex-col gap-4 p-4">
              <div class="flex items-center gap-3">
                <Skeleton variant="circle" class="h-11 w-11 shrink-0" />
                <Skeleton variant="text" lines={2} class="flex-1" />
              </div>
              <Skeleton variant="rect" class="h-20 w-full" />
              <Skeleton variant="text" lines={3} aria-label="Loading summary lines" />
            </div>
          </Show>
        </TabPanel>
      </Card>

      <ConfirmDialog
        open={confirmOpen()}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          toast.success("Snapshot removed");
        }}
        title="Delete snapshot?"
        description="This removes the saved preview snapshot from local state."
        confirmLabel="Delete"
      />
    </div>
  );
}
