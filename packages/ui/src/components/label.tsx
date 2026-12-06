import { Label as UiLabel } from "@ui-sdk/react/label";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { cn } from "../lib/utils";
import { typographyVariants } from "./typography";

export type LabelProps = ComponentPropsWithoutRef<"label">;

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => (
    <UiLabel
      ref={ref ?? undefined}
      className={cn(
        typographyVariants({ level: "text" }),
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-55",
        className
      )}
      {...props}
    />
  )
);
Label.displayName = "Label";
