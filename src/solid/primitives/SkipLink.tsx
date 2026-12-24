import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

export type SkipLinkProps = Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  /** Target landmark hash selector (default: "#main-content"). */
  href?: string | undefined;
  /** Visible link label when keyboard-focused (default: "Skip to main content"). */
  label?: string | undefined;
  children?: JSX.Element | undefined;
};

/**
 * Keyboard skip-navigation landmark link. Visually hidden until focused,
 * then surfaced at the top-left corner respecting iOS safe-area insets.
 */
export function SkipLink(props: SkipLinkProps) {
  const rest = omit(props, "href", "label", "class", "children");
  return (
    <a
      href={props.href ?? "#main-content"}
      class={[
        "sr-only focus:not-sr-only focus:fixed focus:top-[calc(0.75rem+var(--safe-top))] focus:left-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-[var(--pd-radius-control)] focus:bg-accent-solid focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-accent-solid focus:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        props.class,
      ]}
      {...rest}
    >
      {props.children ?? props.label ?? "Skip to main content"}
    </a>
  );
}
