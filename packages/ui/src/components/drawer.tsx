import {
  Dialog as UiDialog,
  DialogBackdrop,
  DialogClose as UiDialogClose,
  DialogContent as UiDialogContent,
  DialogDescription as UiDialogDescription,
  DialogTitle as UiDialogTitle,
  DialogTrigger as UiDialogTrigger,
  type DialogBackdropState,
  type DialogCloseProps,
  type DialogContentState,
  type DialogController,
  type DialogFinalFocus,
  type DialogInitialFocus,
  type DialogOptions,
} from "@ui-sdk/react/dialog";
import { SymbolWrong } from "@aviala-design/icons";
import { cva, type VariantProps } from "class-variance-authority";
import {
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "../lib/utils";
import { OverlayContainerProvider } from "../overlay/overlay-container";
import { useLocaleMessages } from "../locale";
import { Button } from "./button";
import { Typeface } from "./typeface";
import { Typography } from "./typography";
import {
  closeOverlaySynchronously,
  OverlayStateContext,
  type OverlayStateHandle,
} from "./overlay-state";

/** Figma Components → Drawer (2051:26823) */
export type DrawerPosition = "left" | "right" | "top" | "bottom";

const DRAWER_ICON_SIZE = 22;

const drawerContentVariants = cva("aviala-drawer-content", {
  variants: {
    position: {
      left: "aviala-drawer-content--position-left",
      right: "aviala-drawer-content--position-right",
      top: "aviala-drawer-content--position-top",
      bottom: "aviala-drawer-content--position-bottom",
    },
  },
  defaultVariants: {
    position: "right",
  },
});

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (!ref) return;
  if (typeof ref === "function") {
    ref(value);
    return;
  }
  (ref as { current: T | null }).current = value;
}

function renderDrawerIcon(node: ReactNode): ReactNode {
  if (!node) return null;
  const content =
    isValidElement(node) && typeof node.type !== "string"
      ? cloneElement(
          node as ReactElement<{
            width?: number;
            height?: number;
            className?: string;
          }>,
          {
            width: DRAWER_ICON_SIZE,
            height: DRAWER_ICON_SIZE,
            className: cn(
              (node as ReactElement<{ className?: string }>).props.className,
              "shrink-0"
            ),
          }
        )
      : node;

  return (
    <span className="aviala-drawer__icon" aria-hidden>
      {content}
    </span>
  );
}

export type DrawerProps = Omit<DialogOptions, "onOpenChange"> & {
  children?: ReactNode;
  /** Radix-compatible callback: `@ui-sdk/react` also passes change details. */
  onOpenChange?: (open: boolean) => void;
};

export function Drawer({
  open,
  onOpenChange,
  children,
  ...props
}: DrawerProps) {
  const isControlled = open !== undefined;
  const overlayState = useRef<OverlayStateHandle>({
    content: null,
    backdrop: null,
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      onOpenChange?.(nextOpen);
      // Flip the imperative exit state before @ui-sdk/core measures the
      // animation. Controlled exits are committed by React first.
      if (!nextOpen && !isControlled) closeOverlaySynchronously(overlayState);
    },
    [isControlled, onOpenChange]
  );

  return (
    <OverlayStateContext.Provider value={overlayState}>
      <UiDialog open={open} onOpenChange={handleOpenChange} {...props}>
        {children}
      </UiDialog>
    </OverlayStateContext.Provider>
  );
}

export type DrawerTriggerProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value"
> & {
  asChild?: boolean;
  controller?: DialogController<any, any>;
  disabled?: boolean;
  focusableWhenDisabled?: boolean;
  payload?: unknown;
  shortcut?: string;
};

export const DrawerTrigger = forwardRef<HTMLButtonElement, DrawerTriggerProps>(
  ({ asChild = false, children, ...props }, ref) => {
    const renderedChild =
      asChild && isValidElement(children)
        ? (children as ReactElement<Record<string, unknown>>)
        : undefined;

    return (
      <UiDialogTrigger
        ref={ref}
        {...props}
        {...(renderedChild ? { render: renderedChild } : undefined)}
      >
        {renderedChild ? undefined : children}
      </UiDialogTrigger>
    );
  }
);
DrawerTrigger.displayName = "DrawerTrigger";

export type DrawerPortalProps = {
  children?: ReactNode;
  container?: Element | DocumentFragment | null;
  forceMount?: boolean;
};

/**
 * Kept for API compatibility. `@ui-sdk/react` places dialog content in the top
 * layer itself, so a separate portal part is no longer needed.
 */
export function DrawerPortal({ children }: DrawerPortalProps) {
  return <>{children}</>;
}

export type DrawerCloseProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value" | "action"
> & {
  asChild?: boolean;
  value?: string;
  action?: DialogCloseProps["action"];
};

