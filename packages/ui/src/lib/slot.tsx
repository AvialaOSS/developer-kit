import { mergeProps } from "@ui-sdk/react/primitive";
import {
  cloneElement,
  forwardRef,
  Fragment,
  isValidElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";

export type SlotProps = HTMLAttributes<HTMLElement> & {
  children?: ReactNode;
};

type AnyRef = Ref<unknown> | undefined;

/**
 * The ref a child element carries. React 19 exposes it as a prop; earlier
 * versions keep it on the element behind a getter that warns on access.
 */
function getElementRef(
  element: ReactElement<Record<string, unknown>>
): AnyRef {
  let getter = Object.getOwnPropertyDescriptor(element.props, "ref")?.get;
  let mayWarn =
    getter && "isReactWarning" in getter && getter.isReactWarning;
  if (mayWarn) return (element as unknown as { ref?: AnyRef }).ref;

  getter = Object.getOwnPropertyDescriptor(element, "ref")?.get;
  mayWarn = getter && "isReactWarning" in getter && getter.isReactWarning;
  if (mayWarn) return (element.props as { ref?: AnyRef }).ref;

  return (
    (element.props as { ref?: AnyRef }).ref ||
    (element as unknown as { ref?: AnyRef }).ref
  );
}

/**
 * Renders its single child element with the slot's props merged in: class
 * names and styles combine, event handlers run child-first, and both refs
 * receive the element. The `asChild` counterpart of every Spiral component.
 */
export const Slot = forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, ...slotProps },
  forwardedRef
) {
  if (!isValidElement(children)) {
    if (children || children === 0) {
      throw new Error(
        "Slot failed to slot onto its children. Expected a single React element child."
      );
    }
    return null;
  }

  const child = children as ReactElement<Record<string, unknown>>;
  // Keep the child's ref out of the prop merge so it is composed exactly once.
  const { ref: childPropRef, ...childProps } = child.props;
  const childRef = (childPropRef as AnyRef) ?? getElementRef(child);
  // A Fragment cannot carry a ref, matching Radix Slot.
  const canRef = child.type !== Fragment;

  const merged = mergeProps(
    canRef && forwardedRef ? { ...slotProps, ref: forwardedRef } : slotProps,
    childProps,
    canRef && childRef ? { ref: childRef } : {}
  );

  return cloneElement(child, merged);
});

Slot.displayName = "Slot";