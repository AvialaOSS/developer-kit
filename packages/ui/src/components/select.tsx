import {
  PopoverContent as UiPopoverContent,
  type PopoverContentState,
} from "@ui-sdk/react/popover";
import {
  Select as UiSelect,
  SelectContent as UiSelectContent,
  SelectGroup as UiSelectGroup,
  SelectGroupLabel as UiSelectGroupLabel,
  SelectItem as UiSelectItem,
  SelectItemIndicator as UiSelectItemIndicator,
  SelectItemText as UiSelectItemText,
  SelectSeparator as UiSelectSeparator,
  SelectTrigger as UiSelectTrigger,
  SelectValue as UiSelectValue,
  type SelectContentState,
} from "@ui-sdk/react/select";
import {
  DirectionArrowDownLight,
  DirectionArrowLeft,
  DirectionArrowRight,
  SymbolRight,
  SymbolRightCircle,
  UsersUserCircle,
  type AvialaIconProps,
  type IconLevel,
} from "@aviala-design/icons";
import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  isValidElement,
} from "react";
import { forwardChevronSide, useDirection, useRtl } from "../config";
import { Badge } from "./badge";
import { Input, type InputProps } from "./input";
import { typographyVariants } from "./typography";
import { cloneAvialaIconElement } from "../lib/clone-aviala-icon";
import { iconSlotCssVarStyle } from "../lib/icon-slot-sizing";
import { renderSlotIcon } from "../lib/render-slot-icon";
import {
  collectRovingItems,
  focusRovingSibling,
  resolveRovingIndex,
  resolveRovingMove,
  type RovingMove,
} from "../lib/roving-focus";
import { cn } from "../lib/utils";
import { useCloseSuppression } from "../lib/use-close-suppression";
import { useOverlayPortalContainer } from "../overlay/overlay-container";
import { Popover as SpiralPopover, PopoverAnchor } from "./popover";
import {
  closeOverlaySynchronously,
  OverlayStateContext,
  type OverlayStateHandle,
} from "./overlay-state";
import { spiralDebugId } from "../lib/spiral-debug";
import { useResolvedControlError } from "./form-field-context";

/** Figma Components → Information Collect → Select */
export type SelectSize = "regular" | "big";

export type SelectAppearance = "default" | "outline" | "no-background";

/** Figma Select Menu Item `Function` variant */
export type SelectItemFunction =
  "action" | "simple" | "checkbox" | "form-checkbox" | "radio" | "form-radio";

/** Figma Select Menu Item `Type` variant */
export type SelectItemLayout = "default" | "title" | "people" | "checked";

/** Figma Select Menu Item `Style` variant */
export type SelectItemVariant = "default" | "dangerous";

const SELECT_MENU_ITEM_SELECTOR = ".aviala-select-item";
/** Sub-menu panels also carry `aviala-select-content`, so this matches the closest panel. */
const SELECT_PANEL_SELECTOR = ".aviala-select-content";

/**
 * Move focus between the rows of one menu panel.
 * Rows belonging to an open sub-menu are skipped — that panel owns its own ring.
 */
function focusSelectMenuItem(
  panel: Element | null,
  current: Element | null,
  move: RovingMove
) {
  return focusRovingSibling(panel, current, move, SELECT_MENU_ITEM_SELECTOR, {
    filter: (item) => item.closest(SELECT_PANEL_SELECTOR) === panel,
  });
}

/**
 * Radix only walks its own Item collection, so a SelectSubItem in the same panel
 * is skipped. Intercept arrows when the next DOM row is (or the current row is)
 * a sub-item; otherwise leave the event for Radix.
 */
function handleMixedSelectPanelKeys(
  event: KeyboardEvent<HTMLElement>,
  panel: Element | null
) {
  if (event.defaultPrevented) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  const move = resolveRovingMove(event.key, "vertical");
  if (!move || !panel) return;

  const current =
    event.target instanceof Element
      ? event.target.closest(SELECT_MENU_ITEM_SELECTOR)
      : null;
  if (!current) return;

  const items = collectRovingItems(panel, SELECT_MENU_ITEM_SELECTOR, (item) => {
    return item.closest(SELECT_PANEL_SELECTOR) === panel;
  });
  const currentIndex = items.indexOf(current as HTMLElement);
  const next = items[resolveRovingIndex(currentIndex, items.length, move)];
  if (!next || next === current) return;

  const involvesSubItem =
    current.classList.contains("aviala-select-sub-item") ||
    next.classList.contains("aviala-select-sub-item");
  if (!involvesSubItem) return;

  event.preventDefault();
  event.stopPropagation();
  next.focus();
}

const SELECT_SUB_MENU_CLOSE_DELAY_MS = 250;
const SELECT_SUB_MENU_EXIT_ANIM_MS = 150;

type SelectSubMenuMarkerProps = {
  children: ReactNode;
  className?: string;
  side?: "left" | "right";
  sideOffset?: number;
  portalled?: boolean;
};

type ParsedSelectSubMenu = {
  children: ReactNode;
  className?: string;
  side?: "left" | "right";
  sideOffset: number;
  portalled: boolean;
};

type SubMenuItemRegistration = {
  getRoot: () => HTMLElement | null;
  getContent: () => HTMLElement | null;
};

type SelectSubMenuContextValue = {
  contentId: string;
  registerSubItem: (id: string, registration: SubMenuItemRegistration) => void;
  unregisterSubItem: (id: string) => void;
  openSubItem: (id: string) => void;
  scheduleCloseSubItem: (
    id: string,
    relatedTarget?: EventTarget | null
  ) => void;
  closeActiveSubItem: () => void;
  isSubItemOpen: (id: string) => boolean;
  isSubItemExiting: (id: string) => boolean;
};

const SelectSubMenuContext = createContext<SelectSubMenuContextValue | null>(
  null
);

function useSelectSubMenuContext() {
  const context = useContext(SelectSubMenuContext);
  if (!context) {
    throw new Error(
      "Select sub-menu components must be used within SelectContent."
    );
  }
  return context;
}

