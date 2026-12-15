import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Badge,
  Button,
  Card,
  ConfirmButton,
  EmptyState,
  PageSkeleton,
  SegmentedControl,
  ThemeProvider,
  ThemeToggleButton,
  ToastProvider,
  useToast,
} from "../src/solid/index";

afterEach(cleanup);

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

  it("toggles ThemeProvider between dark and light on documentElement", () => {
    window.localStorage.clear();
    const { getByRole } = render(() => (
      <ThemeProvider storageKey="test-theme" defaultPreference="dark">
        <ThemeToggleButton />
      </ThemeProvider>
    ));
    flush();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    fireEvent.click(getByRole("button", { name: /Switch to light mode/i }));
    flush();
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(window.localStorage.getItem("test-theme")).toBe("light");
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
