import { createSignal, For } from "solid-js";
import { Card, Switch } from "../../src/solid/index";
import { RADIUS_SCALE_ROWS, SPACING_SCALE_ROWS, TYPE_SCALE_ROWS } from "../lib/specimen-data";

const NUMERICAL_ROWS = [
  { label: "Portfolio liquid", value: "$142,850.14", delta: "+3.42%" },
  { label: "Monthly spend", value: "$8,935.00", delta: "-1.18%" },
  { label: "Ensemble peak", value: "68.4°F", delta: "+11.2°" },
  { label: "Calorie intake", value: "2,310 kcal", delta: "-0.40%" },
] as const;

export function TypographySpecimen() {
  const [tabular, setTabular] = createSignal(true);

  return (
    <section aria-label="Typography and architectural scale" class="flex flex-col gap-4">
      <div>
        <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
          Typography &amp; Architectural Scale
        </h2>
        <p class="mt-0.5 text-sm text-text-secondary">
          Optical-sized serif display headlines paired with native italic body sans, tabular
          numerals, and disciplined spacing and radii.
        </p>
      </div>

      <div class="grid gap-4 lg:grid-cols-12">
        <Card class="flex flex-col gap-4 lg:col-span-7">
          <div class="divide-y divide-border">
            <For each={TYPE_SCALE_ROWS}>
              {(row) => (
                <div class="flex flex-col gap-1.5 py-3.5 first:pt-0 last:pb-0">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span class="font-medium text-text-secondary">
                      {row.role} · {row.family}
                    </span>
                    <span class="font-mono">{row.token}</span>
                  </div>
                  <p class={row.cssClass}>{row.sample}</p>
                </div>
              )}
            </For>
          </div>
        </Card>

        <div class="flex flex-col gap-4 lg:col-span-5">
          <Card class="flex flex-col gap-3">
            <span class="label-micro">True Italic Subsets</span>
            <p class="font-display text-2xl leading-snug text-text">
              Newsreader upright and <em>true italic cuts</em> scale optically from title to body.
            </p>
            <p class="text-sm leading-relaxed text-text-secondary">
              Plus Jakarta Sans ships both upright and <em>bundled native italic glyphs</em> so
              editorial emphasis never falls back to browser-slanted faux italics.
            </p>
          </Card>

          <Card class="flex flex-col gap-3">
            <div class="flex items-center justify-between gap-2">
              <span class="label-micro">Tabular Numerals (.num)</span>
              <Switch
                checked={tabular()}
                onChange={setTabular}
                ariaLabel="Enable tabular numerals"
              />
            </div>
            <div class="surface-tile divide-y divide-border px-3.5 py-1">
              <For each={NUMERICAL_ROWS}>
                {(item) => (
                  <div class="flex items-center justify-between gap-2 py-2 text-xs">
                    <span class="text-text-secondary">{item.label}</span>
                    <div class="flex items-center gap-3">
                      <span
                        class={[
                          "font-semibold text-text",
                          tabular() ? "num" : "specimen-num-proportional",
                        ]}
                      >
                        {item.value}
                      </span>
                      <span
                        class={[
                          "w-14 text-right font-medium text-accent-ink",
                          tabular() ? "num" : "specimen-num-proportional",
                        ]}
                      >
                        {item.delta}
                      </span>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Card>
        </div>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <Card class="flex flex-col gap-3">
          <span class="label-micro">Spacing Rhythm</span>
          <div class="flex flex-col gap-2.5">
            <For each={SPACING_SCALE_ROWS}>
              {(step) => (
                <div class="flex items-center gap-3 text-xs">
                  <span class="w-18 shrink-0 font-mono text-text-secondary">{step.token}</span>
                  <div class="flex-1">
                    <div
                      class={["h-2.5 rounded-full bg-accent-solid", step.barClass]}
                      aria-hidden="true"
                    />
                  </div>
                  <span class="num w-28 shrink-0 whitespace-nowrap text-right font-mono text-muted">
                    {step.px} · {step.rem}
                  </span>
                </div>
              )}
            </For>
          </div>
        </Card>

        <Card class="flex flex-col gap-3">
          <span class="label-micro">Architectural Radii</span>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <For each={RADIUS_SCALE_ROWS}>
              {(item) => (
                <div class="surface-tile flex flex-col gap-2 p-3">
                  <div
                    class={[
                      "h-10 w-full bg-surface-raised shadow-raised ring-1 ring-border-strong",
                      item.cls,
                    ]}
                    aria-hidden="true"
                  />
                  <div>
                    <p class="num font-mono text-xs font-semibold text-text">{item.px}</p>
                    <p class="text-xs text-muted">{item.usage}</p>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Card>
      </div>
    </section>
  );
}