function useSelectSubMenuLayer(): SelectSubMenuContextValue {
  const contentId = useId();
  const [activeSubItemId, setActiveSubItemId] = useState<string | null>(null);
  const [exitingSubItemId, setExitingSubItemId] = useState<string | null>(null);
  const itemsRef = useRef(new Map<string, SubMenuItemRegistration>());
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const pointerRef = useRef({ x: 0, y: 0 });

  const cancelScheduledClose = useCallback(() => {
    if (closeTimerRef.current !== undefined) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = undefined;
    }
  }, []);

  const clearExitTimer = useCallback(() => {
    if (exitTimerRef.current !== undefined) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = undefined;
    }
  }, []);

  const isTargetInSubItemTree = useCallback(
    (id: string, target: EventTarget | null | undefined) => {
      if (!(target instanceof Node)) return false;
      const registration = itemsRef.current.get(id);
      if (!registration) return false;
      const root = registration.getRoot();
      const content = registration.getContent();
      return (
        (root?.contains(target) ?? false) ||
        (content?.contains(target) ?? false)
      );
    },
    []
  );

  const findSubItemIdForTarget = useCallback(
    (target: EventTarget | null | undefined, excludeId?: string) => {
      if (!(target instanceof Node)) return null;
      for (const [id, registration] of itemsRef.current) {
        if (id === excludeId) continue;
        const root = registration.getRoot();
        const content = registration.getContent();
        if (root?.contains(target) || content?.contains(target)) return id;
      }
      return null;
    },
    []
  );

  const isPointerOverSubItem = useCallback((id: string) => {
    const hovered = document.elementFromPoint(
      pointerRef.current.x,
      pointerRef.current.y
    );
    if (!(hovered instanceof Element)) return false;
    const registration = itemsRef.current.get(id);
    if (!registration) return false;
    const root = registration.getRoot();
    const content = registration.getContent();
    return (
      (root?.contains(hovered) ?? false) ||
      (content?.contains(hovered) ?? false)
    );
  }, []);

  const findSubItemIdAtPointer = useCallback((excludeId?: string) => {
    const hovered = document.elementFromPoint(
      pointerRef.current.x,
      pointerRef.current.y
    );
    if (!(hovered instanceof Element)) return null;
    for (const [id, registration] of itemsRef.current) {
      if (id === excludeId) continue;
      const root = registration.getRoot();
      const content = registration.getContent();
      if (root?.contains(hovered) || content?.contains(hovered)) return id;
    }
    return null;
  }, []);

  const beginExit = useCallback(
    (id: string) => {
      cancelScheduledClose();
      clearExitTimer();
      setExitingSubItemId(id);
      setActiveSubItemId(null);
      exitTimerRef.current = setTimeout(() => {
        setExitingSubItemId((current) => (current === id ? null : current));
        exitTimerRef.current = undefined;
      }, SELECT_SUB_MENU_EXIT_ANIM_MS);
    },
    [cancelScheduledClose, clearExitTimer]
  );

  const openSubItem = useCallback(
    (id: string) => {
      cancelScheduledClose();
      clearExitTimer();
      setExitingSubItemId(null);
      setActiveSubItemId(id);
    },
    [cancelScheduledClose, clearExitTimer]
  );

  const closeActiveSubItem = useCallback(() => {
    if (activeSubItemId) {
      beginExit(activeSubItemId);
      return;
    }
    cancelScheduledClose();
  }, [activeSubItemId, beginExit, cancelScheduledClose]);

  const scheduleCloseSubItem = useCallback(
    (id: string, relatedTarget?: EventTarget | null) => {
      if (exitingSubItemId === id) return;
      if (isTargetInSubItemTree(id, relatedTarget)) return;

      const siblingId = findSubItemIdForTarget(relatedTarget, id);
      if (siblingId) {
        openSubItem(siblingId);
        return;
      }

      cancelScheduledClose();
      closeTimerRef.current = setTimeout(() => {
        if (isPointerOverSubItem(id)) return;
        if (isTargetInSubItemTree(id, document.activeElement)) return;

        const pointerSiblingId = findSubItemIdAtPointer(id);
        if (pointerSiblingId) {
          openSubItem(pointerSiblingId);
          return;
        }

        beginExit(id);
      }, SELECT_SUB_MENU_CLOSE_DELAY_MS);
    },
    [
      beginExit,
      cancelScheduledClose,
      exitingSubItemId,
      findSubItemIdAtPointer,
      findSubItemIdForTarget,
      isPointerOverSubItem,
      isTargetInSubItemTree,
      openSubItem,
    ]
  );

  const registerSubItem = useCallback(
    (id: string, registration: SubMenuItemRegistration) => {
      itemsRef.current.set(id, registration);
    },
    []
  );

  const unregisterSubItem = useCallback((id: string) => {
    itemsRef.current.delete(id);
    setActiveSubItemId((current) => (current === id ? null : current));
    setExitingSubItemId((current) => (current === id ? null : current));
  }, []);

  useEffect(() => {
    const trackPointer = (event: PointerEvent) => {
      pointerRef.current = { x: event.clientX, y: event.clientY };
    };
    document.addEventListener("pointermove", trackPointer, { passive: true });
    return () => document.removeEventListener("pointermove", trackPointer);
  }, []);

  useEffect(
    () => () => {
      cancelScheduledClose();
      clearExitTimer();
    },
    [cancelScheduledClose, clearExitTimer]
  );

  useEffect(() => {
    const visibleSubItemId = activeSubItemId ?? exitingSubItemId;
    if (!visibleSubItemId) return;

    const keepSelectOpen = (event: Event) => {
      if (isWithinSelectSubLayer(event.target)) {
        event.stopPropagation();
      }
    };

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      if (activeSubItemId) {
        beginExit(activeSubItemId);
        return;
      }
      if (exitingSubItemId) {
        clearExitTimer();
        setExitingSubItemId(null);
      }
    };

    document.addEventListener("pointerdown", keepSelectOpen, true);
    document.addEventListener("keydown", handleEscape, true);
    return () => {
      document.removeEventListener("pointerdown", keepSelectOpen, true);
      document.removeEventListener("keydown", handleEscape, true);
    };
  }, [activeSubItemId, beginExit, clearExitTimer, exitingSubItemId]);

  return useMemo(
    () => ({
      contentId,
      registerSubItem,
      unregisterSubItem,
      openSubItem,
      scheduleCloseSubItem,
      closeActiveSubItem,
      isSubItemOpen: (id: string) =>
        activeSubItemId === id || exitingSubItemId === id,
      isSubItemExiting: (id: string) =>
        exitingSubItemId === id && activeSubItemId !== id,
    }),
    [
      activeSubItemId,
      closeActiveSubItem,
      contentId,
      exitingSubItemId,
      openSubItem,
      registerSubItem,
      scheduleCloseSubItem,
      unregisterSubItem,
    ]
  );
}

