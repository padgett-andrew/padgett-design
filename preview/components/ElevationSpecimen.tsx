import { createMemo, createSignal, For } from "solid-js";
import { Card, SegmentedControl, useTheme } from "../../src/solid/index";
import { SANCTUARY_TOKENS } from "../../src/tokens";
import { computeContrast, relativeLuminance } from "../lib/contrast";
import { ELEVATION_TIERS, type ElevationTierId } from "../lib/specimen-data";

type SurfaceVariantMode = "tonal" | "bordered" | "tile";

const VARIANT_OPTIONS = [
  { value: "tonal", label: "Panel" },
  { value: "bordered", label: "Bordered" },
  { value: "tile", label: "Tile" },
] as const;

export function ElevationSpecimen() {
  const theme = useTheme();
  const [selectedTier, setSelectedTier] = createSignal<ElevationTierId>("surfaceRaised");
  const [surfaceStyle, setSurfaceStyle] = createSignal<SurfaceVariantMode>("tonal");

  const activeTier = createMemo(
    () => ELEVATION_TIERS.find((t) => t.id === selectedTier()) ?? ELEVATION_TIERS[3]!
  );

  const tierMetrics = createMemo(() => {
    const id = selectedTier();
    const darkHex = SANCTUARY_TOKENS.dark.surfaces[id];
    const lightHex = SANCTUARY_TOKENS.light.surfaces[id];
    const mode = theme.resolved();
    const currentHex = mode === "dark" ? darkHex : lightHex;
    const textHex = SANCTUARY_TOKENS[mode].text.text;
    const bgHex = SANCTUARY_TOKENS[mode].surfaces.bg;
    return {
      darkHex,
      lightHex,
      darkLum: relativeLuminance(darkHex),
      lightLum: relativeLuminance(lightHex),
      textContrast: computeContrast(textHex, currentHex),
      stepVsCanvas: computeContrast(currentHex, bgHex),
    };
  });

  return (
    <section aria-label="Surface elevation stack" class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-medium text-text sm:text-2xl">
            Surface Elevation Ladder
          </h2>
          <p class="mt-0.5 text-sm text-text-secondary">
            Four monotonic tiers keep active pills, floating menus, and secondary controls crisply
            elevated above cards in both themes.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Surface primitive variant"
          value={surfaceStyle()}
          onChange={setSurfaceStyle}
          options={VARIANT_OPTIONS}
        />
      </div>

      <Card class="flex flex-col gap-5">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <For each={ELEVATION_TIERS}>
            {(tier) => {
              const isSelected = () => selectedTier() === tier.id;
              const currentHex = () => SANCTUARY_TOKENS[theme.resolved()].surfaces[tier.id];
              return (
                <button
                  type="button"
                  aria-pressed={isSelected() ? "true" : "false"}
                  onClick={() => setSelectedTier(tier.id)}
                  class={[
                    "flex min-h-[112px] cursor-pointer flex-col justify-between gap-3 rounded-[var(--pd-radius-tile)] p-4 text-left transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    tier.surfaceClass,
                    isSelected() ? "ring-2 ring-accent-solid" : "ring-1 ring-border",
                  ]}
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="label-micro">{tier.tokenName}</span>
                    <span class="num font-mono text-xs text-muted">L{tier.rank}</span>
                  </div>
                  <div>
                    <p class="text-xs font-medium text-text">{tier.role}</p>
                    <p class="num mt-1 font-mono text-xs text-muted">{currentHex()}</p>
                  </div>
                </button>
              );
            }}
          </For>
        </div>

        <div class="grid gap-4 lg:grid-cols-12">
          <div class="surface-tile flex flex-col justify-between gap-3 p-4 lg:col-span-7">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="label-micro">Inspector · {activeTier().tokenName}</span>
              <span class="num text-xs font-semibold text-accent-ink">
                Text contrast {tierMetrics().textContrast.toFixed(1)}:1
              </span>
            </div>
            <p class="text-sm text-text-secondary">{activeTier().usage}</p>
            <div class="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
              <div>
                <span class="block text-xs text-muted">Dark hex</span>
                <span class="num font-mono text-xs font-semibold text-text">
                  {tierMetrics().darkHex}
                </span>
              </div>
              <div>
                <span class="block text-xs text-muted">Light hex</span>
                <span class="num font-mono text-xs font-semibold text-text">
                  {tierMetrics().lightHex}
                </span>
              </div>
              <div>
                <span class="block text-xs text-muted">Border</span>
                <span class="text-xs font-semibold text-text">{activeTier().borderToken}</span>
              </div>
              <div>
                <span class="block text-xs text-muted">Shadow</span>
                <span class="font-mono text-xs font-semibold text-text">
                  {activeTier().shadowToken}
                </span>
              </div>
            </div>
          </div>

          <div class="flex flex-col justify-between gap-3 rounded-[var(--pd-radius-tile)] bg-bg p-4 ring-1 ring-border lg:col-span-5">
            <div class="flex items-center justify-between gap-2">
              <span class="label-micro">Live Containment Check</span>
              <span class="num font-mono text-xs text-muted">
                L={tierMetrics().darkLum.toFixed(3)} / {tierMetrics().lightLum.toFixed(3)}
              </span>
            </div>
            <div
              class={[
                "flex flex-col gap-2 p-4",
                surfaceStyle() === "tonal"
                  ? "surface-panel"
                  : surfaceStyle() === "bordered"
                    ? "surface-panel-bordered"
                    : "surface-tile",
              ]}
            >
              <p class="font-display text-base font-medium text-text">
                {surfaceStyle() === "tonal"
                  ? "Default borderless panel"
                  : surfaceStyle() === "bordered"
                    ? "Optional hairline outline"
                    : "Borderless recessed inner tile"}
              </p>
              <p class="text-xs text-text-secondary">
                Max one containment layer keeps dense screens calm without stacked borders.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}
