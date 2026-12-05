import {
  Popover as UiPopover,
  PopoverContent as UiPopoverContent,
  type PopoverContentState,
} from "@ui-sdk/react/popover";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { spiralDebugId } from "../../lib/spiral-debug";
import { usePopupFocusReturn } from "../../lib/use-popup-focus-return";
import { cn } from "../../lib/utils";
import {
  ThemeOverlayContainerProvider,
  useOverlayPortalContainer,
} from "../../overlay/overlay-container";
import { useLocaleMessages } from "../../locale";
import { PopoverTrigger } from "../popover";
import {
  closeOverlaySynchronously,
  OverlayStateContext,
  type OverlayStateHandle,
} from "../overlay-state";
import { ColorPickerArea } from "./color-picker-area";
import {
  ColorPickerContext,
  useColorPickerContext,
} from "./color-picker-context";
import { ColorPickerInputs } from "./color-picker-inputs";
import { ColorPickerPresets } from "./color-picker-presets";
import { ColorPickerSlider } from "./color-picker-slider";
import {
  useColorPickerState,
  type UseColorPickerStateOptions,
} from "./use-color-picker-state";
import type { ColorFormat } from "./color-utils";

type ColorPickerDismissHandlers = {
  onPointerDownOutside?: (event: Event) => void;
  onInteractOutside?: (event: Event) => void;
};

const ColorPickerDismissContext =
  createContext<MutableRefObject<ColorPickerDismissHandlers> | null>(null);

type ColorPickerChangeDetails = {
  reason: string;
  event?: Event;
  cancel: () => void;
};

