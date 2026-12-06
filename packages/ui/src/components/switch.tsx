import {
  Switch as UiSwitch,
  SwitchThumb,
  type SwitchState,
} from "@ui-sdk/react/switch";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "../lib/utils";

/** Figma Components → Basic Input → Switch */
export type SwitchSize = "regular" | "small";

export type SwitchProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "checked" | "defaultChecked" | "value"
> & {
  /** Whether the switch is on. Pass it to control the switch. */
  checked?: boolean;
  /** Whether the switch starts on, when uncontrolled. */
  defaultChecked?: boolean;
  /** Runs when the user turns the switch on or off. */
  onCheckedChange?: (checked: boolean) => void;
  /** The value submitted while the switch is on. */
  value?: string;
  size?: SwitchSize;
};

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
  ({ className, size = "regular", ...props }, ref) => (
    <UiSwitch
      ref={ref}
      className={cn(
        "aviala-switch aviala-focus-ring",
        size === "small" && "aviala-switch--small",
        className
      )}
      render={(elementProps: Record<string, any>, state: SwitchState) => (
        <button
          {...elementProps}
          data-state={state.checked ? "checked" : "unchecked"}
          data-disabled={state.disabled ? "true" : undefined}
        >
          <span aria-hidden className="aviala-switch__surface" />
          <SwitchThumb className="aviala-switch__thumb" />
        </button>
      )}
      {...props}
    />
  )
);
Switch.displayName = "Switch";
