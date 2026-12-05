import {
  Radio as UiRadio,
  RadioGroup as UiRadioGroup,
  type RadioState,
} from "@ui-sdk/react/radio";
import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useContext,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../lib/utils";
import { TypefacePair } from "./typeface";

/** Figma Components → Information Collect → Radio */
export type RadioGroupDirection = "vertical" | "horizontal";
export type RadioInputVariant = "normal" | "card";

const RadioGroupDisabledContext = createContext(false);

export type RadioGroupProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "value" | "defaultValue" | "onChange"
> & {
  /** Figma Radio Input Group `Direction` */
  direction?: RadioGroupDirection;
  /** The checked radio's value. Pass it to control the group. */
  value?: string | null;
  /** The radio checked at first, when uncontrolled. */
  defaultValue?: string | null;
  /** Runs when the user picks a different radio. */
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  /** Whether arrow keys wrap from the last radio to the first. */
  loop?: boolean;
  orientation?: "horizontal" | "vertical";
};

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      className,
      direction = "vertical",
      orientation,
      disabled,
      onValueChange,
      ...props
    },
    ref
  ) => (
    <RadioGroupDisabledContext.Provider value={disabled ?? false}>
      <UiRadioGroup
        ref={ref}
        className={cn("aviala-radio-group", className)}
        data-direction={direction}
        aria-orientation={orientation}
        disabled={disabled}
        onValueChange={
          onValueChange ? (value) => onValueChange(value ?? "") : undefined
        }
        {...props}
      />
    </RadioGroupDisabledContext.Provider>
  )
);
RadioGroup.displayName = "RadioGroup";

export type RadioGroupItemProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value" | "type"
> & {
  /** What the group's value becomes when this radio is checked. */
  value: string;
  disabled?: boolean;
};

export const RadioGroupItem = forwardRef<HTMLButtonElement, RadioGroupItemProps>(
  ({ className, value, disabled, ...props }, ref) => {
    const groupDisabled = useContext(RadioGroupDisabledContext);

    return (
      <UiRadio
        {...props}
        ref={ref}
        value={value}
        disabled={disabled || groupDisabled}
        className={cn("aviala-radio aviala-focus-ring", className)}
        render={(elementProps: Record<string, any>, state: RadioState) => (
          <button
            {...elementProps}
            data-state={state.checked ? "checked" : "unchecked"}
            data-disabled={state.disabled ? "true" : undefined}
          >
            <span aria-hidden className="aviala-radio__surface" />
            <span aria-hidden className="aviala-radio__indicator" />
          </button>
        )}
      />
    );
  }
);
RadioGroupItem.displayName = "RadioGroupItem";

function renderIcon(node: ReactNode): ReactNode {
  if (!node) return null;
  const icon = 18;
  const content =
    isValidElement(node) && typeof node.type !== "string"
      ? cloneElement(
          node as ReactElement<{
            width?: number;
            height?: number;
            className?: string;
          }>,
          {
            width: icon,
            height: icon,
            className: cn(
              (node as ReactElement<{ className?: string }>).props.className,
              "shrink-0"
            ),
          }
        )
      : node;

  return <span className="aviala-radio-input__icon">{content}</span>;
}

export type RadioInputProps = Omit<RadioGroupItemProps, "children"> & {
  /** Figma Typeface primary line */
  title: ReactNode;
  /** Figma Typeface caption line */
  description?: ReactNode;
  icon?: ReactNode;
  /** Figma Radio Input `Style` */
  variant?: RadioInputVariant;
};

export const RadioInput = forwardRef<HTMLButtonElement, RadioInputProps>(
  (
    {
      className,
      title,
      description,
      icon,
      variant = "normal",
      disabled,
      id,
      ...props
    },
    ref
  ) => (
    <label
      htmlFor={id}
      className={cn("aviala-radio-input", className)}
      data-style={variant}
      data-disabled={disabled ? "true" : undefined}
    >
      <RadioGroupItem ref={ref} id={id} disabled={disabled} {...props} />
      {renderIcon(icon)}
      <TypefacePair
        className="aviala-radio-input__content min-w-0 flex-1"
        title={title}
        description={description}
      />
    </label>
  )
);
RadioInput.displayName = "RadioInput";