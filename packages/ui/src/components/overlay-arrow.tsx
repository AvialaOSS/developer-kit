import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type Ref,
} from "react";
import { OverlayPointerSvg } from "./overlay-pointer";

type Pointer = {
  width: number;
  height: number;
  path: string;
};

export type OverlayArrowHostProps = Omit<
  ComponentPropsWithoutRef<"span">,
  "children"
> & {
  pointer: Pointer;
  /** Class applied to the caret SVG (the tooltip / popover arrow tokens target it). */
  svgClassName: string;
  /** Popover caret renders the outlined variant. */
  svgVariant?: "default" | "popover";
  svgStyle?: CSSProperties;
};

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    (ref as { current: T | null }).current = value;
  }
}

/**
 * The arrow host `span` Radix used to render. `@ui-sdk/react` positions the
 * arrow element and sets `data-side`, but leaves the cross-edge placement and
 * rotation to CSS. Spiral's tokens CSS was written against Radix's rotated
 * host, so mirror Radix's per-side transform here rather than forking the CSS.
 */
export const OverlayArrowHost = forwardRef<
  HTMLSpanElement,
  OverlayArrowHostProps
>(
  (
    { pointer, svgClassName, svgVariant, svgStyle, ...props },
    forwardedRef
  ) => {
    const hostRef = useRef<HTMLSpanElement | null>(null);

    const setHostRef = useCallback(
      (node: HTMLSpanElement | null) => {
        hostRef.current = node;
        setRef(forwardedRef, node);
      },
      [forwardedRef]
    );

    useEffect(() => {
      const node = hostRef.current;
      if (!node || typeof MutationObserver === "undefined") return;

      const apply = () => {
        const side = node.getAttribute("data-side");
        if (side === "bottom") {
          node.style.top = "0";
          node.style.bottom = "";
          node.style.right = "";
        } else if (side === "top") {
          node.style.top = "";
          node.style.bottom = "0";
          node.style.right = "";
        } else if (side === "right") {
          node.style.left = "0";
          node.style.right = "";
          node.style.bottom = "";
        } else if (side === "left") {
          node.style.left = "";
          node.style.right = "0";
          node.style.bottom = "";
        }
        node.style.transformOrigin =
          side === "bottom"
            ? "center 0"
            : side === "right"
              ? "0 0"
              : side === "left"
                ? "100% 0"
                : "";
        node.style.transform =
          side === "top"
            ? "translateY(100%)"
            : side === "right"
              ? "translateY(50%) rotate(90deg) translateX(-50%)"
              : side === "bottom"
                ? "rotate(180deg)"
                : side === "left"
                  ? "translateY(50%) rotate(-90deg) translateX(50%)"
                  : "";
        // Radix hid an arrow that could not point at the middle of the trigger.
        node.style.visibility = node.hasAttribute("data-arrow-clamped")
          ? "hidden"
          : "";
      };

      apply();
      const observer = new MutationObserver(apply);
      observer.observe(node, {
        attributes: true,
        attributeFilter: ["data-side", "data-arrow-clamped"],
      });
      return () => observer.disconnect();
    }, []);

    return (
      <span {...props} ref={setHostRef}>
        <OverlayPointerSvg
          variant={svgVariant}
          className={svgClassName}
          width={pointer.width}
          height={pointer.height}
          path={pointer.path}
          style={svgStyle}
        />
      </span>
    );
  }
);
OverlayArrowHost.displayName = "OverlayArrowHost";