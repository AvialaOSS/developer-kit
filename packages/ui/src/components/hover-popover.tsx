import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { useCoarsePointer } from "./use-coarse-pointer";

export interface HoverPopoverProps {
  /** Floating body — may hold rich / interactive content. */
  content: ReactNode;
  /** The trigger element. Rendered with `asChild`, so pass a single element. */
  children: ReactNode;
  /** Preferred placement of the floating content. */
  side?: "top" | "right" | "bottom" | "left";
  /** Cross-axis alignment relative to the trigger. */
  align?: "start" | "center" | "end";
  /** Gap between trigger and content, in px. */
  sideOffset?: number;
  /** Distance from viewport edges before collision flipping, in px. */
  collisionPadding?: number;
  /** Show the caret arrow pointing at the trigger. */
  showArrow?: boolean;
  /** Delay before opening on hover, in ms. */
  openDelay?: number;
  /** Delay before closing on pointer leave, in ms (lets the cursor reach the content). */
  closeDelay?: number;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /** Open-state change callback. */
  onOpenChange?: (open: boolean) => void;
  /** Extra class on the inner content surface. */
  contentClassName?: string;
}

/**
 * Popover that opens on hover (desktop) / press (touch).
 *
 * `@ui-sdk/react` Popover handles hover opening itself (`openOnHover`, `delay`,
 * `closeDelay`), including crossing the gap into the content, keyboard focus
 * semantics, and first-press Escape. Touch keeps the normal press-to-toggle
 * behavior because hover does not exist there.
 *
 * Use this for rich / interactive previews. For a non-essential text hint,
 * prefer `Tooltip` / `ResponsiveTooltip`.
 *
 * @example
 * <HoverPopover content={<PriceBreakdown />}>
 *   <Button>See price</Button>
 * </HoverPopover>
 */
export function HoverPopover({
  content,
  children,
  side = "top",
  align = "center",
  sideOffset = 8,
  collisionPadding = 8,
  showArrow = true,
  openDelay = 150,
  closeDelay = 150,
  open,
  defaultOpen = false,
  onOpenChange,
  contentClassName,
}: HoverPopoverProps) {
  const coarse = useCoarsePointer();

  return (
    <Popover
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      openOnHover={!coarse}
      delay={openDelay}
      closeDelay={closeDelay}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        showArrow={showArrow}
        className={contentClassName}
      >
        {content}
      </PopoverContent>
    </Popover>
  );
}
