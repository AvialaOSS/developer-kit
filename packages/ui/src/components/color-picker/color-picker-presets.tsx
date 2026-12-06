import { SymbolAdd } from "@aviala-design/icons";
import { Button } from "../button";
import { spiralDebugId } from "../../lib/spiral-debug";
import { focusRovingSibling, resolveRovingMove } from "../../lib/roving-focus";
import { cn } from "../../lib/utils";
import { parseColor } from "./color-utils";
import { ColorPickButton } from "./color-pick-button";
import { useOptionalColorPickerContext } from "./color-picker-context";

export type ColorPickerPresetsProps = {
  className?: string;
  presets?: string[];
  onPresetsChange?: (presets: string[]) => void;
  maxPresets?: number;
  disabled?: boolean;
};

export function ColorPickerPresets({
  className,
  presets: presetsProp,
  onPresetsChange: onPresetsChangeProp,
  maxPresets: maxPresetsProp,
  disabled,
}: ColorPickerPresetsProps) {
  const ctx = useOptionalColorPickerContext();
  const presets = presetsProp ?? ctx?.presets ?? [];
  const onPresetsChange = onPresetsChangeProp ?? ctx?.onPresetsChange;
  const maxPresets = maxPresetsProp ?? ctx?.maxPresets ?? 8;
  const isDisabled = disabled ?? ctx?.disabled;
  const value = ctx?.value;
  const setValue = ctx?.setValue;

  const handleAdd = () => {
    if (!onPresetsChange || !value || isDisabled) return;
    const normalized = parseColor(value).toHex();
    if (presets.includes(normalized)) return;
    const next = [...presets, normalized].slice(-maxPresets);
    onPresetsChange(next);
  };

  const normalizedValue = value != null ? parseColor(value).toHex() : null;
  const selectedIndex =
    normalizedValue != null
      ? presets.findIndex((c) => parseColor(c).toHex() === normalizedValue)
      : -1;
  const focusableIndex = selectedIndex >= 0 ? selectedIndex : 0;

  return (
    <div
      className={cn("aviala-color-picker-presets", className)}
      onKeyDown={(event) => {
        if (event.defaultPrevented || isDisabled) return;
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const move = resolveRovingMove(event.key, "both");
        if (!move) return;
        const target = event.target;
        if (
          !(target instanceof HTMLElement) ||
          !target.classList.contains("aviala-color-pick-button")
        ) {
          return;
        }
        event.preventDefault();
        focusRovingSibling(
          event.currentTarget,
          target,
          move,
          ".aviala-color-pick-button",
          { loop: true }
        );
      }}
      {...spiralDebugId("color-picker.content.presets")}
    >
      <Button
        type="button"
        mode="defaultCustom"
        size="regular"
        iconOnly
        disabled={
          isDisabled || !onPresetsChange || presets.length >= maxPresets
        }
        aria-label="Add current color to presets"
        onClick={handleAdd}
      >
        <SymbolAdd aria-hidden />
      </Button>
      {presets.map((color, index) => {
        const isSelected =
          normalizedValue != null &&
          parseColor(color).toHex() === normalizedValue;
        return (
          <ColorPickButton
            key={color}
            color={color}
            tabIndex={index === focusableIndex ? 0 : -1}
            selected={isSelected}
            disabled={isDisabled}
            onClick={() => setValue?.(color, { source: "preset" })}
          />
        );
      })}
    </div>
  );
}
