import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  Card,
  ConfirmButton,
  ConfirmDialog,
  Field,
  Input,
  ProgressBar,
  resetSheetScrollLockForTests,
  SegmentedControl,
  Sheet,
  ThemeProvider,
  ToastProvider,
  useTheme,
  useToast,
} from "../src/solid/index";
import { IOS_STATUS_BAR_STYLES, THEME_META_COLORS } from "../src/tokens";

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  resetSheetScrollLockForTests();
  document.body.style.overflow = "";
  document.head.innerHTML = "";
  window.localStorage.clear();
  vi.useRealTimers();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
  vi.restoreAllMocks();
});

describe("@apadgett/design/solid interactive edge cases & a11y", () => {
  it("wires Sheet ARIA attributes, grab-handle aria-expanded, focus restoration, stacked scroll lock, native onClose, backdrop click, and ConfirmDialog alertdialog", () => {
    const [open1, setOpen1] = createSignal(false);
    const [open2, setOpen2] = createSignal(false);
    const [confirmOpen, setConfirmOpen] = createSignal(false);
    const onConfirm = vi.fn();

    const { getByRole, container } = render(() => (
      <div>
        <button type="button" onClick={() => setOpen1(true)}>
          Open First
        </button>
        <Sheet
          open={open1()}
          onClose={() => setOpen1(false)}
          title="First Sheet"
          subtitle="Helpful context"
        >
          <ConfirmButton label="Arm Inside" armCooldownMs={0} onConfirm={() => {}} />
          <button type="button" onClick={() => setOpen2(true)}>
            Open Second
          </button>
        </Sheet>
        <Sheet open={open2()} onClose={() => setOpen2(false)} ariaLabel="Untitled Sheet">
          <p>Second body</p>
        </Sheet>
        <ConfirmDialog
          open={confirmOpen()}
          onClose={() => setConfirmOpen(false)}
          onConfirm={onConfirm}
          title="Delete account?"
          description="This permanently removes the account."
          confirmLabel="Yes, Delete"
        />
      </div>
    ));

    const trigger = getByRole("button", { name: "Open First" }) as HTMLButtonElement;
    trigger.focus();
    fireEvent.click(trigger);
    flush();

    const dialogs = container.querySelectorAll("dialog");
    expect(dialogs).toHaveLength(1);
    const firstDialog = dialogs[0] as HTMLDialogElement;
    const h2 = firstDialog.querySelector("h2")!;
    const sub = firstDialog.querySelector("p")!;
    expect(firstDialog.getAttribute("aria-labelledby")).toBe(h2.id);
    expect(firstDialog.getAttribute("aria-describedby")).toBe(sub.id);
    expect(document.body.style.overflow).toBe("hidden");

    // Grab handle toggles aria-expanded
    const grabHandle = firstDialog.querySelector('button[aria-label="Expand drawer"]')!;
    expect(grabHandle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(grabHandle);
    flush();
    expect(grabHandle.getAttribute("aria-expanded")).toBe("true");

    // Armed ConfirmButton inside Sheet disarms on cancel event instead of closing Sheet
    fireEvent.click(getByRole("button", { name: "Arm Inside", hidden: true }));
    flush();
    expect(firstDialog.querySelector("[data-confirm-armed='true']")).toBeTruthy();
    firstDialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    flush();
    expect(open1()).toBe(true);
    expect(firstDialog.querySelector("[data-confirm-armed='true']")).toBeNull();

    // Stacked second sheet preserves scroll lock until both close
    fireEvent.click(getByRole("button", { name: "Open Second", hidden: true }));
    flush();
    const secondDialog = container.querySelectorAll("dialog")[1] as HTMLDialogElement;
    expect(secondDialog.getAttribute("aria-label")).toBe("Untitled Sheet");
    expect(document.body.style.overflow).toBe("hidden");

    // Backdrop click on second sheet closes it, keeping scroll lock for first sheet
    fireEvent.click(secondDialog);
    flush();
    expect(open2()).toBe(false);
    expect(document.body.style.overflow).toBe("hidden");

    // Native dialog close event (e.g. <form method="dialog">) releases scroll lock without leaking
    firstDialog.dispatchEvent(new Event("close"));
    flush();
    expect(open1()).toBe(false);
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(trigger);

    // ConfirmDialog sets role="alertdialog", aria-labelledby, aria-describedby, and calls onConfirm
    setConfirmOpen(true);
    flush();
    const alertDialog = container.querySelector('dialog[role="alertdialog"]')!;
    expect(alertDialog).toBeTruthy();
    const desc = alertDialog.querySelector("p")!;
    expect(alertDialog.getAttribute("aria-describedby")).toBe(desc.id);
    fireEvent.click(getByRole("button", { name: "Yes, Delete", hidden: true }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("manages ConfirmButton focus on arm/Cancel/Escape, respects cooldown, outside click, async busy, and resetKey", async () => {
    vi.useFakeTimers();
    const [resetKey, setResetKey] = createSignal(0);
    let resolveConfirm!: () => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((res) => {
          resolveConfirm = res;
        })
    );

    const { getByRole, getByTestId } = render(() => (
      <div>
        <button type="button" data-testid="other">
          Other Control
        </button>
        <ConfirmButton
          label="Delete Item"
          confirmLabel="Confirm Delete"
          busyLabel="Deleting..."
          armCooldownMs={200}
          resetKey={resetKey()}
          onConfirm={onConfirm}
        />
      </div>
    ));

    // Arm transfers focus into armed Confirm button
    const trigger = getByRole("button", { name: "Delete Item" });
    fireEvent.click(trigger);
    flush();
    const confirmBtn = getByRole("button", { name: "Confirm Delete" });
    expect(document.activeElement).toBe(confirmBtn);

    // Click within cooldown is ignored
    fireEvent.click(confirmBtn);
    expect(onConfirm).not.toHaveBeenCalled();

    // Cancel restores focus back to trigger button
    fireEvent.click(getByRole("button", { name: "Cancel" }));
    flush();
    expect(document.activeElement).toBe(getByRole("button", { name: "Delete Item" }));

    // Escape disarms and restores focus to trigger
    fireEvent.click(getByRole("button", { name: "Delete Item" }));
    flush();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    flush();
    expect(document.activeElement).toBe(getByRole("button", { name: "Delete Item" }));

    // Outside click disarms without stealing focus from outside control
    fireEvent.click(getByRole("button", { name: "Delete Item" }));
    flush();
    const other = getByTestId("other") as HTMLButtonElement;
    other.focus();
    document.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    flush();
    expect(document.activeElement).toBe(other);

    // resetKey disarms
    fireEvent.click(getByRole("button", { name: "Delete Item" }));
    flush();
    setResetKey(1);
    flush();
    expect(getByRole("button", { name: "Delete Item" })).toBeTruthy();

    // After cooldown elapses, async confirm shows busyLabel then disarms on settle
    fireEvent.click(getByRole("button", { name: "Delete Item" }));
    flush();
    vi.advanceTimersByTime(250);
    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));
    flush();
    expect(getByRole("button", { name: "Deleting..." })).toBeTruthy();
    resolveConfirm();
    await Promise.resolve();
    flush();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    const restoredTrigger = getByRole("button", { name: "Delete Item" });
    expect(restoredTrigger).toBeTruthy();
    expect(document.activeElement).toBe(restoredTrigger);
  });

  it("supports Toast info(), sage success styling, persistent aria-live, hover/focus pause, durationMs <= 0 sticky, swipe dismiss, and useToast error", () => {
    vi.useFakeTimers();

    expect(() => {
      function Bad() {
        useToast();
        return null;
      }
      render(() => <Bad />);
    }).toThrow(/ToastProvider/);

    function Trigger() {
      const toast = useToast();
      return (
        <div>
          <Button onClick={() => toast.info("Heads up")}>Info</Button>
          <Button onClick={() => toast.success("Synced")}>Success</Button>
        </div>
      );
    }

    const { getByRole, queryByText } = render(() => (
      <ToastProvider durationMs={1000}>
        <Trigger />
      </ToastProvider>
    ));

    // Persistent live regions exist even before any toast is shown
    const statusLive = getByRole("status");
    const alertLive = getByRole("alert");
    expect(statusLive.getAttribute("aria-live")).toBe("polite");
    expect(statusLive.getAttribute("aria-atomic")).toBe("true");
    expect(alertLive.getAttribute("aria-live")).toBe("assertive");
    expect(alertLive.getAttribute("aria-atomic")).toBe("true");

    // Success toast uses sage semantic classes (not clashing accent text)
    fireEvent.click(getByRole("button", { name: "Success" }));
    flush();
    const successBtn = getByRole("button", { name: /Dismiss notification: Synced/ });
    expect(successBtn.className).toContain("bg-toast-success-bg");
    expect(successBtn.className).toContain("text-sage-bright");
    expect(successBtn.className).not.toContain("text-accent-bright");

    // Hover pauses auto-dismiss; mouse leave resumes timer
    fireEvent.mouseEnter(successBtn);
    vi.advanceTimersByTime(2000);
    flush();
    expect(queryByText("Synced")).toBeTruthy();

    fireEvent.mouseLeave(successBtn);
    vi.advanceTimersByTime(1000);
    flush();
    expect(queryByText("Synced")).toBeNull();

    // Info toast and horizontal swipe dismiss
    fireEvent.click(getByRole("button", { name: "Info" }));
    flush();
    const infoBtn = getByRole("button", { name: /Dismiss notification: Heads up/ });
    expect(infoBtn.className).toContain("text-blue-bright");
    fireEvent.touchStart(infoBtn, { touches: [{ clientX: 20, clientY: 10 }] });
    fireEvent.touchEnd(infoBtn, { changedTouches: [{ clientX: 110, clientY: 12 }] });
    flush();
    expect(queryByText("Heads up")).toBeNull();

    cleanup();

    // durationMs <= 0 stays sticky until manually dismissed
    const sticky = render(() => (
      <ToastProvider durationMs={0}>
        <Trigger />
      </ToastProvider>
    ));
    fireEvent.click(sticky.getByRole("button", { name: "Info" }));
    flush();
    vi.advanceTimersByTime(10_000);
    flush();
    expect(sticky.queryByText("Heads up")).toBeTruthy();
  });

  it("handles ThemeProvider fallbackTheme, matchMedia changes, auto alias, status-bar meta sync, cross-tab storage sync, storage errors, and useTheme error", () => {
    expect(() => {
      function Bad() {
        useTheme();
        return null;
      }
      render(() => <Bad />);
    }).toThrow(/ThemeProvider/);

    document.head.innerHTML =
      '<meta name="theme-color" content="#000000" /><meta name="apple-mobile-web-app-status-bar-style" content="default" />';

    let osPref: "none" | "dark" | "light" = "none";
    const listeners = new Set<() => void>();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn((q: string) => ({
        matches:
          (q.includes("light") && osPref === "light") || (q.includes("dark") && osPref === "dark"),
        addEventListener: (_e: string, cb: () => void) => listeners.add(cb),
        removeEventListener: (_e: string, cb: () => void) => listeners.delete(cb),
      })),
    });

    let themeApi!: ReturnType<typeof useTheme>;
    function Consumer() {
      themeApi = useTheme();
      return null;
    }

    render(() => (
      <ThemeProvider storageKey="sync-theme" defaultPreference="auto" fallbackTheme="light">
        <Consumer />
      </ThemeProvider>
    ));
    flush();

    // "auto" normalizes to "system", and fallbackTheme="light" applies when OS has no preference
    expect(themeApi.preference()).toBe("system");
    expect(themeApi.resolved()).toBe("light");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_META_COLORS.light
    );
    expect(
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute("content")
    ).toBe(IOS_STATUS_BAR_STYLES.light);

    // Dynamic OS matchMedia change switches to dark and updates iOS status bar style
    osPref = "dark";
    for (const cb of listeners) cb();
    flush();
    expect(themeApi.resolved()).toBe("dark");
    expect(
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute("content")
    ).toBe(IOS_STATUS_BAR_STYLES.dark);

    // Cross-tab storage event updates preference & DOM
    window.dispatchEvent(new StorageEvent("storage", { key: "sync-theme", newValue: "light" }));
    flush();
    expect(themeApi.preference()).toBe("light");
    expect(themeApi.resolved()).toBe("light");
    expect(
      document
        .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.getAttribute("content")
    ).toBe(IOS_STATUS_BAR_STYLES.light);

    // Resilient when localStorage throws
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceeded");
    });
    themeApi.setPreference("dark");
    flush();
    expect(themeApi.resolved()).toBe("dark");
  });

  it("hardens FormFields custom id & aria-describedby merging, SegmentedControl keyboard nav, ProgressBar NaN/vector-effect, Button aria-busy, and Card interactive modes", () => {
    const [seg, setSeg] = createSignal<"a" | "b" | "c">("a");
    const onCardClick = vi.fn();

    const { getByLabelText, getByRole, getByText, container } = render(() => (
      <div>
        <Field label="Ticker" hint="Uppercase symbol">
          <Input id="custom-ticker" aria-describedby="external-note" />
        </Field>
        <SegmentedControl
          ariaLabel="Mode"
          value={seg()}
          onChange={setSeg}
          options={[
            { value: "a", label: "Alpha" },
            { value: "b", label: "Beta", badge: 2 },
            { value: "c", label: "Gamma" },
          ]}
        />
        <ProgressBar pct={Number.NaN} bandRange={[Number.NaN, 80]} aria-label="Corrupt metric" />
        <ProgressBar pct={50} bandRange={[20, 70]} aria-label="Valid band" />
        <Button loading>Saving</Button>
        <Card hero interactive>
          Hero Interactive
        </Card>
        <Card chart interactive onClick={onCardClick}>
          Chart Clickable
        </Card>
      </div>
    ));
    flush();

    // FormFields: custom id syncs label[for] and merges aria-describedby
    const input = getByLabelText("Ticker") as HTMLInputElement;
    expect(input.id).toBe("custom-ticker");
    expect(input.getAttribute("aria-describedby")).toBe("external-note custom-ticker-hint");

    // SegmentedControl: ArrowRight/ArrowLeft/Home/End keyboard navigation & valid py-0.5 badge
    const alphaBtn = getByRole("button", { name: "Alpha" });
    const betaBtn = getByRole("button", { name: /Beta/ });
    expect(betaBtn.innerHTML).toContain("py-0.5");
    expect(betaBtn.innerHTML).not.toContain("py-0.2");
    fireEvent.keyDown(alphaBtn, { key: "ArrowRight" });
    flush();
    expect(seg()).toBe("b");
    fireEvent.keyDown(betaBtn, { key: "End" });
    flush();
    expect(seg()).toBe("c");
    fireEvent.keyDown(getByRole("button", { name: "Gamma" }), { key: "Home" });
    flush();
    expect(seg()).toBe("a");
    fireEvent.keyDown(alphaBtn, { key: "ArrowLeft" });
    flush();
    expect(seg()).toBe("c");

    // ProgressBar: NaN clamped to 0, invalid band omitted, valid band lines use non-scaling-stroke
    const corruptBar = getByRole("progressbar", { name: "Corrupt metric" });
    expect(corruptBar.getAttribute("aria-valuenow")).toBe("0");
    expect(corruptBar.innerHTML).not.toContain("NaN");
    expect(corruptBar.querySelectorAll("line")).toHaveLength(0);

    const validBar = getByRole("progressbar", { name: "Valid band" });
    const lines = Array.from(validBar.querySelectorAll("line"));
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line.getAttribute("vector-effect")).toBe("non-scaling-stroke");
    }

    // Button aria-busy during loading
    const savingBtn = getByRole("button", { name: "Saving" });
    expect(savingBtn.getAttribute("aria-busy")).toBe("true");

    // Card interactive works on hero/chart; cursor-pointer only when onClick is attached
    const heroCard = getByText("Hero Interactive");
    expect(heroCard.className).toContain("surface-card-interactive");
    expect(heroCard.className).not.toContain("cursor-pointer");
    const chartCard = getByText("Chart Clickable");
    expect(chartCard.className).toContain("tonal-panel-interactive");
    expect(chartCard.className).toContain("cursor-pointer");
    expect(container.querySelectorAll("dialog")).toHaveLength(0);
  });
});
