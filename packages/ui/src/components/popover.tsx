import {
  Popover as UiPopover,
  PopoverArrow as UiPopoverArrow,
  PopoverContent as UiPopoverContent,
  PopoverTrigger as UiPopoverTrigger,
  type PopoverContentState,
  type PopoverController,
  type PopoverOptions,
} from "@ui-sdk/react/popover";
import {
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { Slot } from "../lib/slot";
import { typographyVariants } from "./typography";
import { cn } from "../lib/utils";
import { useOverlayPortalContainer } from "../overlay/overlay-container";
import { OverlayArrowHost } from "./overlay-arrow";
import { POPOVER_POINTER, TOOLTIP_POINTER } from "./overlay-pointer";
import {
  closeOverlaySynchronously,
  openOverlaySynchronously,
  OverlayStateContext,
  type OverlayStateHandle,
} from "./overlay-state";

/**
 * `@ui-sdk/react` has no Anchor part, so `PopoverAnchor` registers its element
 * here and `PopoverContent` positions against it.
 */
type PopoverAnchorContextValue = {
  anchor: { getBoundingClientRect: () => DOMRect } | null;
  setAnchor: (element: HTMLElement | null) => void;
};

const PopoverAnchorContext = createContext<PopoverAnchorContextValue | null>(
  null
);

/**
 * The anchor registered by `PopoverAnchor` inside the nearest Spiral Popover.
 * Internal content components use it so they keep positioning against the
 * composed anchor instead of the SDK's own trigger.
 */
export function usePopoverAnchor() {
  return useContext(PopoverAnchorContext)?.anchor ?? null;
}

export type PopoverChangeDetails = Parameters<
  NonNullable<PopoverOptions["onOpenChange"]>
>[1];

export type PopoverProps = Omit<PopoverOptions, "onOpenChange"> & {
  children?: ReactNode;
  /**
   * Radix-compatible callback. `@ui-sdk/react` also passes change details;
   * call `details.cancel()` to refuse the change (for example a suppressed
   * blur-initiated close).
   */
  onOpenChange?: (open: boolean, details: PopoverChangeDetails) => void;
};

/**
 * Controlled/uncontrolled wrapper around `@ui-sdk/react` Popover, plus the
 * Spiral `PopoverAnchor` registration that the SDK expresses as `anchor`.
 */
export function Popover({
  modal = false,
  open,
  onOpenChange,
  children,
  ...props
}: PopoverProps) {
  const isControlled = open !== undefined;
  const anchorElement = useRef<HTMLElement | null>(null);
  const [hasAnchor, setHasAnchor] = useState(false);
  const overlayState = useRef<OverlayStateHandle>({
    content: null,
    backdrop: null,
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean, details: PopoverChangeDetails) => {
      // Radix's non-modal Popover kept itself open when focus left; Spiral
      // consumers relied on that. The SDK closes on focus-out by default.
      if (!nextOpen && modal === false && details.reason === "focus-out") {
        details.cancel();
        return;
      }
      onOpenChange?.(nextOpen, details);
      // A handler that refused the change (a suppressed blur close) leaves
      // the popup open, so the state must not be flipped.
      if (details.canceled) return;
      // Mirror the new state onto the content before @ui-sdk/core measures the
      // exit animation or reveals kept-mounted content. Controlled changes are
      // committed by React first.
      if (!isControlled) {
        if (nextOpen) {
          openOverlaySynchronously(overlayState, "open");
        } else {
          closeOverlaySynchronously(overlayState);
        }
      }
    },
    [isControlled, modal, onOpenChange]
  );

  const setAnchor = useCallback((element: HTMLElement | null) => {
    anchorElement.current = element;
    setHasAnchor((previous) => {
      const next = element !== null;
      return previous === next ? previous : next;
    });
  }, []);

  const anchor = useMemo(
    () => ({
      getBoundingClientRect: () =>
        anchorElement.current?.getBoundingClientRect() ??
        ({ x: 0, y: 0, width: 0, height: 0 } as DOMRect),
    }),
    []
  );

  const anchorContext = useMemo<PopoverAnchorContextValue>(
    () => ({ anchor: hasAnchor ? anchor : null, setAnchor }),
    [anchor, hasAnchor, setAnchor]
  );

  return (
    <PopoverAnchorContext.Provider value={anchorContext}>
      <OverlayStateContext.Provider value={overlayState}>
        <UiPopover
          open={open}
          modal={modal}
          onOpenChange={handleOpenChange}
          {...props}
        >
          {children}
        </UiPopover>
      </OverlayStateContext.Provider>
    </PopoverAnchorContext.Provider>
  );
}

export type PopoverTriggerProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value"
> & {
  asChild?: boolean;
  controller?: PopoverController<any>;
  disabled?: boolean;
  focusableWhenDisabled?: boolean;
  payload?: unknown;
  shortcut?: string;
};

export const PopoverTrigger = forwardRef<
  HTMLButtonElement,
  PopoverTriggerProps
>(({ asChild = false, children, ...props }, ref) => {
  const renderedChild =
    asChild && isValidElement(children)
      ? (children as ReactElement<Record<string, unknown>>)
      : undefined;

  return (
    <UiPopoverTrigger
      ref={ref}
      {...props}
      {...(renderedChild ? { render: renderedChild } : undefined)}
    >
      {renderedChild ? undefined : children}
    </UiPopoverTrigger>
  );
});
PopoverTrigger.displayName = "PopoverTrigger";

export type PopoverAnchorProps = ComponentPropsWithoutRef<"div"> & {
  asChild?: boolean;
  children?: ReactNode;
};

export const PopoverAnchor = forwardRef<HTMLElement, PopoverAnchorProps>(
  ({ asChild = false, children, ...props }, ref) => {
    const context = useContext(PopoverAnchorContext);
    const setAnchor = context?.setAnchor;

    const setRef = useCallback(
      (node: HTMLElement | null) => {
        setAnchor?.(node);
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as { current: HTMLElement | null }).current = node;
        }
      },
      [ref, setAnchor]
    );

    if (asChild) {
      return (
        <Slot ref={setRef} {...(props as Record<string, any>)}>
          {children}
        </Slot>
      );
    }

    return (
      <div ref={setRef} {...props}>
        {children}
      </div>
    );
  }
);
PopoverAnchor.displayName = "PopoverAnchor";

