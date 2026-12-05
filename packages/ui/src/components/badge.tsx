import { cva, type VariantProps } from "class-variance-authority";
import {
  cloneElement,
  forwardRef,
  isValidElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../lib/utils";
import { Typography, type TypographyLevel } from "./typography";

/** Figma Components → Information Display → Badge (166:137) */
export type BadgeStyle =
  | "theme"
  | "info"
  | "fail"
  | "warning"
  | "success"
  | "normal"
  | "light";
export type BadgeLevel = "caption" | "text";
export type BadgeSize = "default" | "large";
export type BadgeLineHeightFix = "text" | "subtitle" | "off";

const badgeVariants = cva("aviala-badge", {
  variants: {
    style: {
      theme: "aviala-badge--style-theme",
      info: "aviala-badge--style-info",
      fail: "aviala-badge--style-fail",
      warning: "aviala-badge--style-warning",
      success: "aviala-badge--style-success",
      normal: "aviala-badge--style-normal",
      light: "aviala-badge--style-light",
    },
    level: {
      caption: "aviala-badge--level-caption",
      text: "aviala-badge--level-text",
    },
    size: {
      default: "",
      large: "aviala-badge--size-large",
    },
    primary: {
      true: "aviala-badge--primary",
      false: "aviala-badge--secondary",
    },
    lineHeightFix: {
      text: "aviala-badge--lhf-text",
      subtitle: "aviala-badge--lhf-subtitle",
      off: "aviala-badge--lhf-off",
    },
  },
  defaultVariants: {
    style: "theme",
    level: "caption",
    size: "default",
    primary: false,
    lineHeightFix: "text",
  },
});

function resolveLineHeightFix(
  level: BadgeLevel,
  lineHeightFix: boolean | BadgeLineHeightFix | undefined
): BadgeLineHeightFix {
  if (lineHeightFix === false || lineHeightFix === "off") return "off";
  if (lineHeightFix === "subtitle") return "subtitle";
  return level === "text" ? "subtitle" : "text";
}

function renderBadgeIcon(node: ReactNode): ReactNode {
  if (!node) return null;
  const size = "var(--badge-icon-size, var(--_badge-icon-size))";
  const content =
    isValidElement(node) && typeof node.type !== "string"
      ? cloneElement(
          node as ReactElement<{
            width?: number | string;
            height?: number | string;
            className?: string;
          }>,
          {
            width: size,
            height: size,
            className: cn(
              (node as ReactElement<{ className?: string }>).props.className,
              "shrink-0"
            ),
          }
        )
      : node;

  return (
    <span className="aviala-badge__icon" aria-hidden>
      {content}
    </span>
  );
}

export type BadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "style"> &
  Omit<VariantProps<typeof badgeVariants>, "lineHeightFix" | "primary" | "size"> & {
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
    children: ReactNode;
    /** Figma `Primary` — filled primary surface vs secondary surface */
    primary?: boolean;
    /** Figma `Size` — large uses the level's large padding tokens */
    size?: BadgeSize;
    /**
     * Figma `LineHeightFix`.
     * - `true` / omitted: Caption → AlignToTextLevel, Text → AlignToSubtitleLevel
     * - `false` / `"off"`: OFF
     */
    lineHeightFix?: boolean | BadgeLineHeightFix;
  };

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      className,
      children,
      leftIcon,
      rightIcon,
      style = "theme",
      level = "caption",
      size = "default",
      primary = false,
      lineHeightFix,
      ...props
    },
    ref
  ) => {
    const resolvedLevel = level ?? "caption";
    const resolvedStyle = style ?? "theme";
    const resolvedSize = size ?? "default";
    const resolvedLhf = resolveLineHeightFix(resolvedLevel, lineHeightFix);
    const typographyLevel: TypographyLevel = resolvedLevel;
    // Light only ships a secondary surface — keep its text on the dark token.
    const tone =
      primary && resolvedStyle !== "light"
        ? ("white" as const)
        : ("default" as const);

    return (
      <span
        ref={ref}
        className={cn(
          badgeVariants({
            style: resolvedStyle,
            level: resolvedLevel,
            size: resolvedSize,
            primary,
            lineHeightFix: resolvedLhf,
          }),
          className
        )}
        data-style={resolvedStyle}
        data-level={resolvedLevel}
        data-size={resolvedSize}
        data-primary={primary ? "true" : "false"}
        data-line-height-fix={resolvedLhf}
        {...props}
      >
        <span className="aviala-badge__surface">
          {renderBadgeIcon(leftIcon)}
          <Typography
            level={typographyLevel}
            tone={tone}
            as="span"
            className="aviala-badge__text whitespace-nowrap"
          >
            {children}
          </Typography>
          {renderBadgeIcon(rightIcon)}
        </span>
      </span>
    );
  }
);
Badge.displayName = "Badge";
