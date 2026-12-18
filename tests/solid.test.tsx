import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  ConfirmButton,
  EmptyState,
  Field,
  Input,
  PageSkeleton,
  ProgressBar,
  resetSheetScrollLockForTests,
  SegmentedControl,
  Select,
  Sheet,
  Skeleton,
  Textarea,
  ThemeProvider,
  ThemeToggleButton,
  ToastProvider,
  useToast,
} from "../src/solid/index";

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  resetSheetScrollLockForTests();
  document.body.style.overflow = "";
  vi.useRealTimers();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
});

describe("@apadgett/design/solid components", () => {
  it("renders Button with loading spinner and disabled state", () => {
    const onClick = vi.fn();
    const { getByRole } = render(() => (
      <Button variant="primary" loading onClick={onClick}>
        Save
      </Button>
    ));
    const btn = getByRole("button", { name: "Save" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.className).toContain("sm:min-h-[40px]");
    expect(btn.className).toContain("rounded-[var(--pd-radius-sm)]");
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders Badge tones and updates SegmentedControl selection", () => {
    const [val, setVal] = createSignal<"a" | "b">("a");
    const { getByRole, getByText } = render(() => (
      <>
        <Badge tone="teal">Weather</Badge>
        <SegmentedControl
          value={val()}
          onChange={setVal}
          options={[
            { value: "a", label: "First" },
            { value: "b", label: "Second", badge: 3 },
          ]}
        />
      </>
    ));
    expect(getByText("Weather")).toBeTruthy();
    const secondBtn = getByRole("button", { name: /Second/ });
    expect(secondBtn.className).toContain("min-h-[44px]");
    expect(secondBtn.className).toContain("min-w-[44px]");
    expect(secondBtn.className).toContain("sm:min-w-0");
    fireEvent.click(secondBtn);
    flush();
    expect(val()).toBe("b");
  });

  it("uses *-bright foregrounds over *-soft backgrounds across all soft Badge tones including terracotta and cerulean", () => {
    const softTones: Exclude<BadgeTone, "neutral">[] = [
      "accent",
      "blue",
      "sage",
      "plum",
      "violet",
      "amber",
      "rose",
      "teal",
      "terracotta",
      "cerulean",
    ];
    const { getByText } = render(() => (
      <div>
        {softTones.map((tone) => (
          <Badge tone={tone}>{`tone-${tone}`}</Badge>
        ))}
      </div>
    ));

    for (const tone of softTones) {
      const el = getByText(`tone-${tone}`);
      expect(el.className).toContain(`bg-${tone}-soft`);
      expect(el.className).toContain(`text-${tone}-bright`);
    }
  });

  it("arms ConfirmButton before triggering onConfirm", () => {
    const onConfirm = vi.fn();
    const { getByRole } = render(() => (
      <ConfirmButton label="Remove" armCooldownMs={0} onConfirm={onConfirm} />
    ));
    fireEvent.click(getByRole("button", { name: "Remove" }));
    flush();
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(getByRole("button", { name: "Confirm" }));
    flush();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("toggles ThemeProvider between dark and light on documentElement with >=44px mobile ThemeToggleButton", () => {
    window.localStorage.clear();
    const { getByRole } = render(() => (
      <ThemeProvider storageKey="test-theme" defaultPreference="dark">
        <ThemeToggleButton />
      </ThemeProvider>
    ));
    flush();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    const toggleBtn = getByRole("button", { name: /Switch to light mode/i });
    expect(toggleBtn.className).toContain("h-11");
    expect(toggleBtn.className).toContain("w-11");
    expect(toggleBtn.className).toContain("sm:h-10");
    expect(toggleBtn.className).toContain("sm:w-10");
    fireEvent.click(toggleBtn);
    flush();
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(window.localStorage.getItem("test-theme")).toBe("light");
  });

  it("associates Field labels, hints, and errors with Input, Select, Textarea, and explicit-for controls", () => {
    const { getByLabelText, getByText } = render(() => (
      <div>
        <Field label="Email Address" hint="Used for notifications">
          <Input type="email" />
        </Field>
        <Field label="Unit System" error="Select a valid unit">
          <Select>
            <option value="us">US</option>
          </Select>
        </Field>
        <Field label="Notes">
          <Textarea />
        </Field>
        <Field label="Custom Control" for="custom-input-id">
          <input id="custom-input-id" type="text" />
        </Field>
      </div>
    ));

    const emailInput = getByLabelText("Email Address") as HTMLInputElement;
    expect(emailInput.tagName).toBe("INPUT");
    expect(emailInput.id).toBeTruthy();
    const hintEl = getByText("Used for notifications");
    expect(emailInput.getAttribute("aria-describedby")).toBe(hintEl.id);
    expect(emailInput.getAttribute("aria-invalid")).toBeNull();

    const unitSelect = getByLabelText("Unit System") as HTMLSelectElement;
    expect(unitSelect.tagName).toBe("SELECT");
    const errorEl = getByText("Select a valid unit");
    expect(errorEl.getAttribute("role")).toBe("alert");
    expect(unitSelect.getAttribute("aria-describedby")).toBe(errorEl.id);
    expect(unitSelect.getAttribute("aria-invalid")).toBe("true");

    const notesTextarea = getByLabelText("Notes") as HTMLTextAreaElement;
    expect(notesTextarea.tagName).toBe("TEXTAREA");
    expect(notesTextarea.id).toBeTruthy();

    const customInput = getByLabelText("Custom Control") as HTMLInputElement;
    expect(customInput.id).toBe("custom-input-id");
  });

  it("renders standalone Input, Select, and Textarea outside Field without throwing", () => {
    const { getByPlaceholderText, getByLabelText } = render(() => (
      <div>
        <Input placeholder="Search foods" />
        <Select aria-label="Standalone unit">
          <option value="g">Grams</option>
        </Select>
        <Textarea placeholder="Standalone notes" />
      </div>
    ));

    const input = getByPlaceholderText("Search foods") as HTMLInputElement;
    expect(input.getAttribute("id")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();

    const select = getByLabelText("Standalone unit") as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");

    const textarea = getByPlaceholderText("Standalone notes") as HTMLTextAreaElement;
    expect(textarea.tagName).toBe("TEXTAREA");
  });

  it("renders ProgressBar with ARIA progressbar semantics, plum tone support, and zero inline style attributes", () => {
    const { getByRole, container } = render(() => (
      <div>
        <ProgressBar pct={72} tone="sage" bandRange={[60, 85]} aria-label="Savings progress" />
        <ProgressBar pct={45} tone="plum" aria-label="Home services status" />
      </div>
    ));

    const bar = getByRole("progressbar", { name: "Savings progress" });
    expect(bar.getAttribute("aria-valuenow")).toBe("72");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(container.innerHTML).not.toMatch(/\sstyle=/i);
    expect(container.querySelectorAll("svg rect").length).toBe(3);
    expect(container.innerHTML).toContain("fill-plum");
  });

  it("renders Skeleton variants, boundary line counts, and accessible status semantics without borders", () => {
    const { container, getByRole } = render(() => (
      <div>
        <Skeleton class="h-12 w-full" />
        <Skeleton variant="circle" class="h-10 w-10" />
        <Skeleton variant="text" lines={0} />
        <Skeleton variant="text" lines={-5} />
        <Skeleton variant="text" lines={Number.NaN} />
        <Skeleton variant="text" lines={Number.POSITIVE_INFINITY} />
        <Skeleton variant="text" lines={Number.NEGATIVE_INFINITY} />
        <Skeleton variant="text" lines={3.9} />
        <Skeleton aria-label="" />
        <Skeleton aria-label="   " />
        <Skeleton variant="text" lines={2} aria-label="  Loading balance  " />
      </div>
    ));

    expect(container.innerHTML).not.toContain("border-border");

    // 1 rect + 1 circle + 5 single clamped text lines + 3 floored text lines + 2 blank-label rects + 2 labeled text lines = 14 .skeleton elements
    const allSkeletonNodes = container.querySelectorAll(".skeleton");
    expect(allSkeletonNodes.length).toBe(14);

    // Floored 3.9 -> 3 lines with final line w-3/4
    const rootChildren = Array.from(container.firstElementChild!.children);
    const flooredStack = rootChildren[7] as HTMLElement;
    const flooredLines = flooredStack.querySelectorAll(".skeleton.skeleton-text");
    expect(flooredLines.length).toBe(3);
    expect(flooredLines[0]!.className).toContain("w-full");
    expect(flooredLines[1]!.className).toContain("w-full");
    expect(flooredLines[2]!.className).toContain("w-3/4");
    expect(flooredStack.getAttribute("aria-hidden")).toBe("true");
    expect(flooredStack.getAttribute("role")).toBeNull();

    // Blank & whitespace-only aria-labels stay aria-hidden without role or aria-label
    for (const idx of [8, 9]) {
      const node = rootChildren[idx] as HTMLElement;
      expect(node.getAttribute("aria-hidden")).toBe("true");
      expect(node.getAttribute("role")).toBeNull();
      expect(node.getAttribute("aria-label")).toBeNull();
    }

    // Trimmed non-empty aria-label sets role="status" and omits aria-hidden
    const statusEl = getByRole("status", { name: "Loading balance" });
    expect(statusEl.getAttribute("aria-hidden")).toBeNull();
    expect(statusEl.querySelectorAll(".skeleton.skeleton-text").length).toBe(2);
  });

  it("defaults Card to borderless tonal-panel while supporting tonal={false}, variant='bordered', EmptyState, and PageSkeleton", () => {
    const { getByText, container } = render(() => (
      <>
        <Card>Default Tonal Panel</Card>
        <Card tonal>Explicit Tonal Panel</Card>
        <Card tonal={false} interactive>
          Bordered Flag Panel
        </Card>
        <Card variant="bordered">Bordered Variant Panel</Card>
        <EmptyState title="No data yet" description="Nothing to show" />
        <PageSkeleton rows={2} />
      </>
    ));
    const defaultCard = getByText("Default Tonal Panel");
    expect(defaultCard.className).toContain("tonal-panel");
    expect(defaultCard.className).not.toContain("surface-card");
    const explicitTonalCard = getByText("Explicit Tonal Panel");
    expect(explicitTonalCard.className).toContain("tonal-panel");
    const borderedFlagCard = getByText("Bordered Flag Panel");
    expect(borderedFlagCard.className).toContain("surface-card");
    expect(borderedFlagCard.className).toContain("surface-card-interactive");
    const borderedVariantCard = getByText("Bordered Variant Panel");
    expect(borderedVariantCard.className).toContain("surface-card");
    expect(container.innerHTML).not.toContain("border-dashed");
    expect(container.innerHTML).not.toContain("border-border");
    expect(container.querySelectorAll(".skeleton").length).toBe(3);
  });

  it("updates Sheet motion classes dynamically on matchMedia prefers-reduced-motion changes without inline styles", () => {
    let matchesReduced = false;
    const listeners = new Set<(e: MediaQueryListEvent) => void>();
    const addEventListener = vi.fn((event: string, cb: (e: MediaQueryListEvent) => void) => {
      if (event === "change") listeners.add(cb);
    });
    const removeEventListener = vi.fn((event: string, cb: (e: MediaQueryListEvent) => void) => {
      if (event === "change") listeners.delete(cb);
    });

    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes("prefers-reduced-motion") ? matchesReduced : false,
        media: query,
        addEventListener,
        removeEventListener,
      })),
    });

    const [open, setOpen] = createSignal(true);
    const { container } = render(() => (
      <Sheet
        open={open()}
        onClose={() => setOpen(false)}
        title="Motion Test"
        footer={<Button onClick={() => setOpen(false)}>Done</Button>}
      >
        <p>Body</p>
      </Sheet>
    ));
    flush();

    const dialog = container.querySelector("dialog") as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/\sstyle=/i);
    expect(dialog.className).toContain("pd-sheet-motion");
    expect(dialog.getAttribute("data-reduced-motion")).toBe("false");
    expect(addEventListener).toHaveBeenCalledWith("change", expect.any(Function));

    // Toggle reduced motion ON dynamically
    matchesReduced = true;
    for (const cb of listeners) cb({ matches: true } as MediaQueryListEvent);
    flush();
    expect(dialog.className).toContain("transition-none");
    expect(dialog.getAttribute("data-reduced-motion")).toBe("true");

    // Toggle reduced motion OFF dynamically
    matchesReduced = false;
    for (const cb of listeners) cb({ matches: false } as MediaQueryListEvent);
    flush();
    expect(dialog.className).toContain("pd-sheet-motion");
    expect(dialog.getAttribute("data-reduced-motion")).toBe("false");

    // Close sheet and confirm listener cleanup
    setOpen(false);
    flush();
    expect(removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));
    expect(listeners.size).toBe(0);
  });

  it("handles undefined and partial window.matchMedia stubs safely in Sheet and ThemeProvider", () => {
    const stubs: Array<() => unknown> = [() => undefined, () => ({ matches: false })];

    for (const stub of stubs) {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: vi.fn(stub),
      });

      const { unmount } = render(() => (
        <ThemeProvider storageKey="partial-mm-theme" defaultPreference="system">
          <Sheet open={true} onClose={() => {}} title="Stub Safe">
            <p>Content</p>
          </Sheet>
        </ThemeProvider>
      ));
      flush();
      expect(document.querySelector("dialog")).toBeTruthy();
      unmount();
      flush();
    }
  });

  it("shows and dismisses Toast notifications, uses assertive alert for errors, caps stack, and clears timers on dismiss/unmount", () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

    function Trigger() {
      const toast = useToast();
      return (
        <div>
          <Button onClick={() => toast.success("Saved!")}>Success</Button>
          <Button onClick={() => toast.error("Sync failed")}>Error</Button>
          <Button onClick={() => toast.show("Toast One")}>One</Button>
          <Button onClick={() => toast.show("Toast Two")}>Two</Button>
        </div>
      );
    }
    const { getByRole, queryByText, unmount } = render(() => (
      <ToastProvider durationMs={3000} maxToasts={2}>
        <Trigger />
      </ToastProvider>
    ));

    // Success toast uses role="status" + aria-live="polite"
    fireEvent.click(getByRole("button", { name: "Success" }));
    flush();
    const statusRegion = getByRole("status");
    expect(statusRegion.getAttribute("aria-live")).toBe("polite");
    expect(queryByText("Saved!")).toBeTruthy();

    // Duplicate message does not create a second toast
    fireEvent.click(getByRole("button", { name: "Success" }));
    flush();
    expect(document.querySelectorAll('[role="status"]').length).toBe(1);

    // Manual dismiss clears pending timer
    clearTimeoutSpy.mockClear();
    fireEvent.click(getByRole("button", { name: /Dismiss notification: Saved!/ }));
    flush();
    expect(queryByText("Saved!")).toBeNull();
    expect(clearTimeoutSpy).toHaveBeenCalled();

    // Error toast uses role="alert" + aria-live="assertive"
    fireEvent.click(getByRole("button", { name: "Error" }));
    flush();
    const alertRegion = getByRole("alert");
    expect(alertRegion.getAttribute("aria-live")).toBe("assertive");
    expect(queryByText("Sync failed")).toBeTruthy();

    // Stack cap evicts oldest toast when maxToasts is exceeded
    fireEvent.click(getByRole("button", { name: "One" }));
    fireEvent.click(getByRole("button", { name: "Two" }));
    flush();
    expect(queryByText("Sync failed")).toBeNull();
    expect(queryByText("Toast One")).toBeTruthy();
    expect(queryByText("Toast Two")).toBeTruthy();

    // Unmount clears remaining timers cleanly
    clearTimeoutSpy.mockClear();
    unmount();
    flush();
    expect(clearTimeoutSpy).toHaveBeenCalledTimes(2);
  });
});
