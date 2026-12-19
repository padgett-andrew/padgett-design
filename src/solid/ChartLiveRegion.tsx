export interface ChartLiveRegionProps {
  /** Spoken readout for the active scrubbed chart point; empty/nullish clears the live region. */
  text: string | null | undefined;
  /** Screen-reader politeness level (default: "polite"). */
  politeness?: "polite" | "assertive" | undefined;
  /** Visually hides the region with `.sr-only` while keeping it available to assistive tech (default: true). */
  visuallyHidden?: boolean | undefined;
  /** Optional accessible label describing what this chart live region announces. */
  ariaLabel?: string | undefined;
  class?: string | undefined;
}

/**
 * Persistent screen-reader live region for interactive SVG charts.
 * Stays mounted in the DOM so assistive technologies announce scrubbed point changes reliably.
 */
export function ChartLiveRegion(props: ChartLiveRegionProps) {
  const politeness = () => props.politeness ?? "polite";
  const announcement = () => {
    const raw = props.text;
    return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : "";
  };

  return (
    <div
      role={politeness() === "assertive" ? "alert" : "status"}
      aria-live={politeness()}
      aria-atomic="true"
      aria-label={props.ariaLabel}
      class={[props.visuallyHidden === false ? undefined : "sr-only", props.class]}
    >
      {announcement()}
    </div>
  );
}
