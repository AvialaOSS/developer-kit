import {
  DirectionArrowDownLight,
  DirectionArrowUpLight,
} from "@aviala-design/icons";
import {
  NumberInput as UiNumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
  type NumberInputState,
} from "@ui-sdk/react/number-input";
import {
  forwardRef,
  isValidElement,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { renderSlotIcon } from "../lib/render-slot-icon";
import { cn } from "../lib/utils";
import { spiralDebugId } from "../lib/spiral-debug";
import { useLocaleMessages } from "../locale";
import { typographyVariants } from "./typography";
import { Badge } from "./badge";
import {
  inputRootVariants,
  type InputAppearance,
  type InputSize,
  type InputState,
} from "./input";
import { useResolvedControlError } from "./form-field-context";

/** Figma Components → Information Collect → NumberInput (197:3237) */
export type NumberInputStyle = "default" | "monospaced";

function resolveInputState(
  value: string | number | readonly string[] | undefined,
  defaultValue: string | number | readonly string[] | undefined,
  focused: boolean
): InputState {
  const current = value ?? defaultValue ?? "";
  if (String(current).length === 0) return "empty";
  return focused ? "typing" : "fill";
}

function parseNumeric(raw: string): number | null {
  if (raw.trim() === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function clamp(value: number, min?: number, max?: number): number {
  let next = value;
  if (min !== undefined && Number.isFinite(min)) next = Math.max(min, next);
  if (max !== undefined && Number.isFinite(max)) next = Math.min(max, next);
  return next;
}

function stepValue(
  current: number | null,
  direction: 1 | -1,
  step: number,
  min?: number,
  max?: number
): number {
  const base = current ?? (direction > 0 ? (min ?? 0) : (max ?? 0));
  const next = clamp(base + direction * step, min, max);
  // Avoid float noise for common decimal steps
  const precision = Math.max(
    decimalPlaces(step),
    decimalPlaces(base),
    decimalPlaces(min ?? 0),
    decimalPlaces(max ?? 0)
  );
  return Number(next.toFixed(precision));
}

function decimalPlaces(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const text = String(n);
  const i = text.indexOf(".");
  return i === -1 ? 0 : text.length - i - 1;
}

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

const numberInputRootVariants = inputRootVariants;

export type NumberInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "type" | "value" | "defaultValue" | "onChange"
> & {
  /** Figma `Size` */
  size?: InputSize;
  /** Figma `All-Round` */
  allRound?: boolean;
  /** Figma `Appearance` — filled default, gradient outline, or no background */
  appearance?: InputAppearance;
  /** Figma `Style` — Default vs Monospaced (tabular / light numeric) */
  inputStyle?: NumberInputStyle;
  /** Alias for `inputStyle`; wins when both are passed. */
  numberStyle?: NumberInputStyle;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  leftBadge?: ReactNode;
  rightBadge?: ReactNode;
  /** Figma `showNumberControlButton` — vertical steppers */
  showControls?: boolean;
  /** When false, input sizes to content */
  fullWidth?: boolean;
  error?: boolean;
  value?: number | string | "";
  defaultValue?: number | string;
  step?: number;
  min?: number;
  max?: number;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  /** Fires with the parsed number (or `null` when empty / invalid) */
  onValueChange?: (value: number | null) => void;
};

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      className,
      size = "regular",
      allRound = false,
      appearance = "default",
      inputStyle = "default",
      numberStyle,
      leftIcon,
      rightIcon,
      leftBadge,
      rightBadge,
      showControls = true,
      fullWidth = true,
      error,
      disabled,
      value,
      defaultValue,
      step = 1,
      min,
      max,
      onChange,
      onValueChange,
      onFocus,
      onBlur,
      onKeyDown,
      readOnly,
      required,
      name,
      form,
      ...props
    },
    ref
  ) => {
    const locale = useLocaleMessages("NumberInput");
    const resolvedStyle = numberStyle ?? inputStyle;
    const [focused, setFocused] = useState(false);
    const [internalValue, setInternalValue] = useState(() =>
      defaultValue === undefined || defaultValue === null
        ? ""
        : String(defaultValue)
    );
    const resolvedValue =
      value !== undefined
        ? value === ""
          ? ""
          : String(value)
        : internalValue;
    const inputState = resolveInputState(resolvedValue, undefined, focused);
    const resolvedError = useResolvedControlError(error);
    const numericValue =
      value === undefined
        ? undefined
        : value === ""
          ? null
          : parseNumeric(String(value));
    const numericDefaultValue =
      defaultValue === undefined || defaultValue === null
        ? undefined
        : parseNumeric(String(defaultValue));
    const stepAmount = Number.isFinite(step) && step !== 0 ? Math.abs(step) : 1;

    return (
      <UiNumberInput
        value={numericValue}
        defaultValue={value === undefined ? numericDefaultValue : undefined}
        onValueChange={(next) => {
          if (value === undefined) {
            setInternalValue(next === null ? "" : String(next));
          }
          onValueChange?.(next);
        }}
        min={min}
        max={max}
        step={stepAmount}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        name={name}
        form={form}
        className={cn(
          inputRootVariants({ fullWidth, appearance }),
          "aviala-number-input",
          className
        )}
        render={(
          elementProps: Record<string, any>,
          state: NumberInputState
        ) => {
          const { children, ...rootProps } = elementProps;
          return (
            <div
              {...rootProps}
              data-size={size}
              data-input-kind="number"
              data-appearance={appearance}
              data-all-round={allRound ? "true" : undefined}
              data-input-state={inputState}
              data-input-style={resolvedStyle}
              data-error={resolvedError ? "true" : undefined}
              data-disabled={state.disabled ? "true" : undefined}
              {...spiralDebugId("number-input")}
            >
              {children}
            </div>
          );
        }}
      >
        {renderSlotIcon(
          leftIcon,
          "aviala-input__slot",
          "number-input.left-icon",
          "var(--input-slot-icon-size, var(--number-input-size-icon-width))"
        )}
        {renderBadgeArea(leftBadge)}

        <div
          className="aviala-input__field relative z-[1] flex min-w-0 flex-1 flex-col justify-center"
          {...spiralDebugId("number-input.field")}
        >
          <NumberInputControl
            ref={ref}
            aria-invalid={resolvedError || undefined}
            className={cn(
              typographyVariants({ level: "text" }),
              "aviala-number-input__input w-full min-w-0 border-0 bg-transparent p-0 text-[var(--input-fg,var(--text-text-normal-text-black))] outline-none",
              "disabled:cursor-not-allowed"
            )}
            data-content={resolvedStyle === "monospaced" ? "number" : "text"}
            onChange={onChange}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
              onKeyDown?.(event);
            }}
            {...props}
          />
        </div>

        {renderBadgeArea(rightBadge)}
        {renderSlotIcon(
          rightIcon,
          "aviala-input__slot",
          "number-input.right-icon",
          "var(--input-slot-icon-size, var(--number-input-size-icon-width))"
        )}

        {showControls ? (
          <div
            className="aviala-number-input__controls"
            {...spiralDebugId("number-input.controls")}
          >
            <NumberInputIncrement
              className="aviala-number-input__step aviala-number-input__step--up"
              aria-label={locale.increment}
              {...spiralDebugId("number-input.step-up")}
            >
              <DirectionArrowUpLight
                width="var(--input-slot-icon-size, var(--size-regular))"
                height="var(--input-slot-icon-size, var(--size-regular))"
                aria-hidden
              />
            </NumberInputIncrement>
            <NumberInputDecrement
              className="aviala-number-input__step aviala-number-input__step--down"
              aria-label={locale.decrement}
              {...spiralDebugId("number-input.step-down")}
            >
              <DirectionArrowDownLight
                width="var(--input-slot-icon-size, var(--size-regular))"
                height="var(--input-slot-icon-size, var(--size-regular))"
                aria-hidden
              />
            </NumberInputDecrement>
          </div>
        ) : null}
      </UiNumberInput>
    );
  }
);
NumberInput.displayName = "NumberInput";

export { parseNumeric, clamp, stepValue, decimalPlaces, resolveInputState };
export { numberInputRootVariants };