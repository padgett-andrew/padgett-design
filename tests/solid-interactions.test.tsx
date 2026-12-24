import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  Card,
  CardButton,
  CardLink,
  ConfirmButton,
  ConfirmDialog,
  Field,
  getCardClasses,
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

  it("supports Toast per-item aria-atomic, action/Undo buttons, >=44px dismiss target, tap/swipe dismiss, hover/focus pause, durationMs <= 0 sticky, and useToast error", () => {
    vi.useFakeTimers();

    expect(() => {
      function Bad() {
        useToast();
        return null;
      }
      render(() => <Bad />);
    }).toThrow(/ToastProvider/);

    const onUndo = vi.fn();
    const onUndoUpdated = vi.fn();

    function Trigger() {
      const toast = useToast();
      return (
        <div>
          <Button onClick={() => toast.info("Heads up")}>Info</Button>
          <Button onClick={() => toast.success("Synced")}>Success</Button>
          <Button
            onClick={() =>
              toast.success("Logged 16 oz water", {
                action: { label: "Undo", onClick: onUndo },
              })
            }
          >
            With Undo
          </Button>
          <Button
            onClick={() =>
              toast.show("Logged 16 oz water", {
                variant: "success",
                action: { label: "Undo", onClick: onUndoUpdated },
                durationMs: 2500,
              })
            }
          >
            Update Undo
          </Button>
        </div>
      );
    }

    const { getByRole, queryByText } = render(() => (
      <ToastProvider durationMs={1000}>
        <Trigger />
      </ToastProvider>
    ));

    // Persistent live regions exist even before any toast is shown, without list-level aria-atomic
    const statusLive = getByRole("status");
    const alertLive = getByRole("alert");
    expect(statusLive.getAttribute("aria-live")).toBe("polite");
    expect(statusLive.getAttribute("aria-atomic")).toBeNull();
    expect(alertLive.getAttribute("aria-live")).toBe("assertive");
    expect(alertLive.getAttribute("aria-atomic")).toBeNull();

    // Success toast item has aria-atomic="true", sage semantic classes, and >=44px dismiss button
    fireEvent.click(getByRole("button", { name: "Success" }));
    flush();
    const dismissBtn = getByRole("button", { name: /Dismiss notification: Synced/ });
    expect(dismissBtn.className).toContain("h-11");
    expect(dismissBtn.className).toContain("w-11");
    const successCard = dismissBtn.closest<HTMLElement>("[data-toast-item]")!;
    expect(successCard).toBeTruthy();
    expect(successCard.tagName).toBe("DIV");
    expect(successCard.getAttribute("aria-atomic")).toBe("true");
    expect(successCard.className).toContain("bg-toast-success-bg");
    expect(successCard.className).toContain("text-sage-bright");
    expect(successCard.className).not.toContain("text-accent-bright");

    // Hover pauses auto-dismiss; mouse leave resumes timer
    fireEvent.mouseEnter(successCard);
    vi.advanceTimersByTime(2000);
    flush();
    expect(queryByText("Synced")).toBeTruthy();

    fireEvent.mouseLeave(successCard);
    vi.advanceTimersByTime(1200);
    flush();
    expect(queryByText("Synced")).toBeNull();

    // Toast with Undo action: no nested buttons, hover+focus pause stays active until both clear, dedup updates in place without remounting or losing focus
    fireEvent.click(getByRole("button", { name: "With Undo" }));
    flush();
    const undoBtn = getByRole("button", { name: "Undo" }) as HTMLButtonElement;
    const undoCard = undoBtn.closest<HTMLElement>("[data-toast-item]")!;
    expect(undoBtn.closest("button")).toBe(undoBtn);
    expect(undoBtn.className).toContain("min-h-[44px]");
    expect(undoBtn.className).toContain("min-w-[44px]");

    // Focus + hover simultaneously: mouseleave while still focused must NOT resume auto-dismiss
    undoBtn.focus();
    fireEvent.focusIn(undoBtn);
    fireEvent.mouseEnter(undoCard);
    fireEvent.mouseLeave(undoCard);
    vi.advanceTimersByTime(2000);
    flush();
    expect(queryByText("Logged 16 oz water")).toBeTruthy();

    // Dedup update preserves exact DOM nodes and activeElement focus while swapping action + durationMs
    fireEvent.click(getByRole("button", { name: "Update Undo" }));
    flush();
    expect(getByRole("button", { name: "Undo" })).toBe(undoBtn);
    expect(undoBtn.closest<HTMLElement>("[data-toast-item]")).toBe(undoCard);
    expect(document.activeElement).toBe(undoBtn);

    // Focus out while hovered must NOT resume auto-dismiss until mouseleave too
    fireEvent.mouseEnter(undoCard);
    fireEvent.focusOut(undoBtn, { relatedTarget: document.body });
    vi.advanceTimersByTime(3000);
    flush();
    expect(queryByText("Logged 16 oz water")).toBeTruthy();

    // Once both focus and hover clear, updated durationMs: 2500 governs auto-dismiss
    fireEvent.mouseLeave(undoCard);
    vi.advanceTimersByTime(1000);
    flush();
    expect(queryByText("Logged 16 oz water")).toBeTruthy();

    fireEvent.click(undoBtn);
    flush();
    expect(onUndo).not.toHaveBeenCalled();
    expect(onUndoUpdated).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(200);
    flush();
    expect(queryByText("Logged 16 oz water")).toBeNull();

    // Info toast: dismiss button stretches over toast body (after:inset-0); horizontal touch drag follows finger & dismisses
    fireEvent.click(getByRole("button", { name: "Info" }));
    flush();
    const infoDismissBtn = getByRole("button", { name: /Dismiss notification: Heads up/ });
    const infoCard = infoDismissBtn.closest<HTMLElement>("[data-toast-item]")!;
    expect(infoCard.className).toContain("text-blue-bright");
    expect(infoCard.className).toContain("bg-surface-raised/95");
    expect(infoDismissBtn.className).toContain("after:inset-0");
    fireEvent.click(infoDismissBtn);
    vi.advanceTimersByTime(200);
    flush();
    expect(queryByText("Heads up")).toBeNull();

    fireEvent.click(getByRole("button", { name: "Info" }));
    flush();
    const swipeCard = getByRole("button", {
      name: /Dismiss notification: Heads up/,
    }).closest<HTMLElement>("[data-toast-item]")!;
    fireEvent.touchStart(swipeCard, { touches: [{ clientX: 20, clientY: 10 }] });
    fireEvent.touchMove(swipeCard, { touches: [{ clientX: 65, clientY: 11 }] });
    flush();
    expect(swipeCard.style.transform).toBe("translateX(45px)");
    fireEvent.touchEnd(swipeCard, { changedTouches: [{ clientX: 110, clientY: 12 }] });
    vi.advanceTimersByTime(200);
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
          Chart Div Container
        </Card>
        <CardButton onClick={onCardClick}>Semantic Card Action</CardButton>
        <CardLink href="/details" variant="bordered">
          Semantic Card Link
        </CardLink>
      </div>
    ));
    flush();

    // FormFields: custom id syncs label[for] and merges aria-describedby
    const input = getByLabelText("Ticker") as HTMLInputElement;
    expect(input.id).toBe("custom-ticker");
    expect(input.getAttribute("aria-describedby")).toBe("external-note custom-ticker-hint");

    // SegmentedControl: ArrowRight/ArrowLeft/Home/End keyboard navigation on role="radio" & valid py-0.5 badge
    const alphaBtn = getByRole("radio", { name: "Alpha" });
    const betaBtn = getByRole("radio", { name: /Beta/ });
    expect(betaBtn.innerHTML).toContain("py-0.5");
    expect(betaBtn.innerHTML).not.toContain("py-0.2");
    fireEvent.keyDown(alphaBtn, { key: "ArrowRight" });
    flush();
    expect(seg()).toBe("b");
    fireEvent.keyDown(betaBtn, { key: "End" });
    flush();
    expect(seg()).toBe("c");
    fireEvent.keyDown(getByRole("radio", { name: "Gamma" }), { key: "Home" });
    flush();
    expect(seg()).toBe("a");
    fireEvent.keyDown(alphaBtn, { key: "ArrowLeft" });
    flush();
    expect(seg()).toBe("c");

    // ProgressBar: NaN clamped to 0, invalid band omitted, valid band rendered via CSS overlay
    const corruptBar = getByRole("progressbar", { name: "Corrupt metric" });
    expect(corruptBar.getAttribute("aria-valuenow")).toBe("0");
    expect(corruptBar.innerHTML).not.toContain("NaN");
    expect(corruptBar.querySelector("[data-progress-band]")).toBeNull();

    const validBar = getByRole("progressbar", { name: "Valid band" });
    const validBand = validBar.querySelector<HTMLElement>("[data-progress-band]")!;
    expect(validBand).toBeTruthy();
    expect(validBand.style.left).toBe("20%");
    expect(validBand.style.width).toBe("50%");

    // Button aria-busy during loading
    const savingBtn = getByRole("button", { name: "Saving" });
    expect(savingBtn.getAttribute("aria-busy")).toBe("true");

    // Plain Card div never adds cursor-pointer (even if onClick is passed); semantic CardButton & CardLink do
    const heroCard = getByText("Hero Interactive");
    expect(heroCard.className).toContain("surface-panel-interactive");
    expect(heroCard.className).not.toContain("cursor-pointer");
    const chartCard = getByText("Chart Div Container");
    expect(chartCard.className).toContain("surface-panel-interactive");
    expect(chartCard.className).not.toContain("cursor-pointer");

    const cardBtn = getByRole("button", { name: "Semantic Card Action" }) as HTMLButtonElement;
    expect(cardBtn.type).toBe("button");
    expect(cardBtn.className).toContain("surface-panel");
    expect(cardBtn.className).toContain("surface-panel-interactive");
    expect(cardBtn.className).toContain("cursor-pointer");
    expect(cardBtn.className).toContain("focus-visible:ring-2");
    expect(cardBtn.className).toContain("min-h-[44px]");
    fireEvent.click(cardBtn);
    expect(onCardClick).toHaveBeenCalledTimes(1);

    const cardLink = getByRole("link", { name: "Semantic Card Link" }) as HTMLAnchorElement;
    expect(cardLink.getAttribute("href")).toBe("/details");
    expect(cardLink.className).toContain("surface-panel-bordered");
    expect(cardLink.className).toContain("surface-panel-interactive");
    expect(cardLink.className).toContain("cursor-pointer");
    expect(cardLink.className).toContain("focus-visible:ring-2");

    expect(getCardClasses({ calm: true, interactive: true })).toEqual([
      "surface-tile",
      "p-5 sm:p-6",
      "surface-panel-interactive",
    ]);
    expect(container.querySelectorAll("dialog")).toHaveLength(0);
  });
});
