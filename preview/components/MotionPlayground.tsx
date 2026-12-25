import { createEffect, createSignal, For } from "solid-js";
import { Button, Card, Skeleton, Switch } from "../../src/solid/index";
import { MOTION_TRACKS } from "../lib/specimen-data";

function readSystemReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return Boolean(window.matchMedia("(prefers-reduced-motion: reduce)")?.matches);
}

export function MotionPlayground() {
  const [shifted, setShifted] = createSignal(false);
  const [simulateReduced, setSimulateReduced] = createSignal(false);
  const [entranceKey, setEntranceKey] = createSignal(0);
  const [systemReduced, setSystemReduced] = createSignal(readSystemReducedMotion());
  let stageRef: HTMLDivElement | undefined;
  let measureTrackRef: HTMLDivElement | undefined;

  createEffect(
    () => typeof window !== "undefined",
    (hasWin) => {
      if (!hasWin || typeof window.matchMedia !== "function") return;
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => setSystemReduced(Boolean(mq.matches));
      update();
      mq.addEventListener?.("change", update);
      return () => mq.removeEventListener?.("change", update);
    }
  );

  createEffect(
    () => Boolean(stageRef && measureTrackRef),
    (ready) => {
      if (!ready || !stageRef || !measureTrackRef) return;
      const syncTravel = () => {
        if (!stageRef || !measureTrackRef) return;
        const innerWidth = Math.max(0, measureTrackRef.clientWidth - 40);
        stageRef.style.setProperty("--track-travel", `${innerWidth}px`);
      };
      syncTravel();
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(syncTravel);
      ro.observe(measureTrackRef);
      return () => ro.disconnect();
    }
  );

  const replay = () => {
    setShifted((prev) => !prev);
    setEntranceKey((k) => k + 1);
  };

  const reducedActive = () => simulateReduced() || systemReduced();

  return (
    <section aria-label="Motion and reduced motion playground" class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
            Motion &amp; Reduced-Motion Choreography
          </h2>
          <p class="mt-0.5 text-sm text-text-secondary">
            Purposeful ease-out and spring timing tokens that collapse cleanly to static states when
            reduced motion is enabled.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <Switch
            checked={simulateReduced()}
            onChange={setSimulateReduced}
            label="Simulate reduced motion"
          />
          <Button size="sm" variant="primary" onClick={replay}>
            Replay Motion
          </Button>
        </div>
      </div>

      <Card>
        <div
          ref={stageRef}
          data-shifted={shifted() ? "true" : "false"}
          data-reduced={reducedActive() ? "true" : "false"}
          class="specimen-motion-stage grid gap-5 lg:grid-cols-12"
        >
          <div class="flex flex-col gap-3 lg:col-span-8">
            <For each={MOTION_TRACKS}>
              {(track, idx) => (
                <div class="flex flex-col gap-1.5">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span class="font-medium text-text">{track.label}</span>
                    <span class="num font-mono text-muted">
                      {reducedActive()
                        ? "0ms (reduced)"
                        : `${track.durationValue} · ${track.easeToken}`}
                    </span>
                  </div>
                  <div
                    ref={(el) => {
                      if (idx() === 0) measureTrackRef = el;
                    }}
                    data-speed={track.id}
                    class="specimen-motion-track"
                  >
                    <div class="specimen-motion-puck" aria-hidden="true" />
                  </div>
                </div>
              )}
            </For>
          </div>

          <div class="flex flex-col justify-between gap-4 lg:col-span-4">
            <div class="surface-tile flex flex-col gap-3 p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="label-micro">Skeleton Fallback</span>
                <span class="text-xs font-medium text-accent-ink">
                  {reducedActive() ? "Static" : "Shimmer"}
                </span>
              </div>
              <Skeleton variant="text" lines={2} />
              <Skeleton variant="rect" class="h-12 w-full" />
            </div>

            <div class="surface-tile flex flex-col gap-2 p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="label-micro">Entrance Preview</span>
                <span class="num text-xs text-muted">Run #{entranceKey() + 1}</span>
              </div>
              <div
                data-entrance-run={entranceKey()}
                class="rounded-[var(--pd-radius-control)] bg-surface-raised p-3 shadow-raised ring-1 ring-border animate-fade-slide-in"
              >
                <p class="text-xs font-semibold text-text">
                  {reducedActive()
                    ? "Instant appearance (reduced motion)"
                    : "Smooth 6px vertical settle"}
                </p>
                <p class="mt-0.5 text-xs text-muted">
                  OS preference: {systemReduced() ? "reduce" : "no-preference"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}
