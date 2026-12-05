import {
  ScrollArea,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import { cva, type VariantProps } from "class-variance-authority";
import {
  forwardRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../lib/utils";

/** Figma Components → System Composition → Scroll (301:6312) */
export type ScrollSize = "default" | "small";
export type ScrollOrientation = "vertical" | "horizontal";

const scrollVariants = cva("aviala-scroll", {
  variants: {
    size: {
      default: "",
      small: "aviala-scroll--size-small",
    },
    orientation: {
      vertical: "aviala-scroll--orientation-vertical",
      horizontal: "aviala-scroll--orientation-horizontal",
    },
  },
  defaultVariants: {
    size: "default",
    orientation: "vertical",
  },
});

export type ScrollProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof scrollVariants> & {
    children?: ReactNode;
  };

/**
 * Scrollable region with Aviala-styled scrollbar (track + thumb).
 * Figma documents the thumb/track chrome; this wraps content with that chrome.
 *
 * The SDK scroll area owns the native scroller, edge state and keyboard
 * affordances. Spiral keeps the `.aviala-scroll` class and its data attributes
 * on the viewport, which is the element that actually scrolls.
 */
export const Scroll = forwardRef<HTMLDivElement, ScrollProps>(
  function Scroll(
    {
      className,
      size = "default",
      orientation = "vertical",
      children,
      ...props
    },
    ref
  ) {
    const resolvedSize = size ?? "default";
    const resolvedOrientation = orientation ?? "vertical";

    return (
      <ScrollArea style={{ display: "contents" }}>
        <ScrollAreaViewport
          ref={ref}
          className={cn(
            scrollVariants({
              size: resolvedSize,
              orientation: resolvedOrientation,
            }),
            className
          )}
          data-size={resolvedSize}
          data-orientation={resolvedOrientation}
          render={(viewProps) => {
            // No SDK scrollbar parts are rendered, so the native scrollbar stays
            // and the `.aviala-scroll` chrome owns it. Clear the SDK's transient
            // "hide native scrollbars" value before it paints.
            const viewportStyle: CSSProperties = {
              ...(viewProps.style as CSSProperties | undefined),
            };
            delete viewportStyle.scrollbarWidth;
            delete viewportStyle.overflow;
            return (
              <div
                {...viewProps}
                style={{
                  ...viewportStyle,
                  overflowX:
                    resolvedOrientation === "horizontal" ? "auto" : "hidden",
                  overflowY:
                    resolvedOrientation === "vertical" ? "auto" : "hidden",
                }}
              />
            );
          }}
          {...props}
        >
          {children}
        </ScrollAreaViewport>
      </ScrollArea>
    );
  }
);
Scroll.displayName = "Scroll";