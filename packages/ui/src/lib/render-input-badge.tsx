import { cloneElement, isValidElement, type ReactNode } from "react";
import { Badge, type BadgeProps, type BadgeStyle } from "../components/badge";
import type { InputAppearance } from "../components/input";

/**
 * Renders the Figma `badge area` inside Input / NumberInput.
 * Uses `text` + `large` + `lineHeightFix="off"` + `primary={false}`, adapting
 * `style` between `"light"` (Default unfocused) and `"normal"` (Default focused,
 * Outline, NoBackground) while preserving any explicit props passed by callers.
 */
export function renderInputBadgeArea(
  node: ReactNode,
  appearance: InputAppearance,
  focused: boolean
): ReactNode {
  if (node == null || node === false) return null;

  const defaultStyle: BadgeStyle =
    appearance === "default" && !focused ? "light" : "normal";

  if (isValidElement<BadgeProps>(node) && node.type === Badge) {
    return (
      <span className="aviala-input__badge-area">
        {cloneElement(node, {
          level: node.props.level ?? "text",
          size: node.props.size ?? "large",
          lineHeightFix: node.props.lineHeightFix ?? "off",
          primary: node.props.primary ?? false,
          style: node.props.style ?? defaultStyle,
        })}
      </span>
    );
  }

  return (
    <span className="aviala-input__badge-area">
      <Badge
        level="text"
        size="large"
        lineHeightFix="off"
        primary={false}
        style={defaultStyle}
      >
        {node}
      </Badge>
    </span>
  );
}