export const DrawerClose = forwardRef<HTMLButtonElement, DrawerCloseProps>(
  ({ asChild = false, children, ...props }, ref) => {
    const renderedChild =
      asChild && isValidElement(children)
        ? (children as ReactElement<Record<string, unknown>>)
        : undefined;

    return (
      <UiDialogClose
        ref={ref}
        {...props}
        {...(renderedChild ? { render: renderedChild } : undefined)}
      >
        {renderedChild ? undefined : children}
      </UiDialogClose>
    );
  }
);
DrawerClose.displayName = "DrawerClose";

export type DrawerOverlayProps = ComponentPropsWithoutRef<"div"> & {
  asChild?: boolean;
  forceMount?: boolean;
};

export const DrawerOverlay = forwardRef<HTMLDivElement, DrawerOverlayProps>(
  ({ className, asChild: _asChild, forceMount: _forceMount, ...props }, ref) => {
    const overlayState = useContext(OverlayStateContext);

    const setOverlayRef = useCallback(
      (node: HTMLDivElement | null) => {
        if (overlayState) overlayState.current.backdrop = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [overlayState, ref]
    );

    return (
      <DialogBackdrop
        ref={setOverlayRef}
        className={cn("aviala-drawer-overlay", className)}
        render={(
          elementProps: Record<string, any>,
          state: DialogBackdropState
        ) => (
          <div
            {...elementProps}
            data-state={state.open ? "open" : "closed"}
          />
        )}
        {...props}
      />
    );
  }
);
DrawerOverlay.displayName = "DrawerOverlay";

export type DrawerContentProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> &
  VariantProps<typeof drawerContentVariants> & {
    /** Render without Portal — use inside nested overlays. */
    portalled?: boolean;
    /** Show the default overlay scrim. */
    showOverlay?: boolean;
    /** Kept for API compatibility. */
    asChild?: boolean;
    /** Kept for API compatibility; maps to `keepMounted`. */
    forceMount?: boolean;
    initialFocus?: DialogInitialFocus;
    finalFocus?: DialogFinalFocus;
    keepMounted?: boolean;
    inline?: boolean;
    container?: Element | DocumentFragment | null;
    /** Radix-compatible focus hook. Providing it cancels the automatic focus. */
    onOpenAutoFocus?: (event: Event) => void;
    /* Radix Dialog.Content compatibility surface. */
    onCloseAutoFocus?: (event: Event) => void;
    onEscapeKeyDown?: (event: Event) => void;
    onPointerDownOutside?: (event: Event) => void;
    onFocusOutside?: (event: Event) => void;
    onInteractOutside?: (event: Event) => void;
    children?: ReactNode;
  };

export const DrawerContent = forwardRef<HTMLDivElement, DrawerContentProps>(
  (
    {
      className,
      children,
      position = "right",
      portalled = true,
      showOverlay = true,
      asChild: _asChild,
      forceMount,
      initialFocus,
      finalFocus,
      keepMounted,
      inline,
      container,
      onOpenAutoFocus,
      onCloseAutoFocus: _onCloseAutoFocus,
      onEscapeKeyDown: _onEscapeKeyDown,
      onPointerDownOutside: _onPointerDownOutside,
      onFocusOutside: _onFocusOutside,
      onInteractOutside: _onInteractOutside,
      ...props
    },
    ref
  ) => {
    const [overlayContainer, setOverlayContainer] =
      useState<HTMLElement | null>(null);
    const overlayState = useContext(OverlayStateContext);

    const setContentRef = useCallback(
      (node: HTMLDivElement | null) => {
        if (overlayState) overlayState.current.content = node;
        assignRef(ref, node);
        setOverlayContainer(node);
      },
      [overlayState, ref]
    );

    const panel = (
      <UiDialogContent
        ref={setContentRef}
        initialFocus={
          initialFocus ?? (onOpenAutoFocus ? "none" : undefined)
        }
        finalFocus={finalFocus}
        keepMounted={keepMounted ?? forceMount}
        inline={inline ?? !portalled}
        container={container}
        className={cn(drawerContentVariants({ position }), className)}
        render={(
          elementProps: Record<string, any>,
          state: DialogContentState
        ) => (
          <div
            {...elementProps}
            data-position={position ?? "right"}
            data-state={state.open ? "open" : "closed"}
          />
        )}
        {...props}
      >
        <OverlayContainerProvider container={overlayContainer}>
          <div className="aviala-drawer-content__surface">{children}</div>
        </OverlayContainerProvider>
      </UiDialogContent>
    );

    return (
      <>
        {showOverlay ? <DrawerOverlay /> : null}
        {panel}
      </>
    );
  }
);
DrawerContent.displayName = "DrawerContent";

export type DrawerHeaderProps = HTMLAttributes<HTMLDivElement> & {
  /** Optional leading status icon */
  icon?: ReactNode;
  /** Show the leading icon slot */
  showIcon?: boolean;
  /** Show the header close control */
  showClose?: boolean;
  closeLabel?: string;
};

export const DrawerHeader = forwardRef<HTMLDivElement, DrawerHeaderProps>(
  (
    {
      className,
      children,
      icon,
      showIcon = false,
      showClose = true,
      closeLabel,
      ...props
    },
    ref
  ) => {
    const locale = useLocaleMessages("Drawer");
    const resolvedCloseLabel = closeLabel ?? locale.close;

    return (
      <div
        ref={ref}
        className={cn("aviala-drawer__header", className)}
        {...props}
      >
        <div className="aviala-drawer__header-row">
          {showIcon ? renderDrawerIcon(icon) : null}
          <div className="aviala-drawer__header-content">
            <div className="aviala-drawer__header-main">{children}</div>
            {showClose ? (
              <div className="aviala-drawer__close-slot">
                <DrawerClose asChild>
                  <Button
                    type="button"
                    mode="noBackgroundCustom"
                    iconOnly
                    aria-label={resolvedCloseLabel}
                    className="aviala-drawer__close"
                    leftIcon={<SymbolWrong aria-hidden />}
                  />
                </DrawerClose>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
);
DrawerHeader.displayName = "DrawerHeader";

export type DrawerTitleProps = ComponentPropsWithoutRef<"h2"> & {
  asChild?: boolean;
};

export const DrawerTitle = forwardRef<HTMLHeadingElement, DrawerTitleProps>(
  ({ className, children, asChild = false, ...props }, ref) => {
    const renderedChild =
      asChild && isValidElement(children)
        ? (children as ReactElement<Record<string, unknown>>)
        : null;

    return (
      <UiDialogTitle
        ref={ref}
        className={cn("aviala-drawer__title", className)}
        {...props}
        render={
          renderedChild ?? (
            <Typography as="h2" level="text">
              {children}
            </Typography>
          )
        }
      />
    );
  }
);
DrawerTitle.displayName = "DrawerTitle";

export type DrawerDescriptionProps = ComponentPropsWithoutRef<"p"> & {
  asChild?: boolean;
};

export const DrawerDescription = forwardRef<
  HTMLParagraphElement,
  DrawerDescriptionProps
>(({ className, children, asChild = false, ...props }, ref) => {
  const renderedChild =
    asChild && isValidElement(children)
      ? (children as ReactElement<Record<string, unknown>>)
      : null;

  return (
    <UiDialogDescription
      ref={ref}
      className={cn("aviala-drawer__description", className)}
      {...props}
      render={
        renderedChild ?? (
          <Typography as="p" level="caption">
            {children}
          </Typography>
        )
      }
    />
  );
});
DrawerDescription.displayName = "DrawerDescription";

/** Convenience wrapper — Figma header Typeface (text + caption). */
export type DrawerHeaderTextProps = Omit<DrawerHeaderProps, "children"> & {
  title: ReactNode;
  description?: ReactNode;
};

export function DrawerHeaderText({
  title,
  description,
  ...props
}: DrawerHeaderTextProps) {
  return (
    <DrawerHeader {...props}>
      <div className="aviala-drawer__header-typeface">
        <DrawerTitle>{title}</DrawerTitle>
        {description ? (
          <DrawerDescription>{description}</DrawerDescription>
        ) : null}
      </div>
    </DrawerHeader>
  );
}

export type DrawerBodyProps = HTMLAttributes<HTMLDivElement> & {
  /** Figma `Content=Text` — title + body copy preset */
  layout?: "default" | "text";
  title?: ReactNode;
  description?: ReactNode;
};

export const DrawerBody = forwardRef<HTMLDivElement, DrawerBodyProps>(
  (
    { className, children, layout = "default", title, description, ...props },
    ref
  ) => (
    <div ref={ref} className={cn("aviala-drawer__body", className)} {...props}>
      {layout === "text" ? (
        <Typeface
          className="aviala-drawer__body-typeface"
          content="textTitle"
          primary={title}
          secondary={description ?? children}
        />
      ) : (
        <div className="aviala-drawer__body-slot">{children}</div>
      )}
    </div>
  )
);
DrawerBody.displayName = "DrawerBody";

export type DrawerFooterProps = HTMLAttributes<HTMLDivElement>;

export const DrawerFooter = forwardRef<HTMLDivElement, DrawerFooterProps>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("aviala-drawer__footer", className)}
      {...props}
    >
      <div className="aviala-drawer__footer-slot">
        <div className="aviala-drawer__button-group">
          <div className="aviala-drawer__button-slot">{children}</div>
        </div>
      </div>
    </div>
  )
);
DrawerFooter.displayName = "DrawerFooter";

export { drawerContentVariants };