/** Marker child for {@link SelectSubItem} — extracted and rendered in the flyout panel. */
export function SelectSubMenu(_props: SelectSubMenuMarkerProps): null {
  return null;
}
SelectSubMenu.displayName = "SelectSubMenu";

function isSelectSubMenuElement(
  child: ReactNode
): child is ReactElement<SelectSubMenuMarkerProps> {
  return isValidElement(child) && child.type === SelectSubMenu;
}

function parseSelectSubItemChildren(children: ReactNode): {
  itemChildren: ReactNode;
  subMenu: ParsedSelectSubMenu | null;
} {
  const itemNodes: ReactNode[] = [];
  let subMenu: ParsedSelectSubMenu | null = null;

  Children.forEach(children, (child) => {
    if (isSelectSubMenuElement(child)) {
      subMenu = {
        children: child.props.children,
        className: child.props.className,
        side: child.props.side,
        sideOffset: child.props.sideOffset ?? 8,
        portalled: child.props.portalled ?? false,
      };
      return;
    }
    itemNodes.push(child);
  });

  return {
    itemChildren: itemNodes.length === 1 ? itemNodes[0] : itemNodes,
    subMenu,
  };
}

function isWithinSelectSubLayer(target: EventTarget | null) {
  return (
    target instanceof Element &&
    target.closest(".aviala-select-sub-content") !== null
  );
}

function renderItemIcon(
  node: ReactNode,
  iconLevel: IconLevel = "text",
  debugId?: string
): ReactNode {
  if (!node) return null;
  let content = cloneAvialaIconElement(node, {
    level: iconLevel,
    biggerSize: true,
  });
  const iconProps = isValidElement(node)
    ? (node as ReactElement<AvialaIconProps>).props
    : undefined;
  const useComponentSize =
    iconProps?.level === undefined && iconProps?.biggerSize === undefined;
  if (
    useComponentSize &&
    isValidElement(content) &&
    typeof content.type !== "string"
  ) {
    const size = `var(--select-item-icon-size, var(--select-menu-item-size-${iconLevel === "caption" ? "title-" : ""}icon-width))`;
    content = cloneElement(content as ReactElement<AvialaIconProps>, {
      width: size,
      height: size,
    });
  }

  return (
    <span
      className={cn(
        "aviala-select-item__icon",
        iconLevel === "caption" && "aviala-select-item__icon--sm"
      )}
      style={
        useComponentSize
          ? undefined
          : iconSlotCssVarStyle(
              node,
              "--select-item-icon-size",
              iconLevel,
              true
            )
      }
      {...(debugId ? spiralDebugId(debugId) : undefined)}
    >
      {content}
    </span>
  );
}

function renderBadgeSlot(node: ReactNode): ReactNode {
  if (node == null || node === false) return null;

  return (
    <span className="aviala-select-item__badge">
      {isValidElement(node) && node.type === Badge ? (
        node
      ) : (
        <Badge>{node}</Badge>
      )}
    </span>
  );
}

function SelectItemFormRadio() {
  return (
    <span className="aviala-select-item__form-radio" aria-hidden>
      <span className="aviala-select-item__form-radio-surface" />
      <span className="aviala-select-item__form-radio-indicator" />
    </span>
  );
}

function SelectItemFormCheckbox() {
  return (
    <span className="aviala-select-item__form-checkbox" aria-hidden>
      <SymbolRight
        className="aviala-select-item__form-checkbox-icon"
        thickness="Medium"
        width={12}
        height={12}
        aria-hidden
      />
    </span>
  );
}

const selectFunctionIconSize =
  "var(--select-item-function-icon-size, var(--select-menu-item-size-icon-width))";

function SelectItemTrailingRadio() {
  return (
    <UiSelectItemIndicator
      className="aviala-select-item__trailing-radio"
      aria-hidden
    >
      <SymbolRight
        thickness="Medium"
        width={selectFunctionIconSize}
        height={selectFunctionIconSize}
        aria-hidden
      />
    </UiSelectItemIndicator>
  );
}

function SelectItemTrailingCheckbox() {
  return (
    <UiSelectItemIndicator
      className="aviala-select-item__trailing-checkbox"
      aria-hidden
    >
      <SymbolRightCircle
        thickness="Medium"
        width={selectFunctionIconSize}
        height={selectFunctionIconSize}
        aria-hidden
      />
    </UiSelectItemIndicator>
  );
}

function SelectItemDefaultAvatar() {
  return (
    <span className="aviala-select-item__avatar" aria-hidden>
      <UsersUserCircle level="text" biggerSize aria-hidden />
    </span>
  );
}

function SelectExpandChevron() {
  const rtl = useRtl();
  const Icon = rtl ? DirectionArrowLeft : DirectionArrowRight;
  return (
    <Icon
      width={selectFunctionIconSize}
      height={selectFunctionIconSize}
      aria-hidden
    />
  );
}

function renderFunctionSlot(
  itemFunction: SelectItemFunction,
  layout: SelectItemLayout,
  showFunctionIcon: boolean,
  icon?: ReactNode
): ReactNode {
  if (!showFunctionIcon) return null;
  if (layout === "checked") return null;

  if (icon !== undefined) {
    const iconProps = isValidElement(icon)
      ? (icon as ReactElement<AvialaIconProps>).props
      : undefined;
    const useComponentSize =
      iconProps?.level === undefined && iconProps?.biggerSize === undefined;
    let content = cloneAvialaIconElement(icon, {
      level: "text",
      biggerSize: true,
    });
    if (
      useComponentSize &&
      isValidElement(content) &&
      typeof content.type !== "string"
    ) {
      content = cloneElement(content as ReactElement<AvialaIconProps>, {
        width: selectFunctionIconSize,
        height: selectFunctionIconSize,
      });
    }
    return (
      <span
        className="aviala-select-item__function"
        style={
          useComponentSize
            ? undefined
            : iconSlotCssVarStyle(
                icon,
                "--select-item-function-icon-size",
                "text",
                true
              )
        }
        {...spiralDebugId("select.content.item.function")}
      >
        {content}
      </span>
    );
  }

  switch (itemFunction) {
    case "radio":
      return (
        <span
          className="aviala-select-item__function"
          {...spiralDebugId("select.content.item.function")}
        >
          <SelectItemTrailingRadio />
        </span>
      );
    case "checkbox":
      return (
        <span
          className="aviala-select-item__function"
          {...spiralDebugId("select.content.item.function")}
        >
          <SelectItemTrailingCheckbox />
        </span>
      );
    case "simple":
      return null;
    case "action":
    default:
      return (
        <span
          className="aviala-select-item__function"
          {...spiralDebugId("select.content.item.function")}
        >
          <SelectExpandChevron />
        </span>
      );
  }
}