export type PopoverAppearance = "default" | "tooltip" | "primary";
export type PopoverContentLevel = "caption" | "text";
export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";

export type PopoverIconProps = ComponentPropsWithoutRef<"span">;

/** Decorative icon placed in the Popover content slot. */
export const PopoverIcon = forwardRef<HTMLSpanElement, PopoverIconProps>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      aria-hidden="true"
      {...props}
      className={cn("aviala-popover-content__icon", className)}
    />
  )
);
PopoverIcon.displayName = "PopoverIcon";

export type PopoverContentProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> & {
  /** Render without Portal — use inside nested overlays. */
  portalled?: boolean;
  /** Show a caret arrow pointing at the trigger (Figma with-arrow variant). */
  showArrow?: boolean;
  /** Strip surface and slot padding — consumer controls inner spacing. */
  flush?: boolean;
  /**
   * Visual skin of the surface:
   * - `default` — neutral panel and caret using Popover component tokens.
   * - `tooltip` — shared inverted tooltip skin (Text typography, borderless, solid caret).
   * - `primary` — theme surface and foreground using Popover component tokens.
   */
  appearance?: PopoverAppearance;
  /**
   * Typography level for the surface copy.
   * Defaults to `text`, matching the shared Tooltip surface.
   */
  level?: PopoverContentLevel;
  side?: PopoverSide;
  align?: PopoverAlign;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  arrowPadding?: number;
  anchor?: HTMLElement | string | null;
  container?: Element | DocumentFragment | null;
  initialFocus?:
    | "auto"
    | "content"
    | "none"
    | (string & {})
    | HTMLElement
    | (() => HTMLElement | null | undefined);
  finalFocus?:
    | "trigger"
    | "none"
    | (string & {})
    | HTMLElement
    | (() => HTMLElement | null | undefined);
  keepMounted?: boolean;
  inline?: boolean;
  children?: ReactNode;

  /* Radix Popover.Content compatibility surface. */
  asChild?: boolean;
  forceMount?: boolean;
  avoidCollisions?: boolean;
  collisionBoundary?: Element | null | Array<Element | null>;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  updatePositionStrategy?: "optimized" | "always";
  onPlaced?: (element: HTMLElement) => void;
  prioritizePosition?: boolean;
  reference?: unknown;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: Event) => void;
  onFocusOutside?: (event: Event) => void;
  onInteractOutside?: (event: Event) => void;
};

