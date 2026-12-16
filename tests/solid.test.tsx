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
  PageSkeleton,
  resetSheetScrollLockForTests,
  SegmentedControl,
  Sheet,
  Skeleton,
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
    fireEvent.click(getByRole("button", { name: /Second/ }));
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

  it("renders tonal Card, EmptyState, and PageSkeleton without wireframe borders", () => {
    const { getByText, container } = render(() => (
      <>
        <Card tonal>Clean Panel</Card>
        <EmptyState title="No data yet" description="Nothing to show" />
        <PageSkeleton rows={2} />
      </>
    ));
    const card = getByText("Clean Panel");
    expect(card.className).toContain("tonal-panel");
    expect(card.className).not.toContain("border-border");
    expect(container.innerHTML).not.toContain("border-dashed");
    expect(container.innerHTML).not.toContain("border-border");
    expect(container.querySelectorAll(".skeleton").length).toBe(3);
  });

  it("updates Sheet transitions dynamically on matchMedia prefers-reduced-motion changes and cleans up listener", () => {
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
      <Sheet open={open()} onClose={() => setOpen(false)} title="Motion Test">
        <p>Body</p>
      </Sheet>
    ));
    flush();

    const dialog = container.querySelector("dialog") as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(dialog.style.transition).toBe("transform 0.22s ease, max-height 0.22s ease");
    expect(addEventListener).toHaveBeenCalledWith("change", expect.any(Function));

    // Toggle reduced motion ON dynamically
    matchesReduced = true;
    for (const cb of listeners) cb({ matches: true } as MediaQueryListEvent);
    flush();
    expect(dialog.style.transition).toBe("none");

    // Toggle reduced motion OFF dynamically
    matchesReduced = false;
    for (const cb of listeners) cb({ matches: false } as MediaQueryListEvent);
    flush();
    expect(dialog.style.transition).toBe("transform 0.22s ease, max-height 0.22s ease");

    // Close sheet and confirm listener cleanup
    setOpen(false);
    flush();
    expect(removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));
    expect(listeners.size).toBe(0);
  });

  it("handles undefined and partial window.matchMedia stubs safely in Sheet and ThemeProvider", () => {
    const stubs: Array<() => unknown> = [
      () => undefined,
      () => ({ matches: false }),
    ];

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

  it("shows and dismisses Toast notifications", () => {
    function Trigger() {
      const toast = useToast();
      return <Button onClick={() => toast.success("Saved!")}>Notify</Button>;
    }
    const { getByRole, queryByText } = render(() => (
      <ToastProvider durationMs={60000}>
        <Trigger />
      </ToastProvider>
    ));
    fireEvent.click(getByRole("button", { name: "Notify" }));
    flush();
    expect(queryByText("Saved!")).toBeTruthy();
    fireEvent.click(getByRole("button", { name: /Dismiss notification: Saved!/ }));
    flush();
    expect(queryByText("Saved!")).toBeNull();
  });
});