export type SelectProps = {
  children?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  autoComplete?: string;
  modal?: boolean | "pointer";
  /** Kept for API compatibility; direction is provided by Spiral's config. */
  dir?: "ltr" | "rtl";
};

type SelectChangeDetails = {
  reason: string;
  cancel: () => void;
};

export function Select({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled,
  value,
  defaultValue,
  onValueChange,
  required,
  name,
  form,
  autoComplete,
  modal,
  dir: _dir,
  ...props
}: SelectProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : internalOpen;
  const overlayState = useRef<OverlayStateHandle>({
    content: null,
    backdrop: null,
  });

  const { shouldCommitOpenChange } = useCloseSuppression({ open, disabled });

  const handleOpenChange = useCallback(
    (nextOpen: boolean, details: SelectChangeDetails) => {
      if (!shouldCommitOpenChange(nextOpen)) {
        details.cancel();
        return;
      }
      if (!isControlled) {
        setInternalOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
      // Flip the imperative exit state before @ui-sdk/core measures the
      // animation. Controlled exits are committed by React first.
      if (!nextOpen && !isControlled) closeOverlaySynchronously(overlayState);
    },
    [isControlled, onOpenChange, shouldCommitOpenChange]
  );

  return (
    <OverlayStateContext.Provider value={overlayState}>
      <UiSelect
        open={open}
        onOpenChange={handleOpenChange}
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(nextValue) => {
          // Spiral's public contract exposes a selected string, never null.
          if (nextValue != null) onValueChange?.(String(nextValue));
        }}
        required={required}
        name={name}
        form={form}
        autoComplete={autoComplete}
        modal={modal ?? true}
        {...props}
      />
    </OverlayStateContext.Provider>
  );
}
export const SelectValue = UiSelectValue;
export const SelectGroup = UiSelectGroup;

const SELECT_MENU_ITEM_DISPLAY_NAMES = new Set([
  "SelectItem",
  "SelectSubItem",
  "SelectItemPeople",
]);

function getComponentDisplayName(type: unknown): string | undefined {
  if (
    typeof type === "function" ||
    (typeof type === "object" && type !== null)
  ) {
    return (type as { displayName?: string }).displayName;
  }
  return undefined;
}

export { getComponentDisplayName };

function isSelectGroupElement(child: ReactNode): boolean {
  if (!isValidElement(child)) return false;
  if (child.type === SelectGroup) return true;
  return getComponentDisplayName(child.type) === "SelectItemGroup";
}

function isSelectMenuItemElement(child: ReactNode): boolean {
  if (!isValidElement(child)) return false;
  const displayName = getComponentDisplayName(child.type);
  return (
    displayName !== undefined && SELECT_MENU_ITEM_DISPLAY_NAMES.has(displayName)
  );
}

/** Ensures bare menu items are wrapped in a SelectGroup in the DOM (Figma requirement). */
function wrapUngroupedSelectItems(children: ReactNode): ReactNode {
  const nodes = Children.toArray(children);
  if (nodes.length === 0) return children;

  const wrapped: ReactNode[] = [];
  let bareItems: ReactNode[] = [];
  let autoGroupIndex = 0;

  const flushBareItems = () => {
    if (bareItems.length === 0) return;
    wrapped.push(
      <SelectGroup
        key={`__select-auto-group-${autoGroupIndex++}`}
        className="aviala-select-group"
      >
        <div className="aviala-select-group__slot">{bareItems}</div>
      </SelectGroup>
    );
    bareItems = [];
  };

  for (const node of nodes) {
    if (isSelectGroupElement(node)) {
      flushBareItems();
      wrapped.push(node);
    } else if (isSelectMenuItemElement(node)) {
      bareItems.push(node);
    } else {
      flushBareItems();
      wrapped.push(node);
    }
  }

  flushBareItems();
  return wrapped.length === 1 ? wrapped[0] : wrapped;
}

export type SelectTriggerProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value"
> & {
  size?: SelectSize;
  appearance?: SelectAppearance;
  allRound?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Override chevron expand icon (defaults to DirectionArrowDownLight). */
  expandIcon?: ReactNode;
  placeholder?: string;
  /**
   * Text shown in the trigger when a value is selected. Use when the menu
   * content stays unmounted, so the item text is unavailable.
   */
  valueText?: ReactNode;
  error?: boolean;
  /** Kept for API compatibility with the former Radix trigger. */
  asChild?: boolean;
};

export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(
  (
    {
      className,
      size = "regular",
      appearance = "default",
      allRound = false,
      leftIcon,
      rightIcon,
      expandIcon,
      placeholder,
      valueText,
      error,
      asChild: _asChild,
      ...props
    },
    ref
  ) => {
    const resolvedError = useResolvedControlError(error);

    return (
      <UiSelectTrigger
        {...props}
        ref={ref}
        render={(
          elementProps: Record<string, any>,
          state: { open: boolean }
        ) => (
          <button
            {...elementProps}
            className={cn(
              "aviala-select-trigger aviala-focus-ring",
              appearance === "outline" && "aviala-select-trigger--outline",
              appearance === "no-background" &&
                "aviala-select-trigger--no-background",
              className
            )}
            data-size={size}
            data-all-round={allRound ? "true" : "false"}
            data-state={state.open ? "open" : "closed"}
            data-error={resolvedError ? "true" : undefined}
            aria-invalid={resolvedError || undefined}
            {...spiralDebugId("select.trigger")}
          >
            {renderSlotIcon(
              leftIcon,
              "aviala-select-trigger__slot",
              "select.trigger.icon-left",
              "var(--input-slot-icon-size, var(--select-input-size-icon-width))"
            )}
            <span className="aviala-select-trigger__field">
              <UiSelectValue
                placeholder={placeholder}
                className={cn(
                  "aviala-select-trigger__value",
                  typographyVariants({ level: "text" })
                )}
                {...spiralDebugId("select.trigger.value")}
              >
                {valueText}
              </UiSelectValue>
            </span>
            {renderSlotIcon(
              rightIcon,
              "aviala-select-trigger__slot",
              "select.trigger.icon-right",
              "var(--input-slot-icon-size, var(--select-input-size-icon-width))"
            )}
            <span
              className="aviala-select-trigger__expand"
              aria-hidden
              style={
                expandIcon
                  ? iconSlotCssVarStyle(
                      expandIcon,
                      "--input-slot-icon-size",
                      "text",
                      true
                    )
                  : undefined
              }
              {...spiralDebugId("select.trigger.expand")}
            >
              {expandIcon ?? (
                <DirectionArrowDownLight
                  className="aviala-select-trigger__expand-icon"
                  width="var(--input-slot-icon-size, var(--select-input-size-icon-width))"
                  height="var(--input-slot-icon-size, var(--select-input-size-icon-width))"
                  aria-hidden
                />
              )}
            </span>
          </button>
        )}
      />
    );
  }
);
SelectTrigger.displayName = "SelectTrigger";

