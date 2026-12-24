import { createSignal } from "solid-js";
import {
  Checkbox,
  Disclosure,
  Field,
  Input,
  ProgressBar,
  Select,
  Slider,
  Switch,
  Textarea,
} from "../../src/solid/index";

export function PrimitivesFormsPanel(props: {
  readonly allocation: number;
  readonly onAllocationChange: (next: number) => void;
}) {
  const [alertEmail, setAlertEmail] = createSignal("not-an-email");
  const [ensembleChecked, setEnsembleChecked] = createSignal(true);
  const [mixedChecked, setMixedChecked] = createSignal(false);
  const [mixedIndeterminate, setMixedIndeterminate] = createSignal(true);
  const [advisoriesOn, setAdvisoriesOn] = createSignal(true);

  const emailError = () => (alertEmail().includes("@") ? undefined : "Enter a valid email address");

  return (
    <div class="flex flex-col gap-5">
      <div class="grid gap-4 sm:grid-cols-2">
        <Field label="City or Station" hint="16px mobile input prevents iOS zoom">
          <Input placeholder="Minneapolis, MN" value="Minneapolis, MN" />
        </Field>
        <Field label="Units">
          <Select>
            <option value="us">Imperial (°F, in)</option>
            <option value="metric">Metric (°C, mm)</option>
          </Select>
        </Field>
        <Field label="Alert Email" error={emailError()}>
          <Input
            type="email"
            value={alertEmail()}
            onInput={(e) => setAlertEmail(e.currentTarget.value)}
          />
        </Field>
        <Field label="Observation Notes">
          <Textarea rows={2} placeholder="Add forecast or review notes" />
        </Field>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="surface-tile flex flex-col gap-2 p-4">
          <Checkbox
            checked={ensembleChecked()}
            onChange={setEnsembleChecked}
            label="Include ensemble spread"
            description="Shade 10th to 90th percentile intervals"
          />
          <Checkbox
            checked={mixedChecked()}
            indeterminate={mixedIndeterminate()}
            onChange={(next) => {
              setMixedIndeterminate(false);
              setMixedChecked(next);
            }}
            label="Select all accounts"
            description={
              mixedIndeterminate()
                ? "Partially selected (indeterminate)"
                : mixedChecked()
                  ? "All accounts included"
                  : "No accounts selected"
            }
          />
          <Switch
            checked={advisoriesOn()}
            onChange={setAdvisoriesOn}
            label="Severe advisories"
            description={
              advisoriesOn()
                ? "Time-sensitive alerts appear above the fold"
                : "Alerts muted until opened"
            }
          />
        </div>

        <div class="surface-tile flex flex-col justify-between gap-4 p-4">
          <Slider
            label="Target equity weight"
            min={20}
            max={100}
            step={2}
            value={props.allocation}
            onChange={props.onAllocationChange}
            formatValue={(v) => `${v}%`}
          />
          <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between text-xs text-muted">
              <span>Target range 60–80%</span>
              <span class="num font-semibold text-text">{props.allocation}%</span>
            </div>
            <ProgressBar
              pct={props.allocation}
              bandRange={[60, 80]}
              tone="accent"
              aria-label="Target equity allocation"
            />
          </div>
        </div>
      </div>

      <Disclosure title="Form & Focus Architecture" summary="Keyboard & touch">
        <p class="leading-relaxed">
          Inputs rest on recessed sunken surfaces with crisp focus rings and automatic rose outlines
          whenever aria-invalid is true.
        </p>
      </Disclosure>
    </div>
  );
}
