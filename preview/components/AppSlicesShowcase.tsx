import { For, Show } from "solid-js";
import { Badge, Button, Card, ProgressBar, useTheme, useToast } from "../../src/solid/index";
import { type AccentName, SANCTUARY_TOKENS } from "../../src/tokens";
import { FLAGSHIP_APPS, type FlagshipAccentId } from "../lib/specimen-data";

function AppSliceBody(props: { readonly id: FlagshipAccentId }) {
  return (
    <>
      <Show when={props.id === "indigo"}>
        <div class="surface-tile flex flex-col gap-2.5 p-3.5">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="label-micro">Essay</span>
            <span class="num text-muted">7 min read</span>
          </div>
          <p class="font-display text-base font-medium leading-snug text-text">
            Why calibrated 4th-down models disagree with sideline intuition
          </p>
          <p class="text-xs text-accent-ink">Read case study →</p>
        </div>
      </Show>

      <Show when={props.id === "sage"}>
        <div class="surface-tile flex flex-col gap-2.5 p-3.5">
          <div class="flex items-baseline justify-between gap-2">
            <span class="num font-display text-2xl font-medium text-text">$142,850</span>
            <span class="num text-xs font-semibold text-accent-ink">+$4,280</span>
          </div>
          <ProgressBar
            pct={74}
            bandRange={[62, 84]}
            tone="accent"
            aria-label="Household monthly pacing"
          />
          <div class="flex items-center justify-between text-xs text-muted">
            <span>Joint 68%</span>
            <span class="num">Runway 4.8 mo</span>
          </div>
        </div>
      </Show>

      <Show when={props.id === "cerulean"}>
        <div class="surface-tile flex flex-col gap-2.5 p-3.5">
          <div class="flex items-baseline justify-between gap-2">
            <div class="flex items-baseline gap-2">
              <span class="num font-display text-2xl font-medium text-text">64°</span>
              <span class="text-xs text-text-secondary">Clear now</span>
            </div>
            <span class="label-micro">MSP</span>
          </div>
          <div class="grid grid-cols-3 gap-2 pt-0.5 text-xs">
            <div>
              <span class="block text-muted">Spread</span>
              <span class="num font-semibold text-text">58°–69°</span>
            </div>
            <div>
              <span class="block text-muted">Wind</span>
              <span class="num font-semibold text-text">9 mph</span>
            </div>
            <div>
              <span class="block text-muted">Dew pt</span>
              <span class="num font-semibold text-accent-ink">46°</span>
            </div>
          </div>
        </div>
      </Show>

      <Show when={props.id === "terracotta"}>
        <div class="surface-tile flex flex-col gap-2.5 p-3.5">
          <div class="flex items-baseline justify-between gap-2">
            <span class="num font-display text-2xl font-medium text-text">2,310 kcal</span>
            <span class="text-xs font-semibold text-accent-ink">In band</span>
          </div>
          <ProgressBar
            pct={86}
            bandRange={[80, 96]}
            tone="accent"
            aria-label="Daily calorie target band"
          />
          <div class="flex items-center justify-between text-xs text-muted">
            <span class="num">P 168g · C 242g · F 68g</span>
            <span class="num">88 oz</span>
          </div>
        </div>
      </Show>

      <Show when={props.id === "plum"}>
        <div class="surface-tile flex flex-col gap-2.5 p-3.5">
          <div class="flex items-baseline justify-between gap-2">
            <span class="num font-display text-2xl font-medium text-text">+4.8% win prob</span>
            <span class="text-xs font-semibold text-accent-ink">Go for it</span>
          </div>
          <ProgressBar
            pct={62}
            bandRange={[50, 56]}
            tone="accent"
            aria-label="Conversion probability vs breakeven"
          />
          <div class="flex items-center justify-between text-xs text-muted">
            <span>4th &amp; 2 · Opp 38</span>
            <span class="num">Breakeven 51%</span>
          </div>
        </div>
      </Show>
    </>
  );
}

export function AppSlicesShowcase(props: {
  readonly accent: AccentName;
  readonly onSelectAccent: (next: FlagshipAccentId) => void;
}) {
  const theme = useTheme();
  const toast = useToast();

  return (
    <section aria-label="Five signature app accents" class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
            Five Signature Mineral Accents
          </h2>
          <p class="mt-0.5 text-sm text-text-secondary">
            Every product claims its own hue at least 30° apart, with separate fill and text roles.
            Select any slice to re-theme this page live.
          </p>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-6">
        <For each={FLAGSHIP_APPS}>
          {(app, idx) => {
            const isActive = () => props.accent === app.id;
            const tokens = () => SANCTUARY_TOKENS[theme.resolved()].minerals[app.id];
            const spanClass = () => (idx() < 3 ? "md:col-span-2" : "md:col-span-3");

            return (
              <div data-accent={app.id} class={["h-full min-w-0", spanClass()]}>
                <Card
                  class={[
                    "flex h-full flex-col justify-between gap-4",
                    isActive() ? "ring-2 ring-accent-solid" : "",
                  ]}
                >
                  <div class="flex flex-col gap-3">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="flex items-center gap-2">
                          <span
                            class="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-accent-solid"
                            aria-hidden="true"
                          />
                          <h3 class="truncate font-display text-lg font-medium text-text">
                            {app.appName}
                          </h3>
                        </div>
                        <p class="mt-0.5 truncate text-xs text-muted">
                          {app.mineralLabel} · {app.domain}
                        </p>
                      </div>
                      <Show when={isActive()}>
                        <Badge tone="accent" class="shrink-0">
                          Active
                        </Badge>
                      </Show>
                    </div>

                    <AppSliceBody id={app.id} />

                    <div class="flex items-center justify-between gap-2 font-mono text-xs text-muted">
                      <span class="num">solid {tokens().solid}</span>
                      <span class="num text-accent-ink">ink {tokens().ink}</span>
                    </div>
                  </div>

                  <div class="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={isActive() ? "primary" : "secondary"}
                      aria-pressed={isActive() ? "true" : "false"}
                      onClick={() => {
                        props.onSelectAccent(app.id);
                        toast.info(`Switched page accent to ${app.mineralLabel}`);
                      }}
                    >
                      {isActive() ? "Active Accent" : `Apply ${app.mineralLabel.split(" ")[1]}`}
                    </Button>
                    <span class="num ml-auto text-xs text-muted">{app.hueDeg}°</span>
                  </div>
                </Card>
              </div>
            );
          }}
        </For>
      </div>
    </section>
  );
}
