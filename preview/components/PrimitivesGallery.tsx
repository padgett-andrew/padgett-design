import { createSignal, Show } from "solid-js";
import {
  Badge,
  Button,
  Card,
  CardButton,
  CardLink,
  ConfirmButton,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Menu,
  MetricTile,
  PageSkeleton,
  SegmentedControl,
  Skeleton,
  TabPanel,
  Tabs,
  Tooltip,
  useToast,
} from "../../src/solid/index";
import { PrimitivesFormsPanel } from "./PrimitivesFormsPanel";

const GALLERY_TABS = [
  { value: "actions", label: "Actions & Navigation" },
  { value: "forms", label: "Forms & Controls" },
  { value: "feedback", label: "Overlays & Loading" },
] as const;

type GalleryTab = (typeof GALLERY_TABS)[number]["value"];

const VIEW_MODES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly", badge: 3 },
  { value: "monthly", label: "Monthly" },
] as const;

type ViewMode = (typeof VIEW_MODES)[number]["value"];

export function PrimitivesGallery(props: { readonly onOpenSheet: () => void }) {
  const toast = useToast();
  const [tab, setTab] = createSignal<GalleryTab>("actions");
  const [viewMode, setViewMode] = createSignal<ViewMode>("weekly");
  const [busyBtn, setBusyBtn] = createSignal(false);
  const [showGrid, setShowGrid] = createSignal(true);
  const [showDelta, setShowDelta] = createSignal(true);
  const [allocation, setAllocation] = createSignal(72);
  const [archivedCount, setArchivedCount] = createSignal(0);
  const [confirmOpen, setConfirmOpen] = createSignal(false);
  const [showPageSkeleton, setShowPageSkeleton] = createSignal(false);

  const triggerUndoableArchive = () => {
    const prev = archivedCount();
    setArchivedCount(prev + 1);
    toast.success(`Archived item #${prev + 1}`, {
      action: {
        label: "Undo",
        onClick: () => {
          setArchivedCount(prev);
          toast.info("Archive undone");
        },
      },
    });
  };

  return (
    <section aria-label="Interactive primitive gallery" class="flex flex-col gap-4">
      <div>
        <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
          Interactive Primitives
        </h2>
        <p class="mt-0.5 text-sm text-text-secondary">
          Accessible controls with 44px mobile touch targets, focus rings, keyboard roving, and
          portaled overlays.
        </p>
      </div>

      <div class="grid gap-3 sm:grid-cols-3">
        <MetricTile
          label="Target Allocation"
          value={`${allocation()}%`}
          delta={allocation() >= 60 && allocation() <= 80 ? "In band" : "Outside band"}
          deltaTone={allocation() >= 60 && allocation() <= 80 ? "positive" : "accent"}
          detail="Live slider readout"
        />
        <MetricTile
          label="Active Horizon"
          value={viewMode() === "daily" ? "24 hr" : viewMode() === "weekly" ? "7 days" : "30 days"}
          delta={showDelta() ? "+4.2%" : undefined}
          deltaTone="accent"
          detail="Synced with segmented control"
        />
        <MetricTile
          label="Archived Views"
          value={archivedCount()}
          detail="Try Toast Undo in Overlays"
        />
      </div>

      <Card class="flex flex-col gap-5">
        <Tabs
          items={GALLERY_TABS}
          value={tab()}
          onChange={setTab}
          ariaLabel="Primitive categories"
        />

        <TabPanel value="actions" activeValue={tab()} class="flex flex-col gap-5">
          <div class="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" onClick={() => toast.success("Primary action ran")}>
              Primary
            </Button>
            <Button variant="secondary" onClick={() => toast.info("Secondary action ran")}>
              Secondary
            </Button>
            <Button variant="ghost" onClick={() => toast.info("Ghost action ran")}>
              Ghost
            </Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Danger
            </Button>
            <Button
              variant="secondary"
              loading={busyBtn()}
              onClick={() => {
                setBusyBtn(true);
                window.setTimeout(() => setBusyBtn(false), 900);
              }}
            >
              {busyBtn() ? "Syncing" : "Test Loading"}
            </Button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-4">
            <SegmentedControl
              ariaLabel="Horizon view"
              value={viewMode()}
              onChange={setViewMode}
              options={VIEW_MODES}
            />

            <div class="flex items-center gap-2">
              <Menu
                trigger="Options"
                ariaLabel="Chart options menu"
                items={[
                  {
                    id: "grid",
                    label: "Show reference grid",
                    checked: showGrid(),
                    closeOnSelect: false,
                    onSelect: () => setShowGrid((v) => !v),
                  },
                  {
                    id: "delta",
                    label: "Show delta label",
                    checked: showDelta(),
                    closeOnSelect: false,
                    onSelect: () => setShowDelta((v) => !v),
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

              <Tooltip content="Open bottom sheet">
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
              </Tooltip>

              <Tooltip content="Circular icon trigger" placement="bottom">
                <IconButton
                  aria-label="Quick archive item"
                  variant="primary"
                  shape="circle"
                  onClick={triggerUndoableArchive}
                >
                  <svg
                    viewBox="0 0 20 20"
                    class="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M10 4v12M4 10h12" />
                  </svg>
                </IconButton>
              </Tooltip>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <CardButton calm padding="sm" onClick={triggerUndoableArchive}>
              <span class="label-micro">CardButton</span>
              <p class="mt-1 text-sm font-semibold text-text">Native clickable card surface</p>
              <p class="mt-0.5 text-xs text-muted">
                Keyboard operable button semantics with subtle lift.
              </p>
            </CardButton>
            <CardLink
              calm
              padding="sm"
              href="https://apadgett.com/projects"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="label-micro">CardLink</span>
              <p class="mt-1 text-sm font-semibold text-text">Explore live apps ↗</p>
              <p class="mt-0.5 text-xs text-muted">
                Native anchor semantics styled identically across apps.
              </p>
            </CardLink>
          </div>
        </TabPanel>

        <TabPanel value="forms" activeValue={tab()}>
          <PrimitivesFormsPanel allocation={allocation()} onAllocationChange={setAllocation} />
        </TabPanel>

        <TabPanel value="feedback" activeValue={tab()} class="flex flex-col gap-5">
          <div class="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" onClick={() => props.onOpenSheet()}>
              Open Sheet
            </Button>
            <Button variant="secondary" onClick={triggerUndoableArchive}>
              Archive with Undo Toast
            </Button>
            <Button variant="ghost" onClick={() => toast.error("Sync request timed out")}>
              Error Toast
            </Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Confirm Dialog
            </Button>
            <ConfirmButton
              label="Inline Delete"
              confirmLabel="Confirm Delete"
              onConfirm={() => toast.success("Item deleted")}
            />
          </div>

          <div class="surface-tile flex flex-wrap items-center gap-2 p-4">
            <Badge tone="neutral">Neutral</Badge>
            <Badge tone="accent">Active Accent</Badge>
            <Badge tone="indigo">Indigo</Badge>
            <Badge tone="sage">Sage</Badge>
            <Badge tone="cerulean">Cerulean</Badge>
            <Badge tone="terracotta">Terracotta</Badge>
            <Badge tone="plum">Plum</Badge>
            <Badge tone="teal">Teal</Badge>
            <Badge tone="amber">Amber</Badge>
            <Badge tone="violet">Violet</Badge>
            <Badge tone="rose">Rose</Badge>
          </div>

          <div class="grid gap-4 lg:grid-cols-2">
            <div class="surface-tile flex flex-col gap-3 p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="label-micro">Borderless Skeletons</span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowPageSkeleton((prev) => !prev)}
                >
                  {showPageSkeleton() ? "Compact" : "PageSkeleton"}
                </Button>
              </div>
              <Show when={!showPageSkeleton()} fallback={<PageSkeleton rows={2} />}>
                <div class="flex items-center gap-3">
                  <Skeleton variant="circle" class="h-10 w-10 shrink-0" />
                  <Skeleton variant="text" lines={2} class="flex-1" />
                </div>
                <Skeleton variant="rect" class="h-16 w-full" />
              </Show>
            </div>

            <div class="surface-tile flex items-center justify-center p-4">
              <EmptyState title="No saved views yet" />
            </div>
          </div>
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
    </section>
  );
}