const popoverContentState = (state: PopoverContentState) =>
  state.open ? "open" : "closed";

export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(
  (
    {
      className,
      children,
      side,
      align = "center",
      sideOffset = 8,
      alignOffset,
      collisionPadding = 8,
      arrowPadding,
      anchor,
      container,
      portalled = true,
      showArrow = false,
      flush = false,
      appearance = "default",
      level,
      initialFocus,
      finalFocus,
      keepMounted,
      inline,
      asChild: _asChild,
      forceMount,
      avoidCollisions: _avoidCollisions,
      collisionBoundary: _collisionBoundary,
      sticky: _sticky,
      hideWhenDetached: _hideWhenDetached,
      updatePositionStrategy: _updatePositionStrategy,
      onPlaced: _onPlaced,
      prioritizePosition: _prioritizePosition,
      reference: _reference,
      onOpenAutoFocus,
      onCloseAutoFocus: _onCloseAutoFocus,
      onEscapeKeyDown: _onEscapeKeyDown,
      onPointerDownOutside: _onPointerDownOutside,
      onFocusOutside: _onFocusOutside,
      onInteractOutside: _onInteractOutside,
      style,
      ...props
    },
    ref
  ) => {
    const overlayContainer = useOverlayPortalContainer();
    const overlayState = useContext(OverlayStateContext);
    const anchorContext = useContext(PopoverAnchorContext);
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
    const isDefaultAppearance = appearance === "default";
    const surfaceLevel = level ?? "text";
    const pointer =
      appearance === "tooltip" ? TOOLTIP_POINTER : POPOVER_POINTER;
    // Radix consumers used `onOpenAutoFocus` to cancel the focus move.
    const resolvedInitialFocus =
      initialFocus ?? (onOpenAutoFocus ? "none" : undefined);
    const contentStyle = {
      // Bridge Radix Popper's custom properties to the ones @ui-sdk/core sets.
      "--radix-popover-content-transform-origin": "var(--transform-origin)",
      "--radix-popover-content-available-width": "var(--available-width)",
      "--radix-popover-content-available-height": "var(--available-height)",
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
        anchor={anchor ?? anchorContext?.anchor ?? undefined}
        initialFocus={resolvedInitialFocus}
        finalFocus={finalFocus}
        keepMounted={keepMounted ?? forceMount}
        inline={inline}
        container={portalled ? (container ?? overlayContainer) : undefined}
        className={cn("aviala-popover-content", className)}
        style={contentStyle}
        render={(
          elementProps: Record<string, any>,
          state: PopoverContentState
        ) => (
          <div
            {...elementProps}
            data-appearance={appearance}
            data-state={popoverContentState(state)}
          />
        )}
        {...props}
      >
        <div
          className={cn(
            "aviala-popover-content__surface",
            typographyVariants({ level: surfaceLevel })
          )}
          data-flush={flush ? "true" : undefined}
        >
          {appearance === "tooltip" ? (
            children
          ) : (
            <div className="aviala-popover-content__slot">{children}</div>
          )}
        </div>
        {showArrow ? (
          <UiPopoverArrow
            render={(arrowProps: Record<string, any>) => (
              <OverlayArrowHost
                {...arrowProps}
                pointer={pointer}
                svgVariant={isDefaultAppearance ? "popover" : "default"}
                svgClassName="aviala-popover-content__arrow"
                svgStyle={
                  appearance === "tooltip"
                    ? {
                        width: "var(--tooltip-size-pointer-width)",
                        height: "var(--tooltip-size-pointer-height)",
                      }
                    : {
                        width: "var(--popover-size-pointer-width)",
                        height: "var(--popover-size-pointer-height)",
                      }
                }
              />
            )}
          />
        ) : null}
      </UiPopoverContent>
    );
  }
);
PopoverContent.displayName = "PopoverContent";