export type SelectHeaderProps = ComponentPropsWithoutRef<"div">;

/** Pinned top slot inside SelectContent (Figma Select Menu `Top Slot`). */
export const SelectHeader = forwardRef<HTMLDivElement, SelectHeaderProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("aviala-select-header", className)}
      {...spiralDebugId("select.content.header")}
      {...props}
    />
  )
);
SelectHeader.displayName = "SelectHeader";

export type SelectFooterProps = ComponentPropsWithoutRef<"div">;

/** Pinned bottom slot inside SelectContent (Figma Select Menu `Bottom Slot`). */
export const SelectFooter = forwardRef<HTMLDivElement, SelectFooterProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("aviala-select-footer", className)}
      {...spiralDebugId("select.content.footer")}
      {...props}
    />
  )
);
SelectFooter.displayName = "SelectFooter";

function partitionSelectContentChildren(children: ReactNode): {
  headers: ReactNode[];
  body: ReactNode[];
  footers: ReactNode[];
} {
  const headers: ReactNode[] = [];
  const body: ReactNode[] = [];
  const footers: ReactNode[] = [];

  const visit = (nodes: ReactNode) => {
    Children.forEach(nodes, (child, index) => {
      if (child == null || typeof child === "boolean") return;
      if (isValidElement(child)) {
        if (child.type === Fragment) {
          visit((child.props as { children?: ReactNode }).children);
          return;
        }
        const name = getComponentDisplayName(child.type);
        if (child.type === SelectHeader || name === "SelectHeader") {
          headers.push(child);
          return;
        }
        if (child.type === SelectFooter || name === "SelectFooter") {
          footers.push(child);
          return;
        }
        if (child.type === SelectSearch || name === "SelectSearch") {
          headers.push(
            <SelectHeader key={child.key ?? `auto-search-${index}`}>
              {child}
            </SelectHeader>
          );
          return;
        }
      }
      body.push(child);
    });
  };

  visit(children);
  return { headers, body, footers };
}

export type SelectContentProps = ComponentPropsWithoutRef<"div"> & {
  /** Render without Portal — use inside nested overlays (e.g. ColorPicker popover). */
  portalled?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  arrowPadding?: number;
  /** Kept for API compatibility with the former Radix content. */
  position?: "item-aligned" | "popper";
  onCloseAutoFocus?: (event: Event) => void;
  onOpenAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: Event) => void;
  onFocusOutside?: (event: Event) => void;
  onInteractOutside?: (event: Event) => void;
  avoidCollisions?: boolean;
  collisionBoundary?: Element | null | Array<Element | null>;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  updatePositionStrategy?: "optimized" | "always";
  onPlaced?: (element: HTMLElement) => void;
  prioritizePosition?: boolean;
  forceMount?: boolean;
  asChild?: boolean;
};

export const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>(
  (
    {
      className,
      children,
      side,
      align = "center",
      sideOffset = 8,
      alignOffset,
      collisionPadding,
      arrowPadding,
      portalled = true,
      onKeyDown,
      style,
      position: _position,
      onCloseAutoFocus: _onCloseAutoFocus,
      onOpenAutoFocus: _onOpenAutoFocus,
      onEscapeKeyDown: _onEscapeKeyDown,
      onPointerDownOutside: _onPointerDownOutside,
      onFocusOutside: _onFocusOutside,
      onInteractOutside: _onInteractOutside,
      avoidCollisions: _avoidCollisions,
      collisionBoundary: _collisionBoundary,
      sticky: _sticky,
      hideWhenDetached: _hideWhenDetached,
      updatePositionStrategy: _updatePositionStrategy,
      onPlaced: _onPlaced,
      prioritizePosition: _prioritizePosition,
      forceMount: _forceMount,
      asChild: _asChild,
      ...props
    },
    ref
  ) => {
    const overlayContainer = useOverlayPortalContainer();
    const overlayState = useContext(OverlayStateContext);
    const subMenuLayer = useSelectSubMenuLayer();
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
      // Bridge Radix Select's custom properties to the ones @ui-sdk/core sets.
      "--radix-select-content-transform-origin": "var(--transform-origin)",
      "--radix-select-content-available-width": "var(--available-width)",
      "--radix-select-content-available-height": "var(--available-height)",
      "--radix-select-trigger-width": "var(--anchor-width)",
      ...style,
    } as CSSProperties;

    const { headers, body, footers } = partitionSelectContentChildren(children);

    return (
      <SelectSubMenuContext.Provider value={subMenuLayer}>
        <UiSelectContent
          ref={setContentRef}
          className={cn("aviala-select-content", className)}
          side={side}
          align={align}
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          arrowPadding={arrowPadding}
          alignItemWithTrigger={_position === "item-aligned"}
          container={portalled ? overlayContainer : undefined}
          style={contentStyle}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            handleMixedSelectPanelKeys(event, event.currentTarget);
          }}
          render={(
            elementProps: Record<string, any>,
            state: SelectContentState
          ) => (
            <div
              {...elementProps}
              data-state={state.open ? "open" : "closed"}
              {...spiralDebugId("select.content")}
            />
          )}
          {...props}
        >
          {headers}
          <div
            className="aviala-select-viewport"
            {...spiralDebugId("select.content.viewport")}
          >
            {wrapUngroupedSelectItems(body)}
          </div>
          {footers}
        </UiSelectContent>
      </SelectSubMenuContext.Provider>
    );
  }
);
SelectContent.displayName = "SelectContent";

/** Search field composition; callers own filtering and empty-result content. */
export type SelectSearchProps = InputProps;

