import {
  PopoverContent as UiPopoverContent,
  type PopoverContentState,
} from "@ui-sdk/react/popover";
import { DirectionArrowDownLight, SymbolRightCircle } from "@aviala-design/icons";
import {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
} from "react";
import { useOverlayPortalContainer } from "../overlay/overlay-container";
import { useResolvedControlError } from "./form-field-context";
import { cn } from "../lib/utils";
import { resolveRovingIndex, resolveRovingMove } from "../lib/roving-focus";
import { usePopupFocusReturn } from "../lib/use-popup-focus-return";
import { useLocaleMessages } from "../locale";
import { Tag } from "./tag";
import { Typography } from "./typography";
import {
  Popover,
  PopoverAnchor,
  PopoverTrigger,
  type PopoverChangeDetails,
} from "./popover";
import { OverlayStateContext } from "./overlay-state";
import type { SelectSize } from "./select";

export interface MultiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface MultiSelectProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "defaultValue" | "onChange"
> {
  options: readonly MultiSelectOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: SelectSize;
  allRound?: boolean;
  error?: boolean;
  name?: string;
}

/** Select's Tag content variant. Popover keeps multiple choices open. */
export const MultiSelect = forwardRef<HTMLDivElement, MultiSelectProps>(
  function MultiSelect(
    {
      options,
      value,
      defaultValue = [],
      onValueChange,
      placeholder = "Select",
      disabled = false,
      size = "regular",
      allRound = false,
      error,
      name,
      className,
      onKeyDown,
      onClick,
      ...props
    },
    ref
  ) {
    const tagLocale = useLocaleMessages("Tag");
    const [internal, setInternal] = useState<readonly string[]>(defaultValue);
    const [open, setOpen] = useState(false);
    useEffect(() => {
      if (disabled) setOpen(false);
    }, [disabled]);
    const selected = [...new Set(value ?? internal)];
    const items = options.filter(
      (option, index) =>
        options.findIndex((item) => item.value === option.value) === index
    );
    const trigger = useRef<HTMLButtonElement>(null);
    const getTrigger = useCallback(() => trigger.current, []);
    const { handleOpenChange: handlePopupFocusReturn } = usePopupFocusReturn({
      getTrigger,
    });
    const handleOpenChange = useCallback(
      (nextOpen: boolean, details?: PopoverChangeDetails) => {
        setOpen(nextOpen && !disabled);
        handlePopupFocusReturn(nextOpen, details);
      },
      [disabled, handlePopupFocusReturn]
    );
    const anchorRef = useRef<HTMLDivElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const search = useRef({ text: "", time: 0 });
    const entryEdge = useRef<"first" | "last">("first");
    const id = useId();
    const container = useOverlayPortalContainer();
    const overlayState = useContext(OverlayStateContext);
    const resolvedError = useResolvedControlError(error);
    const setContentRef = useCallback(
      (node: HTMLDivElement | null) => {
        if (overlayState) overlayState.current.content = node;
      },
      [overlayState]
    );
    const contentStyle = {
      // Bridge Radix Popper's custom properties to the ones @ui-sdk/core sets.
      "--radix-popover-content-transform-origin": "var(--transform-origin)",
      "--radix-popover-content-available-width": "var(--available-width)",
      "--radix-popover-content-available-height": "var(--available-height)",
      "--radix-popover-trigger-width": "var(--anchor-width)",
    } as CSSProperties;
    const setAnchorRef = useCallback(
      (node: HTMLDivElement | null) => {
        anchorRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );
    const anchor = useMemo(
      () => ({
        getBoundingClientRect: () =>
          anchorRef.current?.getBoundingClientRect() ??
          ({ x: 0, y: 0, width: 0, height: 0 } as DOMRect),
      }),
      []
    );
    useEffect(() => {
      if (value !== undefined) return;
      const form = trigger.current?.form;
      const reset = (event: Event) => {
        queueMicrotask(() => {
          if (event.defaultPrevented) return;
          setInternal(defaultValue);
          setOpen(false);
        });
      };
      form?.addEventListener("reset", reset);
      return () => form?.removeEventListener("reset", reset);
    }, [value, defaultValue]);
    const change = (next: string[]) => {
      if (disabled) return;
      if (value === undefined) setInternal(next);
      onValueChange?.(next);
    };
    const remove = (item: string) => {
      if (items.find((option) => option.value === item)?.disabled) return;
      change(selected.filter((value) => value !== item));
    };
    const focusable = () =>
      Array.from(
        panel.current?.querySelectorAll<HTMLElement>(
          '[role="option"]:not([aria-disabled="true"])'
        ) ?? []
      );
    // The field opens the popover without the SDK's trigger, so move focus
    // into the list ourselves once the panel has mounted.
    useEffect(() => {
      if (!open || disabled) return;
      search.current = { text: "", time: 0 };
      const focusInitial = () => {
        const rows = Array.from(
          panel.current?.querySelectorAll<HTMLElement>(
            '[role="option"]:not([aria-disabled="true"])'
          ) ?? []
        );
        const target =
          rows.find((row) => row.getAttribute("aria-selected") === "true") ??
          rows[resolveRovingIndex(-1, rows.length, entryEdge.current)] ??
          panel.current;
        target?.focus();
        entryEdge.current = "first";
      };
      focusInitial();
      // The SDK may mount its popup a frame after the controlled open change.
      if (typeof requestAnimationFrame === "undefined") return;
      const frame = requestAnimationFrame(focusInitial);
      return () => cancelAnimationFrame(frame);
    }, [disabled, open]);
    return (
      <Popover open={open && !disabled} onOpenChange={handleOpenChange}>
        <PopoverAnchor asChild>
          <div
            {...props}
            ref={setAnchorRef}
            role="group"
            aria-disabled={disabled || undefined}
            className={cn(
              "aviala-select-trigger aviala-multi-select",
              className
            )}
            data-size={size}
            data-all-round={allRound}
            data-error={resolvedError || undefined}
            data-disabled={disabled || undefined}
            data-state={open && !disabled ? "open" : "closed"}
            onClick={(event) => {
              onClick?.(event);
              if (
                !disabled &&
                !event.defaultPrevented &&
                !(event.target as HTMLElement).closest("button")
              ) {
                trigger.current?.focus();
                handleOpenChange(true);
              }
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (
                disabled ||
                event.defaultPrevented ||
                event.target !== trigger.current
              )
                return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                entryEdge.current = event.key === "ArrowUp" ? "last" : "first";
                handleOpenChange(true);
              }
              if (event.key === "Backspace" && !open) {
                const last = selected
                  .filter(
                    (value) =>
                      !items.find((option) => option.value === value)?.disabled
                  )
                  .at(-1);
                if (last !== undefined) {
                  event.preventDefault();
                  remove(last);
                }
              }
            }}
          >
            <span className="aviala-select-trigger__field aviala-multi-select__tags">
              {selected.length ? (
                selected.map((item) => {
                  const option = items.find((option) => option.value === item);
                  const removable = !disabled && !option?.disabled;
                  return (
                    <Tag
                      key={item}
                      level="text"
                      lineHeightFix="off"
                      closable
                      disabled={!removable}
                      closeLabel={`${tagLocale.remove} ${option?.label ?? item}`}
                      onClose={(event) => {
                        event.stopPropagation();
                        remove(item);
                        trigger.current?.focus();
                      }}
                    >
                      {option?.label ?? item}
                    </Tag>
                  );
                })
              ) : (
                <Typography
                  level="text"
                  className="aviala-multi-select__placeholder"
                >
                  {placeholder}
                </Typography>
              )}
            </span>
            <PopoverTrigger asChild>
              <button
                ref={trigger}
                type="button"
                disabled={disabled}
                className="aviala-select-trigger__expand aviala-focus-ring"
                aria-label={props["aria-label"] ?? placeholder}
                aria-labelledby={props["aria-labelledby"]}
                aria-describedby={props["aria-describedby"]}
                aria-invalid={resolvedError || undefined}
                aria-haspopup="listbox"
                aria-controls={id}
              >
                <DirectionArrowDownLight
                  aria-hidden
                  className="aviala-select-trigger__expand-icon"
                />
              </button>
            </PopoverTrigger>
            {name &&
              selected.map((item) => (
                <input
                  key={item}
                  type="hidden"
                  name={name}
                  value={item}
                  disabled={disabled}
                />
              ))}
          </div>
        </PopoverAnchor>
        <UiPopoverContent
          ref={setContentRef}
          className="aviala-select-content aviala-multi-select__content"
          align="start"
          sideOffset={4}
          anchor={anchor}
          container={container}
          style={contentStyle}
          initialFocus="none"
          finalFocus="none"
          render={(
            elementProps: Record<string, any>,
            state: PopoverContentState
          ) => (
            <div
              {...elementProps}
              data-state={state.open ? "open" : "closed"}
            />
          )}
        >
            <div
              ref={panel}
              id={id}
              role="listbox"
              aria-multiselectable="true"
              tabIndex={-1}
              aria-label={props["aria-label"] ?? placeholder}
              className="aviala-select-group aviala-multi-select__options"
              onKeyDown={(event) => {
                const rows = focusable();
                const index = rows.indexOf(event.target as HTMLElement);
                const move = resolveRovingMove(event.key, "vertical");
                if (move && !event.altKey && !event.ctrlKey && !event.metaKey) {
                  event.preventDefault();
                  rows[resolveRovingIndex(index, rows.length, move)]?.focus();
                }
                if (
                  event.key.length === 1 &&
                  event.key !== " " &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.altKey
                ) {
                  const now = Date.now();
                  const text =
                    (now - search.current.time < 700
                      ? search.current.text
                      : "") + event.key.toLocaleLowerCase();
                  search.current = { text, time: now };
                  const query = [...text].every(
                    (character) => character === text[0]
                  )
                    ? text[0]
                    : text;
                  const ordered = [
                    ...rows.slice(index + 1),
                    ...rows.slice(0, index + 1),
                  ];
                  const match = ordered.find((row) =>
                    row.textContent
                      ?.trim()
                      .toLocaleLowerCase()
                      .startsWith(query)
                  );
                  if (match) {
                    event.preventDefault();
                    match.focus();
                  }
                }
              }}
            >
              {items.map((option) => {
                const checked = selected.includes(option.value);
                const toggle = () => {
                  if (!option.disabled)
                    change(
                      checked
                        ? selected.filter((item) => item !== option.value)
                        : [...selected, option.value]
                    );
                };
                return (
                  <div
                    key={option.value}
                    role="option"
                    tabIndex={-1}
                    aria-selected={checked}
                    aria-disabled={option.disabled || undefined}
                    data-disabled={option.disabled ? "" : undefined}
                    data-state={checked ? "checked" : "unchecked"}
                    className="aviala-select-item aviala-multi-select__option"
                    onClick={(event) => {
                      if (!option.disabled) {
                        event.currentTarget.focus();
                        toggle();
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === " " || event.key === "Enter") {
                        event.preventDefault();
                        toggle();
                      }
                    }}
                  >
                    <Typography
                      level="text"
                      className="aviala-select-item__text"
                    >
                      {option.label}
                    </Typography>
                    {checked && (
                      <span className="aviala-select-item__indicator">
                        <SymbolRightCircle thickness="Medium" aria-hidden />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
        </UiPopoverContent>
      </Popover>
    );
  }
);
