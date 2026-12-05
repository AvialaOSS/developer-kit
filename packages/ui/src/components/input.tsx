import { Input as UiInput } from "@ui-sdk/react/input";
import { cva, type VariantProps } from "class-variance-authority";
import {
  forwardRef,
  isValidElement,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { renderSlotIcon } from "../lib/render-slot-icon";
import { cn } from "../lib/utils";
import { spiralDebugId } from "../lib/spiral-debug";
import { typographyVariants } from "./typography";
import { Badge } from "./badge";
import { useResolvedControlError } from "./form-field-context";

/** Figma Components → Information Collect → BaseInput */
export type InputSize = "regular" | "big";
export type InputState = "empty" | "fill" | "typing";
export type InputAppearance = "default" | "outline" | "no-background";

function resolveInputState(
  value: string | number | readonly string[] | undefined,
  defaultValue: string | number | readonly string[] | undefined,
  focused: boolean
): InputState {
  const current = value ?? defaultValue ?? "";
  if (String(current).length === 0) return "empty";
  return focused ? "typing" : "fill";
}

const inputRootVariants = cva("aviala-input relative min-w-0 font-sans", {
  variants: {
    fullWidth: {
      true: "w-full",
      false: "w-auto",
    },
    appearance: {
      default: "",
      outline: "aviala-input--outline",
      "no-background": "aviala-input--no-background",
    },
  },
  defaultVariants: {
    fullWidth: true,
    appearance: "default",
  },
});

function renderBadgeArea(node: ReactNode): ReactNode {
  if (node == null || node === false) return null;

  return (
    <span className="aviala-input__badge-area">
      {isValidElement(node) && node.type === Badge ? (
        node
      ) : (
        <Badge>{node}</Badge>
      )}
    </span>
  );
}

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> &
  Omit<VariantProps<typeof inputRootVariants>, "appearance"> & {
    /** Figma `Size` */
    size?: InputSize;
    /** Figma `All-Round` */
    allRound?: boolean;
    /** Figma `Appearance` — filled default, gradient outline, or no background */
    appearance?: InputAppearance;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
    /** Figma badge area — left slot inside BaseInput */
    leftBadge?: ReactNode;
    /** Figma badge area — right slot inside BaseInput */
    rightBadge?: ReactNode;
    /** When false, input sizes to content (e.g. ColorPicker panel row) */
    fullWidth?: boolean;
    error?: boolean;
  };

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      size = "regular",
      allRound = false,
      appearance = "default",
      leftIcon,
      rightIcon,
      leftBadge,
      rightBadge,
      fullWidth = true,
      error,
      disabled,
      type = "text",
      value,
      defaultValue,
      onChange,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false);
    const [internalValue, setInternalValue] = useState(() =>
      String(defaultValue ?? "")
    );
    const resolvedValue = value !== undefined ? String(value) : internalValue;
    const inputState = resolveInputState(resolvedValue, undefined, focused);
    const resolvedError = useResolvedControlError(error);

    return (
      <div
        className={cn(inputRootVariants({ fullWidth, appearance }), className)}
        data-input-kind="text"
        data-size={size}
        data-appearance={appearance}
        data-all-round={allRound ? "true" : undefined}
        data-input-state={inputState}
        data-error={resolvedError ? "true" : undefined}
        data-disabled={disabled ? "true" : undefined}
        {...spiralDebugId("input")}
      >
        {renderSlotIcon(
          leftIcon,
          "aviala-input__slot",
          "input.left-icon",
          "var(--input-slot-icon-size, var(--base-input-size-icon-width))"
        )}
        {renderBadgeArea(leftBadge)}

        <div
          className="aviala-input__field relative z-[1] flex min-w-0 flex-1 flex-col justify-center"
          {...spiralDebugId("input.field")}
        >
          <UiInput
            ref={ref}
            type={type}
            disabled={disabled}
            value={value === undefined ? undefined : String(value)}
            defaultValue={
              value === undefined && defaultValue !== undefined
                ? String(defaultValue)
                : undefined
            }
            aria-invalid={resolvedError || undefined}
            className={cn(
              typographyVariants({ level: "text" }),
              "w-full min-w-0 border-0 bg-transparent p-0 text-[var(--input-fg,var(--text-text-normal-text-black))] outline-none",
              "disabled:cursor-not-allowed"
            )}
            onChange={(event) => {
              if (value === undefined) {
                setInternalValue(event.target.value);
              }
              onChange?.(event);
            }}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            {...props}
          />
        </div>

        {renderBadgeArea(rightBadge)}
        {renderSlotIcon(
          rightIcon,
          "aviala-input__slot",
          "input.right-icon",
          "var(--input-slot-icon-size, var(--base-input-size-icon-width))"
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export { inputRootVariants };