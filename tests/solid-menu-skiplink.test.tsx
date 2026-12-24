import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Menu,
  type MenuItem,
  resetSheetScrollLockForTests,
  Sheet,
  SkipLink,
} from "../src/solid/index";

afterEach(() => {
  cleanup();
  resetSheetScrollLockForTests();
  document.body.style.overflow = "";
  vi.restoreAllMocks();
});

describe("@apadgett/design/solid Menu & SkipLink primitives", () => {
  it("implements WAI-ARIA menu semantics, keyboard navigation, initial focus, typeahead, Escape focus restoration, outside-click dismissal, and >=44px targets", () => {
    const onRename = vi.fn();
    const onArchive = vi.fn();
    const onDelete = vi.fn();
    const onDisabled = vi.fn();

    const items: MenuItem[] = [
      { id: "disabled-first", label: "Unavailable", onSelect: onDisabled, disabled: true },
      { id: "rename", label: "Rename", onSelect: onRename, selected: true },
      { id: "archive", label: "Archive", onSelect: onArchive },
      { id: "delete", label: "Delete", onSelect: onDelete, tone: "danger", separatorBefore: true },
    ];

    const { getByRole, getByTestId } = render(() => (
      <div>
        <button type="button" data-testid="outside">
          Outside Button
        </button>
        <Menu trigger="Actions" ariaLabel="Row actions" items={items} />
      </div>
    ));
    flush();

    const trigger = getByRole("button", { name: "Row actions" }) as HTMLButtonElement;
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBeNull();
    expect(screen.queryByRole("menu")).toBeNull();

    // 1. Click opens portaled menu and focuses first enabled item (skipping leading disabled item)
    fireEvent.click(trigger);
    flush();
    const menu = screen.getByRole("menu", { name: "Row actions" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
    expect(menu.querySelector('[role="separator"]')).toBeTruthy();

    const renameItem = screen.getByRole("menuitem", { name: "Rename" }) as HTMLButtonElement;
    const archiveItem = screen.getByRole("menuitem", { name: "Archive" }) as HTMLButtonElement;
    const deleteItem = screen.getByRole("menuitem", { name: "Delete" }) as HTMLButtonElement;
    const disabledItem = screen.getByRole("menuitem", {
      name: "Unavailable",
    }) as HTMLButtonElement;

    expect(document.activeElement).toBe(renameItem);
    expect(renameItem.getAttribute("aria-current")).toBe("true");
    expect(disabledItem.disabled).toBe(true);
    expect(disabledItem.getAttribute("aria-disabled")).toBe("true");
    expect(deleteItem.className).toContain("text-rose");
    for (const item of [renameItem, archiveItem, deleteItem]) {
      expect(item.className).toContain("min-h-[44px]");
      expect(item.className).toContain("focus-visible:ring-2");
    }

    // 2. ArrowDown wraps and skips disabled items; ArrowUp, End, Home, and typeahead move focus
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(archiveItem);

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(deleteItem);

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(renameItem);

    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement).toBe(deleteItem);

    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(renameItem);

    fireEvent.keyDown(menu, { key: "End" });
    expect(document.activeElement).toBe(deleteItem);

    fireEvent.keyDown(menu, { key: "a" });
    expect(document.activeElement).toBe(archiveItem);

    // 3. Escape closes menu and restores focus to trigger
    fireEvent.keyDown(menu, { key: "Escape" });
    flush();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);

    // 4. Trigger ArrowUp opens menu and focuses last enabled item; Enter activates & restores trigger focus
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    flush();
    const deleteActive = screen.getByRole("menuitem", { name: "Delete" });
    expect(document.activeElement).toBe(deleteActive);
    fireEvent.keyDown(deleteActive, { key: "Enter" });
    flush();
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // 5. Trigger ArrowDown opens on first enabled item; outside pointerdown closes without stealing focus
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    flush();
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Rename" }));
    const outside = getByTestId("outside") as HTMLButtonElement;
    outside.focus();
    outside.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    flush();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(outside);

    // 6. Tab closes open menu, leaves default traversal unblocked, and restores focus to trigger (not body)
    fireEvent.keyDown(trigger, { key: "Enter" });
    flush();
    const openMenuForTab = screen.getByRole("menu");
    expect(openMenuForTab).toBeTruthy();
    const tabEvent = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    openMenuForTab.dispatchEvent(tabEvent);
    flush();
    expect(tabEvent.defaultPrevented).toBe(false);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // 7. Clicking disabled item never triggers callback
    fireEvent.click(trigger);
    flush();
    fireEvent.click(screen.getByRole("menuitem", { name: "Unavailable" }));
    expect(onDisabled).not.toHaveBeenCalled();
  });

  it("supports controlled open state and cleanly launches a Sheet from a MenuItem with focus restoration back to trigger", () => {
    const [menuOpen, setMenuOpen] = createSignal(false);
    const [sheetOpen, setSheetOpen] = createSignal(false);

    const { getByRole, container } = render(() => (
      <div>
        <Menu
          trigger="More"
          ariaLabel="More options"
          open={menuOpen()}
          onOpenChange={setMenuOpen}
          items={[{ id: "edit", label: "Edit details", onSelect: () => setSheetOpen(true) }]}
        />
        <Sheet open={sheetOpen()} onClose={() => setSheetOpen(false)} title="Edit Details">
          <p>Details form</p>
        </Sheet>
      </div>
    ));
    flush();

    const trigger = getByRole("button", { name: "More options" });
    fireEvent.click(trigger);
    flush();
    expect(menuOpen()).toBe(true);

    fireEvent.click(screen.getByRole("menuitem", { name: "Edit details" }));
    flush();
    expect(menuOpen()).toBe(false);
    expect(sheetOpen()).toBe(true);
    expect(container.querySelector("dialog")).toBeTruthy();

    // Closing the launched Sheet restores focus back to the Menu trigger button
    setSheetOpen(false);
    flush();
    expect(document.activeElement).toBe(trigger);
  });

  it("renders accessible SkipLink hidden until focused with safe defaults and custom overrides", () => {
    const { getByRole } = render(() => (
      <div>
        <SkipLink />
        <SkipLink href="#forecast" label="Skip to forecast" />
      </div>
    ));

    const defaultLink = getByRole("link", { name: "Skip to main content" }) as HTMLAnchorElement;
    expect(defaultLink.getAttribute("href")).toBe("#main-content");
    expect(defaultLink.className).toContain("sr-only");
    expect(defaultLink.className).toContain("focus:not-sr-only");
    expect(defaultLink.className).toContain("focus:min-h-[44px]");
    expect(defaultLink.className).toContain("focus-visible:ring-2");

    const customLink = getByRole("link", { name: "Skip to forecast" }) as HTMLAnchorElement;
    expect(customLink.getAttribute("href")).toBe("#forecast");
  });

  it("renders Menu in a Portal, flips above bottom viewport edges, supports menuitemcheckbox, trailing slots, and icon trigger shape", () => {
    const [showGrid, setShowGrid] = createSignal(true);
    const { getByRole, container } = render(() => (
      <div class="overflow-hidden">
        <Menu
          trigger="•••"
          ariaLabel="Chart options"
          triggerShape="icon"
          items={[
            {
              id: "grid",
              label: "Show grid",
              checked: showGrid(),
              closeOnSelect: false,
              trailing: "G",
              onSelect: () => setShowGrid((v) => !v),
            },
            {
              id: "export",
              label: "Export CSV",
              trailing: "⌘E",
              onSelect: () => {},
            },
          ]}
        />
      </div>
    ));
    flush();

    const trigger = getByRole("button", { name: "Chart options" }) as HTMLButtonElement;
    expect(trigger.className).toContain("rounded-full");
    // Simulate trigger sitting near bottom edge of a 600px viewport so popup flips to top
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 600 });
    vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue({
      top: 540,
      bottom: 580,
      left: 200,
      right: 244,
      width: 44,
      height: 40,
      x: 200,
      y: 540,
      toJSON: () => ({}),
    });

    fireEvent.click(trigger);
    flush();

    const menu = screen.getByRole("menu", { name: "Chart options" });
    // Portaled outside the overflow-hidden wrapper directly under document.body
    expect(container.contains(menu)).toBe(false);
    expect(document.body.contains(menu)).toBe(true);
    expect(menu.getAttribute("data-placement")).toBe("top");

    const checkItem = screen.getByRole("menuitemcheckbox", { name: /Show grid/ });
    expect(checkItem.getAttribute("aria-checked")).toBe("true");
    expect(checkItem.textContent).toContain("G");

    // closeOnSelect: false keeps menu open while toggling aria-checked
    fireEvent.click(checkItem);
    flush();
    expect(showGrid()).toBe(false);
    expect(checkItem.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("menu", { name: "Chart options" })).toBeTruthy();

    const exportItem = screen.getByRole("menuitem", { name: /Export CSV/ });
    expect(exportItem.textContent).toContain("⌘E");
  });
});
