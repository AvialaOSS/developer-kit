import {
  Tooltip as UiTooltip,
  TooltipArrow,
  TooltipContent as UiTooltipContent,
  TooltipTrigger as UiTooltipTrigger,
  type TooltipContentState,
  type TooltipController,
  type TooltipOptions,
} from "@ui-sdk/react/tooltip";
import {
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { typographyVariants } from "./typography";
import { cn } from "../lib/utils";
import { useOverlayPortalContainer } from "../overlay/overlay-container";
import { OverlayArrowHost } from "./overlay-arrow";
import { TOOLTIP_POINTER } from "./overlay-pointer";
import {
  closeOverlaySynchronously,
  openOverlaySynchronously,
  OverlayStateContext,
  type OverlayStateHandle,
} from "./overlay-state";

/** Default show delay — 300ms per ALD / Radix convention. */
export const TOOLTIP_DELAY_DURATION = 300;

/**
 * Shared hover delay for nested Tooltips. `@ui-sdk/react` groups tooltips
 * without a provider, so this only carries `delayDuration` down to `Tooltip`.
 */
const TooltipDelayContext = createContext<number | undefined>(undefined);

export interface TooltipProviderProps {
  children: ReactNode;
  /**
   * Delay before the tooltip opens on hover, in ms.
   * Defaults to `TOOLTIP_DELAY_DURATION` (300). Pass `0` for instant open on hover.
   */
  delayDuration?: number;
  /**
   * Kept for API compatibility. `@ui-sdk/react` skips the delay when moving
   * between tooltips without a provider.
   */
  skipDelayDuration?: number;
  /**
   * Kept for API compatibility. `@ui-sdk/react` tooltip content is always
   * hoverable.
   */
  disableHoverableContent?: boolean;
}

/**
 * Provides a shared hover delay for nested Tooltips.
 * Pass `delayDuration={0}` for instant open on hover.
 */
export function TooltipProvider({
  children,
  delayDuration = TOOLTIP_DELAY_DURATION,
}: TooltipProviderProps) {
  return (
    <TooltipDelayContext.Provider value={delayDuration}>
      {children}
    </TooltipDelayContext.Provider>
  );
}

type AnchorRect = { x: number; y: number; width: number; height: number };

export type TooltipSide = "top" | "right" | "bottom" | "left";
export type TooltipAlign = "start" | "center" | "end";

export type TooltipProps = Omit<TooltipOptions, "delay"> & {
  children?: ReactNode;
  /** Radix-compatible open delay, mapped to `@ui-sdk/react` `delay`. */
  delayDuration?: number;
  /** Kept for API compatibility. */
  skipDelayDuration?: number;
  /** Kept for API compatibility. */
  disableHoverableContent?: boolean;
  /** Open delay in ms (`@ui-sdk/react` name). */
  delay?: number;
};

type TooltipChangeDetails = Parameters<
  NonNullable<TooltipOptions["onOpenChange"]>
>[1];

export function Tooltip({
  delayDuration,
  skipDelayDuration: _skipDelayDuration,
  disableHoverableContent: _disableHoverableContent,
  delay,
  open,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: TooltipProps) {
  const contextDelay = useContext(TooltipDelayContext);
  const isControlled = open !== undefined;
  const overlayState = useRef<OverlayStateHandle>({
    content: null,
    backdrop: null,
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean, details: TooltipChangeDetails) => {
      onOpenChange?.(nextOpen, details);
      // A handler that refused the change leaves the popup as it is.
      if (details.canceled) return;
      // Mirror the new state onto the content before @ui-sdk/core measures the
      // exit animation or reveals the kept-mounted content. Controlled changes
      // are committed by React first.
      if (!isControlled) {
        if (nextOpen) {
          // Any open state keys the same enter animation; React refines it to
          // `instant-open` for warm re-opens.
          openOverlaySynchronously(overlayState, "delayed-open");
        } else {
          closeOverlaySynchronously(overlayState);
        }
      }
    },
    [isControlled, onOpenChange]
  );

  return (
    <OverlayStateContext.Provider value={overlayState}>
      <UiTooltip
        open={open}
        defaultOpen={defaultOpen}
        delay={delay ?? delayDuration ?? contextDelay ?? TOOLTIP_DELAY_DURATION}
        onOpenChange={handleOpenChange}
        {...props}
      >
        {children}
      </UiTooltip>
    </OverlayStateContext.Provider>
  );
}

export type TooltipTriggerProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value"
> & {
  asChild?: boolean;
  controller?: TooltipController<any>;
  payload?: unknown;
};

export const TooltipTrigger = forwardRef<
  HTMLButtonElement,
  TooltipTriggerProps
>(({ asChild = false, children, ...props }, ref) => {
  const renderedChild =
    asChild && isValidElement(children)
      ? (children as ReactElement<Record<string, unknown>>)
      : undefined;

  return (
    <UiTooltipTrigger
      ref={ref}
      {...props}
      {...(renderedChild ? { render: renderedChild } : undefined)}
    >
      {renderedChild ? undefined : children}
    </UiTooltipTrigger>
  );
});
TooltipTrigger.displayName = "TooltipTrigger";

export type TooltipContentLevel = "caption" | "text";

export type TooltipContentProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> & {
  side?: TooltipSide;
  align?: TooltipAlign;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  arrowPadding?: number;
  anchor?:
    | HTMLElement
    | { getBoundingClientRect: () => AnchorRect }
    | { x: number; y: number }
    | string
    | null;
  container?: Element | DocumentFragment | null;
  /** Kept for API compatibility. */
  asChild?: boolean;
  /** Kept for API compatibility. Tooltip content is always mounted. */
  forceMount?: boolean;

  /* Radix Tooltip.Content compatibility surface. */
  avoidCollisions?: boolean;
  collisionBoundary?: Element | null | Array<Element | null>;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  updatePositionStrategy?: "optimized" | "always";
  onPlaced?: (element: HTMLElement) => void;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: Event) => void;
  onFocusOutside?: (event: Event) => void;
  onInteractOutside?: (event: Event) => void;

  /** Show a caret arrow pointing at the trigger (default true). */
  showArrow?: boolean;
  /**
   * Typography level for the surface copy.
   * Defaults to `caption`; pass `text` for larger body-sized copy.
   */
  level?: TooltipContentLevel;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  children?: ReactNode;
};

const tooltipContentState = (state: TooltipContentState) =>
  state.open
    ? state.instant
      ? "instant-open"
      : "delayed-open"
    : "closed";

export const TooltipContent = forwardRef<
  HTMLDivElement,
  TooltipContentProps
>(
  (
    {
      className,
      children,
      side,
      align,
      sideOffset = 4,
      alignOffset,
      collisionPadding = 8,
      arrowPadding,
      anchor,
      container,
      asChild: _asChild,
      forceMount: _forceMount,
      avoidCollisions: _avoidCollisions,
      collisionBoundary: _collisionBoundary,
      sticky: _sticky,
      hideWhenDetached: _hideWhenDetached,
      updatePositionStrategy: _updatePositionStrategy,
      onPlaced: _onPlaced,
      onOpenAutoFocus: _onOpenAutoFocus,
      onCloseAutoFocus: _onCloseAutoFocus,
      onEscapeKeyDown: _onEscapeKeyDown,
      onPointerDownOutside: _onPointerDownOutside,
      onFocusOutside: _onFocusOutside,
      onInteractOutside: _onInteractOutside,
      showArrow = true,
      level = "caption",
      leadingIcon,
      trailingIcon,
      style,
      ...props
    },
    ref
  ) => {
    const overlayContainer = useOverlayPortalContainer();
    const overlayState = useContext(OverlayStateContext);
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
      "--radix-tooltip-content-transform-origin": "var(--transform-origin)",
      "--radix-tooltip-content-available-width": "var(--available-width)",
      ...style,
    } as CSSProperties;

    return (
      <UiTooltipContent
        ref={setContentRef}
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        arrowPadding={arrowPadding}
        anchor={anchor}
        container={container ?? overlayContainer}
        className={cn("aviala-tooltip-content", className)}
        style={contentStyle}
        render={(elementProps: Record<string, any>, state: TooltipContentState) => (
          <div {...elementProps} data-state={tooltipContentState(state)} />
        )}
        {...props}
      >
        <div
          className={cn(
            "aviala-tooltip-content__surface",
            typographyVariants({ level })
          )}
          style={{
            color:
              "var(--tooltip-content-fg, var(--tooltip-color-text-default))",
          }}
        >
          {leadingIcon != null && (
            <span className="aviala-tooltip-content__icon" aria-hidden>
              {leadingIcon}
            </span>
          )}
          <div className="aviala-tooltip-content__copy">{children}</div>
          {trailingIcon != null && (
            <span className="aviala-tooltip-content__icon" aria-hidden>
              {trailingIcon}
            </span>
          )}
        </div>
        {showArrow ? (
          <TooltipArrow
            render={(arrowProps: Record<string, any>) => (
              <OverlayArrowHost
                {...arrowProps}
                pointer={TOOLTIP_POINTER}
                svgClassName="aviala-tooltip-content__arrow"
                svgStyle={{
                  width: "var(--tooltip-size-pointer-width)",
                  height: "var(--tooltip-size-pointer-height)",
                }}
              />
            )}
          />
        ) : null}
      </UiTooltipContent>
    );
  }
);
TooltipContent.displayName = "TooltipContent";