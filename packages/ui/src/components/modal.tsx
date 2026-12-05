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

/** Figma Components → Information Display → Modal (553:58593) */
export type ModalSize = "default" | "large";

const MODAL_ICON_SIZE = 16;

const modalContentVariants = cva("aviala-modal-content", {
  variants: {
    size: {
      default: "",
      large: "aviala-modal-content--size-large",
    },
  },
  defaultVariants: {
    size: "default",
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

function renderModalIcon(node: ReactNode): ReactNode {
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
            width: MODAL_ICON_SIZE,
            height: MODAL_ICON_SIZE,
            className: cn(
              (node as ReactElement<{ className?: string }>).props.className,
              "shrink-0"
            ),
          }
        )
      : node;

  return (
    <span className="aviala-modal__icon" aria-hidden>
      <span className="aviala-modal__icon-frame">{content}</span>
    </span>
  );
}

export type ModalProps = Omit<DialogOptions, "onOpenChange"> & {
  children?: ReactNode;
  /** Radix-compatible callback: `@ui-sdk/react` also passes change details. */
  onOpenChange?: (open: boolean) => void;
};

export function Modal({
  open,
  onOpenChange,
  children,
  ...props
}: ModalProps) {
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

export type ModalTriggerProps = Omit<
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

export const ModalTrigger = forwardRef<HTMLButtonElement, ModalTriggerProps>(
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
ModalTrigger.displayName = "ModalTrigger";

export type ModalPortalProps = {
  children?: ReactNode;
  container?: Element | DocumentFragment | null;
  forceMount?: boolean;
};

/**
 * Kept for API compatibility. `@ui-sdk/react` places dialog content in the top
 * layer itself, so a separate portal part is no longer needed.
 */
export function ModalPortal({ children }: ModalPortalProps) {
  return <>{children}</>;
}

export type ModalCloseProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value" | "action"
> & {
  asChild?: boolean;
  value?: string;
  action?: DialogCloseProps["action"];
};

export const ModalClose = forwardRef<HTMLButtonElement, ModalCloseProps>(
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
ModalClose.displayName = "ModalClose";

export type ModalOverlayProps = ComponentPropsWithoutRef<"div"> & {
  asChild?: boolean;
  forceMount?: boolean;
};

export const ModalOverlay = forwardRef<HTMLDivElement, ModalOverlayProps>(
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
        className={cn("aviala-modal-overlay", className)}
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
ModalOverlay.displayName = "ModalOverlay";

export type ModalContentProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> &
  VariantProps<typeof modalContentVariants> & {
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

export const ModalContent = forwardRef<HTMLDivElement, ModalContentProps>(
  (
    {
      className,
      children,
      size = "default",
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
        className={cn(modalContentVariants({ size }), className)}
        render={(
          elementProps: Record<string, any>,
          state: DialogContentState
        ) => (
          <div
            {...elementProps}
            data-state={state.open ? "open" : "closed"}
          />
        )}
        {...props}
      >
        <OverlayContainerProvider container={overlayContainer}>
          <div className="aviala-modal-content__surface">{children}</div>
        </OverlayContainerProvider>
      </UiDialogContent>
    );

    return (
      <>
        {showOverlay ? <ModalOverlay /> : null}
        {panel}
      </>
    );
  }
);
ModalContent.displayName = "ModalContent";

export type ModalHeaderProps = HTMLAttributes<HTMLDivElement> & {
  /** Optional leading status icon */
  icon?: ReactNode;
  /** Show the leading icon slot */
  showIcon?: boolean;
  /** Show the header close control */
  showClose?: boolean;
  closeLabel?: string;
};

export const ModalHeader = forwardRef<HTMLDivElement, ModalHeaderProps>(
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
    const locale = useLocaleMessages("Modal");
    const resolvedCloseLabel = closeLabel ?? locale.close;

    return (
      <div
        ref={ref}
        className={cn("aviala-modal__header", className)}
        {...props}
      >
        <div className="aviala-modal__header-row">
          {showIcon ? renderModalIcon(icon) : null}
          <div className="aviala-modal__header-content">
            <div className="aviala-modal__header-main">{children}</div>
            {showClose ? (
              <div className="aviala-modal__close-slot">
                <ModalClose asChild>
                  <Button
                    type="button"
                    mode="noBackgroundCustom"
                    iconOnly
                    aria-label={resolvedCloseLabel}
                    className="aviala-modal__close"
                    leftIcon={<SymbolWrong aria-hidden />}
                  />
                </ModalClose>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
);
ModalHeader.displayName = "ModalHeader";

export type ModalTitleProps = ComponentPropsWithoutRef<"h2"> & {
  asChild?: boolean;
};

export const ModalTitle = forwardRef<HTMLHeadingElement, ModalTitleProps>(
  ({ className, children, asChild = false, ...props }, ref) => {
    const renderedChild =
      asChild && isValidElement(children)
        ? (children as ReactElement<Record<string, unknown>>)
        : null;

    return (
      <UiDialogTitle
        ref={ref}
        className={cn("aviala-modal__title", className)}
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
ModalTitle.displayName = "ModalTitle";

export type ModalDescriptionProps = ComponentPropsWithoutRef<"p"> & {
  asChild?: boolean;
};

export const ModalDescription = forwardRef<
  HTMLParagraphElement,
  ModalDescriptionProps
>(({ className, children, asChild = false, ...props }, ref) => {
  const renderedChild =
    asChild && isValidElement(children)
      ? (children as ReactElement<Record<string, unknown>>)
      : null;

  return (
    <UiDialogDescription
      ref={ref}
      className={cn("aviala-modal__description", className)}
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
ModalDescription.displayName = "ModalDescription";

/** Convenience wrapper — Figma header Typeface (text + caption). */
export type ModalHeaderTextProps = Omit<ModalHeaderProps, "children"> & {
  title: ReactNode;
  description?: ReactNode;
};

export function ModalHeaderText({
  title,
  description,
  ...props
}: ModalHeaderTextProps) {
  return (
    <ModalHeader {...props}>
      <div className="aviala-modal__header-typeface">
        <ModalTitle>{title}</ModalTitle>
        {description ? (
          <ModalDescription>{description}</ModalDescription>
        ) : null}
      </div>
    </ModalHeader>
  );
}

export type ModalBodyProps = HTMLAttributes<HTMLDivElement> & {
  /** Figma `Content=Text` — title + body copy preset */
  layout?: "default" | "text";
  title?: ReactNode;
  description?: ReactNode;
};

export const ModalBody = forwardRef<HTMLDivElement, ModalBodyProps>(
  (
    { className, children, layout = "default", title, description, ...props },
    ref
  ) => (
    <div ref={ref} className={cn("aviala-modal__body", className)} {...props}>
      {layout === "text" ? (
        <Typeface
          className="aviala-modal__body-typeface"
          content="textTitle"
          primary={title}
          secondary={description ?? children}
        />
      ) : (
        children
      )}
    </div>
  )
);
ModalBody.displayName = "ModalBody";

export type ModalFooterProps = HTMLAttributes<HTMLDivElement>;

export const ModalFooter = forwardRef<HTMLDivElement, ModalFooterProps>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn("aviala-modal__footer", className)} {...props}>
      <div className="aviala-modal__button-group">
        <div className="aviala-modal__button-slot">{children}</div>
      </div>
    </div>
  )
);
ModalFooter.displayName = "ModalFooter";

export { modalContentVariants };