export const SelectSearch = forwardRef<HTMLInputElement, SelectSearchProps>(
  ({ onKeyDown, onFocus, onBlur, ...props }, ref) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const editingRef = useRef(false);
    useEffect(() => {
      const panel = inputRef.current?.closest(SELECT_PANEL_SELECTOR);
      const preserveEditingFocus = (event: Event) => {
        // The select may focus the panel when filtering unmounts its selected item.
        if (event.target === panel && editingRef.current)
          inputRef.current?.focus();
      };
      panel?.addEventListener("focus", preserveEditingFocus);
      return () => panel?.removeEventListener("focus", preserveEditingFocus);
    }, []);
    return (
      <div className="aviala-select-search">
        <Input
          ref={(node) => {
            inputRef.current = node;
            if (typeof ref === "function") ref(node);
            else if (ref) ref.current = node;
          }}
          type="search"
          {...props}
          onFocus={(event) => {
            editingRef.current = true;
            onFocus?.(event);
          }}
          onBlur={(event) => {
            if (
              event.relatedTarget !==
              event.currentTarget.closest(SELECT_PANEL_SELECTOR)
            )
              editingRef.current = false;
            onBlur?.(event);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (
              event.defaultPrevented ||
              event.key === "Escape" ||
              event.key === "Tab"
            )
              return;
            // Do not feed input text, selection keys or IME events to select typeahead.
            event.stopPropagation();
            if (
              event.nativeEvent.isComposing ||
              event.ctrlKey ||
              event.metaKey ||
              event.altKey
            )
              return;
            // Enter edits the search query; selection belongs to the focused result.
            if (event.key === "Enter") event.preventDefault();
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              focusSelectMenuItem(
                event.currentTarget.closest(SELECT_PANEL_SELECTOR),
                null,
                event.key === "ArrowDown" ? "first" : "last"
              );
            }
          }}
        />
      </div>
    );
  }
);
SelectSearch.displayName = "SelectSearch";

export type SelectLabelProps = ComponentPropsWithoutRef<"div">;

export const SelectLabel = forwardRef<HTMLDivElement, SelectLabelProps>(
  ({ className, ...props }, ref) => (
    <UiSelectGroupLabel
      {...props}
      ref={ref}
      render={(elementProps: Record<string, any>) => (
        <div
          {...elementProps}
          className={cn(
            "aviala-select-label",
            typographyVariants({ level: "caption" }),
            className
          )}
        />
      )}
    />
  )
);
SelectLabel.displayName = "SelectLabel";

export type SelectItemProps = Omit<ComponentPropsWithoutRef<"div">, "value"> & {
  value: string;
  disabled?: boolean;
  /** Text the trigger shows and typeahead finds for non-text content. */
  label?: string;
  /** Former Radix name for `label`. */
  textValue?: string;
  /** Figma Function variant (default Radio — single-select indicator) */
  itemFunction?: SelectItemFunction;
  /** Figma Type variant */
  layout?: SelectItemLayout;
  /** Figma Style variant (`dangerous` applies destructive styling on action rows). */
  variant?: SelectItemVariant;
  leftIcon?: ReactNode;
  showLeftIcon?: boolean;
  rightIcon?: ReactNode;
  showRightIcon?: boolean;
  badge?: ReactNode;
  showBadge?: boolean;
  showMoreFunction?: boolean;
  /** Inline action before the function icon (Figma MoreFunction) */
  moreAction?: ReactNode;
  /** Override trailing function slot (Figma function icon) */
  icon?: ReactNode;
  /** Show trailing function icon (Figma showFunctionIcon; hidden when layout=`checked` and selected) */
  showFunctionIcon?: boolean;
  /** People layout — 26px avatar node; defaults to UsersUserCircle */
  avatar?: ReactNode;
  /** People layout — secondary caption line */
  subtitle?: ReactNode;
};