export type ColorPickerProps = UseColorPickerStateOptions & {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  presets?: string[];
  onPresetsChange?: (presets: string[]) => void;
  maxPresets?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function ColorPicker({
  children,
  className,
  disabled,
  presets,
  onPresetsChange,
  maxPresets = 8,
  value,
  defaultValue,
  onChange,
  format,
  defaultFormat,
  onFormatChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
}: ColorPickerProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [overlayScope, setOverlayScope] = useState<HTMLDivElement | null>(null);
  const open = controlledOpen ?? uncontrolledOpen;
  const overlayState = useRef<OverlayStateHandle>({
    content: null,
    backdrop: null,
  });
  const dismissHandlers = useRef<ColorPickerDismissHandlers>({});
  const triggerRef = useRef<HTMLElement | null>(null);
  const getTrigger = useCallback(() => triggerRef.current, []);
  const { handleOpenChange: handlePopupFocusReturn } = usePopupFocusReturn({
    getTrigger,
  });

  const handleOpenChange = (
    next: boolean,
    details: ColorPickerChangeDetails
  ) => {
    if (disabled && next) {
      details.cancel();
      return;
    }
    if (!next) {
      // Spiral's ColorPicker content kept itself open when focus left it, and
      // ignored outside presses inside a nested Select layer.
      if (details.reason === "focus-out") {
        details.cancel();
        return;
      }
      if (details.reason === "outside-press") {
        const event = details.event;
        if (event) {
          dismissHandlers.current.onPointerDownOutside?.(event);
          dismissHandlers.current.onInteractOutside?.(event);
          if (
            event.defaultPrevented ||
            isWithinSelectLayer(event.target)
          ) {
            details.cancel();
            return;
          }
        }
      }
    }
    if (controlledOpen === undefined) {
      setUncontrolledOpen(next);
    }
    handlePopupFocusReturn(next, details);
    onOpenChange?.(next);
    // Flip the imperative exit state before @ui-sdk/core measures the
    // animation. Controlled exits are committed by React first.
    if (!next && controlledOpen === undefined)
      closeOverlaySynchronously(overlayState);
  };

  const state = useColorPickerState({
    value,
    defaultValue,
    onChange,
    format,
    defaultFormat,
    onFormatChange,
  });

  const contextValue = {
    ...state,
    open,
    disabled,
    presets,
    onPresetsChange,
    maxPresets,
    triggerRef,
  };

  return (
    <ThemeOverlayContainerProvider value={overlayScope}>
      <ColorPickerContextProvider value={contextValue}>
        <ColorPickerDismissContext.Provider value={dismissHandlers}>
          <OverlayStateContext.Provider value={overlayState}>
            <UiPopover
              open={open}
              onOpenChange={handleOpenChange}
              modal={false}
            >
              <div
                ref={setOverlayScope}
                className={cn("inline-flex", className)}
                {...spiralDebugId("color-picker")}
              >
                {children}
              </div>
            </UiPopover>
          </OverlayStateContext.Provider>
        </ColorPickerDismissContext.Provider>
      </ColorPickerContextProvider>
    </ThemeOverlayContainerProvider>
  );
}

function ColorPickerContextProvider({
  value,
  children,
}: {
  value: NonNullable<
    React.ComponentProps<typeof ColorPickerContext.Provider>["value"]
  >;
  children: ReactNode;
}) {
  return (
    <ColorPickerContext.Provider value={value}>
      {children}
    </ColorPickerContext.Provider>
  );
}

export type ColorPickerTriggerProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value"
> & {
  size?: "regular" | "big";
  allRound?: boolean;
  placeholder?: string;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  className?: string;
};

export const ColorPickerTrigger = forwardRef<
  HTMLButtonElement,
  ColorPickerTriggerProps
>(
  (
    {
      className,
      size = "regular",
      allRound = false,
      placeholder,
      leadingIcon,
      trailingIcon,
      ...props
    },
    ref
  ) => {
    const locale = useLocaleMessages("ColorPicker");
    const resolvedPlaceholder = placeholder ?? locale.placeholder;
    const { value, open, disabled, triggerRef } = useColorPickerContext();
    const setRefs = useCallback(
      (node: HTMLButtonElement | null) => {
        if (triggerRef) triggerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref, triggerRef]
    );

    return (
      <PopoverTrigger asChild>
        <button
          ref={setRefs}
          type="button"
          className={cn(
            "aviala-color-picker-trigger aviala-focus-ring",
            className
          )}
          {...spiralDebugId("color-picker.trigger")}
          data-size={size}
          data-all-round={allRound ? "true" : "false"}
          data-open={open ? "true" : "false"}
          data-disabled={disabled ? "true" : undefined}
          disabled={disabled}
          {...props}
        >
          {leadingIcon != null && (
            <span className="aviala-color-picker-trigger__icon" aria-hidden>
              {leadingIcon}
            </span>
          )}
          <span
            className="aviala-color-picker-trigger__swatch"
            {...spiralDebugId("color-picker.trigger.swatch")}
          >
            <span
              className="aviala-color-picker-trigger__swatch-inner"
              style={{ backgroundColor: value }}
              aria-hidden
            />
          </span>
          <span
            className="aviala-color-picker-trigger__value"
            {...spiralDebugId("color-picker.trigger.value")}
          >
            <span className="aviala-color-picker-trigger__text">
              {value ? (
                value.replace(/^#/, "").slice(0, 6).toUpperCase()
              ) : (
                <span className="aviala-color-picker-trigger__placeholder">
                  {resolvedPlaceholder}
                </span>
              )}
            </span>
          </span>
          {trailingIcon != null && (
            <span className="aviala-color-picker-trigger__icon" aria-hidden>
              {trailingIcon}
            </span>
          )}
        </button>
      </PopoverTrigger>
    );
  }
);
ColorPickerTrigger.displayName = "ColorPickerTrigger";

function isWithinSelectLayer(target: EventTarget | null) {
  return (
    target instanceof Element &&
    (target.closest(".aviala-select-content") !== null ||
      target.closest("[data-radix-select-viewport]") !== null)
  );
}

export type ColorPickerContentProps = ComponentPropsWithoutRef<"div"> & {
  showEyedropper?: boolean;
  showPresets?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  arrowPadding?: number;
  onPointerDownOutside?: (event: Event) => void;
  onInteractOutside?: (event: Event) => void;
  /** Kept for API compatibility; focus-out closes are already suppressed. */
  onFocusOutside?: (event: Event) => void;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  forceMount?: boolean;
  asChild?: boolean;
  avoidCollisions?: boolean;
  collisionBoundary?: Element | null | Array<Element | null>;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  updatePositionStrategy?: "optimized" | "always";
  onPlaced?: (element: HTMLElement) => void;
  prioritizePosition?: boolean;
};

export const ColorPickerContent = forwardRef<
  HTMLDivElement,
  ColorPickerContentProps
>(
  (
    {
      className,
      side,
      align = "start",
      sideOffset = 8,
      alignOffset,
      collisionPadding,
      arrowPadding,
      style,
      showEyedropper = true,
      showPresets = true,
      onPointerDownOutside,
      onInteractOutside,
      onFocusOutside: _onFocusOutside,
      onOpenAutoFocus: _onOpenAutoFocus,
      onCloseAutoFocus: _onCloseAutoFocus,
      onEscapeKeyDown: _onEscapeKeyDown,
      forceMount: _forceMount,
      asChild: _asChild,
      avoidCollisions: _avoidCollisions,
      collisionBoundary: _collisionBoundary,
      sticky: _sticky,
      hideWhenDetached: _hideWhenDetached,
      updatePositionStrategy: _updatePositionStrategy,
      onPlaced: _onPlaced,
      prioritizePosition: _prioritizePosition,
      ...props
    },
    ref
  ) => {
    const overlayContainer = useOverlayPortalContainer();
    const overlayState = useContext(OverlayStateContext);
    const dismissContext = useContext(ColorPickerDismissContext);
    const { presets, onPresetsChange, maxPresets, disabled } =
      useColorPickerContext();
    useEffect(() => {
      if (!dismissContext) return;
      dismissContext.current = { onPointerDownOutside, onInteractOutside };
      return () => {
        dismissContext.current = {};
      };
    }, [dismissContext, onInteractOutside, onPointerDownOutside]);
    const setContentRef = useCallback(
      (node: HTMLDivElement | null) => {
        if (overlayState) overlayState.current.content = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [overlayState, ref]
    );
    const contentStyle = {
      // Bridge Radix Popper's custom properties to the ones @ui-sdk/core sets.
      "--radix-popover-content-transform-origin": "var(--transform-origin)",
      "--radix-popover-content-available-width": "var(--available-width)",
      "--radix-popover-content-available-height": "var(--available-height)",
      "--radix-popover-trigger-width": "var(--anchor-width)",
      ...style,
    } as CSSProperties;

    return (
      <UiPopoverContent
        ref={setContentRef}
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        arrowPadding={arrowPadding}
        container={overlayContainer}
        className={cn("aviala-color-picker-content", className)}
        finalFocus="none"
        style={contentStyle}
        render={(
          elementProps: Record<string, any>,
          state: PopoverContentState
        ) => (
          <div
            {...elementProps}
            data-state={state.open ? "open" : "closed"}
            {...spiralDebugId("color-picker.content")}
          />
        )}
        {...props}
      >
        <div className="aviala-color-picker-panel">
          <ColorPickerArea disabled={disabled} />
          <ColorPickerSlider kind="hue" disabled={disabled} />
          <ColorPickerSlider kind="alpha" disabled={disabled} />
          <ColorPickerInputs
            disabled={disabled}
            showEyedropper={showEyedropper}
          />
          {showPresets ? (
            <ColorPickerPresets
              disabled={disabled}
              presets={presets}
              onPresetsChange={onPresetsChange}
              maxPresets={maxPresets}
            />
          ) : null}
        </div>
      </UiPopoverContent>
    );
  }
);
ColorPickerContent.displayName = "ColorPickerContent";

export type { ColorFormat };