export const SelectItem = forwardRef<HTMLDivElement, SelectItemProps>(
  (
    {
      className,
      children,
      value,
      disabled,
      label,
      textValue,
      itemFunction = "radio",
      layout = "default",
      variant = "default",
      leftIcon,
      showLeftIcon = false,
      rightIcon,
      showRightIcon = false,
      badge,
      showBadge = false,
      showMoreFunction = false,
      moreAction,
      icon,
      showFunctionIcon = true,
      avatar,
      subtitle,
      ...props
    },
    ref
  ) => {
    const isPeople = layout === "people";
    const isTitle = layout === "title";
    const isFormLeading =
      itemFunction === "form-radio" || itemFunction === "form-checkbox";
    const leftIconLevel: IconLevel = isTitle ? "caption" : "text";
    const showTrailingFunction =
      showFunctionIcon &&
      layout !== "checked" &&
      itemFunction !== "form-radio" &&
      itemFunction !== "form-checkbox";

    const textLevel = isTitle ? "caption" : "text";

    const textContent = isPeople ? (
      <span className="aviala-select-item__content">
        <UiSelectItemText
          className={cn(
            "aviala-select-item__text",
            typographyVariants({ level: textLevel })
          )}
        >
          {children}
        </UiSelectItemText>
        {subtitle != null && subtitle !== false ? (
          <span
            className={cn(
              "aviala-select-item__subtitle",
              typographyVariants({ level: "caption" })
            )}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    ) : (
      <UiSelectItemText
        className={cn(
          "aviala-select-item__text",
          typographyVariants({ level: textLevel })
        )}
      >
        {children}
      </UiSelectItemText>
    );

    return (
      <UiSelectItem
        value={value}
        disabled={disabled}
        label={
          label ??
          textValue ??
          (typeof children === "string" || typeof children === "number"
            ? String(children)
            : undefined)
        }
        {...props}
        ref={ref}
        render={(
          elementProps: Record<string, any>,
          state: { selected: boolean }
        ) => (
          <div
            {...elementProps}
            className={cn("aviala-select-item", className)}
            data-state={state.selected ? "checked" : "unchecked"}
            data-layout={layout !== "default" ? layout : undefined}
            data-function={itemFunction}
            data-variant={variant !== "default" ? variant : undefined}
            {...spiralDebugId("select.content.item")}
          >
            {elementProps.children}
          </div>
        )}
      >
        {isFormLeading && itemFunction === "form-radio" ? (
          <SelectItemFormRadio />
        ) : null}
        {isFormLeading && itemFunction === "form-checkbox" ? (
          <SelectItemFormCheckbox />
        ) : null}

        {showLeftIcon && leftIcon
          ? renderItemIcon(
              leftIcon,
              leftIconLevel,
              "select.content.item.icon-left"
            )
          : null}

        {isPeople ? (avatar ?? <SelectItemDefaultAvatar />) : null}

        {textContent}

        {showBadge ? renderBadgeSlot(badge) : null}

        {showRightIcon && rightIcon
          ? renderItemIcon(
              rightIcon,
              leftIconLevel,
              "select.content.item.icon-right"
            )
          : null}

        {showMoreFunction && moreAction != null ? (
          <span className="aviala-select-item__more">{moreAction}</span>
        ) : null}

        {renderFunctionSlot(itemFunction, layout, showTrailingFunction, icon)}
      </UiSelectItem>
    );
  }
);
SelectItem.displayName = "SelectItem";

export type SelectSubMenuProps = SelectSubMenuMarkerProps;

export type SelectSubItemProps = {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  /** Figma Function variant (default Action Item — trailing chevron) */
  itemFunction?: SelectItemFunction;
  /** Figma Type variant */
  layout?: SelectItemLayout;
  leftIcon?: ReactNode;
  showLeftIcon?: boolean;
  rightIcon?: ReactNode;
  showRightIcon?: boolean;
  badge?: ReactNode;
  showBadge?: boolean;
  showMoreFunction?: boolean;
  moreAction?: ReactNode;
  icon?: ReactNode;
  showFunctionIcon?: boolean;
  avatar?: ReactNode;
  subtitle?: ReactNode;
  /** Popover side when space allows (default right). Flips to left on collision. */
  side?: "left" | "right";
  sideOffset?: number;
  /** Render flyout in a Portal (default false — keeps panel inside SelectContent). */
  portalled?: boolean;
};

/**
 * Figma Select Menu Item with nested sub-menu — opens a flyout panel on hover/focus.
 * Compose with {@link SelectSubMenu} for sub-menu items.
 */
export const SelectSubItem = forwardRef<HTMLDivElement, SelectSubItemProps>(
  (
    {
      className,
      children,
      itemFunction = "radio",
      layout = "default",
      leftIcon,
      showLeftIcon = false,
      rightIcon,
      showRightIcon = false,
      badge,
      showBadge = false,
      showMoreFunction = false,
      moreAction,
      icon,
      showFunctionIcon = true,
      avatar,
      subtitle,
      side: sideProp,
      sideOffset: sideOffsetProp,
      portalled: portalledProp,
      disabled = false,
    },
    ref
  ) => {
    const {
      registerSubItem,
      unregisterSubItem,
      openSubItem,
      scheduleCloseSubItem,
      closeActiveSubItem,
      isSubItemOpen,
      isSubItemExiting,
    } = useSelectSubMenuContext();
    const overlayContainer = useOverlayPortalContainer();
    const { itemChildren, subMenu } = parseSelectSubItemChildren(children);

    if (!subMenu) {
      throw new Error("SelectSubItem requires a SelectSubMenu child.");
    }

    const subItemId = useId();
    const subMenuId = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const itemAnchorRef = useRef<HTMLButtonElement>(null);
    const overlayState = useContext(OverlayStateContext);
    const setFlyoutRef = useCallback(
      (node: HTMLDivElement | null) => {
        contentRef.current = node;
        if (overlayState) overlayState.current.content = node;
      },
      [overlayState]
    );

    const rtl = useRtl();
    const direction = useDirection();
    const expandKey = rtl ? "ArrowLeft" : "ArrowRight";
    const collapseKey = rtl ? "ArrowRight" : "ArrowLeft";

    const side = sideProp ?? subMenu.side ?? forwardChevronSide(direction);
    const sideOffset = sideOffsetProp ?? subMenu.sideOffset;
    const portalled = portalledProp ?? subMenu.portalled;

    const open = isSubItemOpen(subItemId);
    const exiting = isSubItemExiting(subItemId);

    useEffect(() => {
      registerSubItem(subItemId, {
        getRoot: () => rootRef.current,
        getContent: () => contentRef.current,
      });
      return () => unregisterSubItem(subItemId);
    }, [registerSubItem, subItemId, unregisterSubItem]);

    const handleOpen = useCallback(() => {
      if (disabled) return;
      openSubItem(subItemId);
    }, [disabled, openSubItem, subItemId]);

    const handlePointerLeave = useCallback(
      (event: { relatedTarget: EventTarget | null }) => {
        scheduleCloseSubItem(subItemId, event.relatedTarget);
      },
      [scheduleCloseSubItem, subItemId]
    );

    const isPeople = layout === "people";
    const isTitle = layout === "title";
    const isFormLeading =
      itemFunction === "form-radio" || itemFunction === "form-checkbox";
    const leftIconLevel: IconLevel = isTitle ? "caption" : "text";
    const showTrailingFunction =
      showFunctionIcon &&
      layout !== "checked" &&
      itemFunction !== "form-radio" &&
      itemFunction !== "form-checkbox";

    const textLevel = isTitle ? "caption" : "text";

    const textContent = isPeople ? (
      <span className="aviala-select-item__content">
        <span
          className={cn(
            "aviala-select-item__text",
            typographyVariants({ level: textLevel })
          )}
        >
          {itemChildren}
        </span>
        {subtitle != null && subtitle !== false ? (
          <span
            className={cn(
              "aviala-select-item__subtitle",
              typographyVariants({ level: "caption" })
            )}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    ) : (
      <span
        className={cn(
          "aviala-select-item__text",
          typographyVariants({ level: textLevel })
        )}
      >
        {itemChildren}
      </span>
    );

    const handleTriggerBlur = (event: FocusEvent<HTMLButtonElement>) => {
      scheduleCloseSubItem(subItemId, event.relatedTarget);
    };

    const focusTrigger = () => {
      rootRef.current
        ?.querySelector<HTMLButtonElement>(".aviala-select-sub-item")
        ?.focus();
    };

    const focusFlyoutStart = () => {
      // The flyout mounts with the popover, so wait a frame before reaching in.
      requestAnimationFrame(() => {
        focusSelectMenuItem(contentRef.current, null, "first");
      });
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      if (
        event.key === expandKey ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        handleOpen();
        if (event.key === expandKey) focusFlyoutStart();
        return;
      }
      if (event.key === "Escape" || event.key === collapseKey) {
        event.preventDefault();
        closeActiveSubItem();
        return;
      }

      // Radix drives the arrow keys for its own items, but this row is a plain
      // button outside that collection — walk the panel by hand instead.
      const move = resolveRovingMove(event.key, "vertical");
      if (!move) return;
      if (
        !focusSelectMenuItem(
          event.currentTarget.closest(SELECT_PANEL_SELECTOR),
          event.currentTarget,
          move
        )
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    };

    const handleFlyoutKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape" || event.key === collapseKey) {
        event.preventDefault();
        event.stopPropagation();
        closeActiveSubItem();
        focusTrigger();
        return;
      }

      const move = resolveRovingMove(event.key, "vertical");
      if (!move) return;

      const currentRow =
        event.target instanceof Element
          ? event.target.closest(SELECT_MENU_ITEM_SELECTOR)
          : null;
      if (!focusSelectMenuItem(contentRef.current, currentRow, move)) return;

      event.preventDefault();
      event.stopPropagation();
    };

    const itemRow = (
      <button
        ref={itemAnchorRef}
        type="button"
        disabled={disabled}
        className={cn("aviala-select-item aviala-select-sub-item", className)}
        data-layout={layout !== "default" ? layout : undefined}
        data-function={itemFunction}
        data-state={open ? "open" : undefined}
        data-highlighted={open ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? subMenuId : undefined}
        onFocus={handleOpen}
        onBlur={handleTriggerBlur}
        onKeyDown={handleKeyDown}
      >
        {isFormLeading && itemFunction === "form-radio" ? (
          <SelectItemFormRadio />
        ) : null}
        {isFormLeading && itemFunction === "form-checkbox" ? (
          <SelectItemFormCheckbox />
        ) : null}

        {showLeftIcon && leftIcon
          ? renderItemIcon(leftIcon, leftIconLevel)
          : null}

        {isPeople ? (avatar ?? <SelectItemDefaultAvatar />) : null}

        {textContent}

        {showBadge ? renderBadgeSlot(badge) : null}

        {showRightIcon && rightIcon
          ? renderItemIcon(rightIcon, leftIconLevel)
          : null}

        {showMoreFunction && moreAction != null ? (
          <span className="aviala-select-item__more">{moreAction}</span>
        ) : null}

        {renderFunctionSlot(itemFunction, layout, showTrailingFunction, icon)}
      </button>
    );

    const flyoutAnchor = useMemo(
      () => ({
        getBoundingClientRect: () =>
          itemAnchorRef.current?.getBoundingClientRect() ??
          ({ x: 0, y: 0, width: 0, height: 0 } as DOMRect),
      }),
      []
    );

    const flyoutStyle = {
      // Bridge Radix Popper's custom properties to the ones @ui-sdk/core sets.
      "--radix-popover-content-transform-origin": "var(--transform-origin)",
      "--radix-popover-content-available-width": "var(--available-width)",
      "--radix-popover-content-available-height": "var(--available-height)",
      "--radix-popover-trigger-width": "var(--anchor-width)",
    } as CSSProperties;

    const flyout = (
      <UiPopoverContent
        ref={setFlyoutRef}
        id={subMenuId}
        role="menu"
        className={cn(
          "aviala-select-content aviala-select-sub-content",
          subMenu.className
        )}
        side={side}
        align="center"
        sideOffset={sideOffset}
        collisionPadding={8}
        anchor={flyoutAnchor}
        initialFocus="none"
        finalFocus="none"
        container={portalled ? overlayContainer : undefined}
        style={flyoutStyle}
        onPointerEnter={handleOpen}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleFlyoutKeyDown}
        render={(
          elementProps: Record<string, any>,
          state: PopoverContentState
        ) => (
          <div
            {...elementProps}
            role="menu"
            data-state={state.open ? "open" : "closed"}
            data-exiting={exiting ? "true" : undefined}
          />
        )}
      >
        <div className="aviala-select-viewport aviala-select-sub-content__viewport">
          {wrapUngroupedSelectItems(subMenu.children)}
        </div>
      </UiPopoverContent>
    );

    return (
      <SpiralPopover open={open} modal={false}>
        <div
          ref={(node) => {
            rootRef.current = node;
            if (typeof ref === "function") {
              ref(node);
            } else if (ref) {
              ref.current = node;
            }
          }}
          className="aviala-select-sub-item__root"
          onPointerEnter={handleOpen}
          onPointerLeave={handlePointerLeave}
        >
          <PopoverAnchor asChild>{itemRow}</PopoverAnchor>
          {flyout}
        </div>
      </SpiralPopover>
    );
  }
);
SelectSubItem.displayName = "SelectSubItem";

/** People layout convenience alias — same as `<SelectSubItem layout="people" … />`. */
export type SelectSubItemPeopleProps = Omit<SelectSubItemProps, "layout">;

export const SelectSubItemPeople = forwardRef<
  HTMLDivElement,
  SelectSubItemPeopleProps
>((props, ref) => <SelectSubItem ref={ref} layout="people" {...props} />);
SelectSubItemPeople.displayName = "SelectSubItemPeople";

/** People layout convenience alias — same as `<SelectItem layout="people" … />`. */
export type SelectItemPeopleProps = Omit<SelectItemProps, "layout">;

export const SelectItemPeople = forwardRef<
  HTMLDivElement,
  SelectItemPeopleProps
>((props, ref) => <SelectItem ref={ref} layout="people" {...props} />);
SelectItemPeople.displayName = "SelectItemPeople";

export type SelectSeparatorProps = ComponentPropsWithoutRef<"div">;

export const SelectSeparator = forwardRef<HTMLDivElement, SelectSeparatorProps>(
  ({ className, ...props }, ref) => (
    <UiSelectSeparator
      {...props}
      ref={ref}
      render={(elementProps: Record<string, any>) => (
        <div
          {...elementProps}
          className={cn("aviala-select-separator", className)}
        />
      )}
    />
  )
);
SelectSeparator.displayName = "SelectSeparator";

/** Convenience wrapper matching Figma Select Menu Item Group */
export type SelectItemGroupProps = {
  label?: ReactNode;
  showDivider?: boolean;
  children: ReactNode;
  className?: string;
};

export function SelectItemGroup({
  label,
  showDivider = false,
  children,
  className,
}: SelectItemGroupProps) {
  return (
    <SelectGroup className={cn("aviala-select-group", className)}>
      {label ? <SelectLabel>{label}</SelectLabel> : null}
      <div className="aviala-select-group__slot">{children}</div>
      {showDivider ? <SelectSeparator /> : null}
    </SelectGroup>
  );
}
