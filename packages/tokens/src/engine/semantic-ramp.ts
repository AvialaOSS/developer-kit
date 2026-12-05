import { palette } from "@aviala-design/color";
import {
  DEFAULT_PALETTE_CONFIG,
  DEFAULT_SEMANTIC_COLORS,
  SEMANTIC_STEP_MAP,
  type ColorFamily,
} from "./variable-map";
import {
  PRESET_COLOR_ANCHOR,
  PRESET_COLOR_SEEDS,
  PRESET_COLOR_STEPS,
  generatePresetColorRamp,
  type PresetColorFamily,
} from "./preset-colors";

export type RampMode = "light" | "dark";
export type RampKind = "semantic" | "preset";
export type RampFamily = ColorFamily | PresetColorFamily;

export const SEMANTIC_RAMP_FAMILIES = [
  "primary",
  "success",
  "warning",
  "error",
  "info",
] as const satisfies readonly ColorFamily[];
export const SEMANTIC_RAMP_STEPS = 12;
export const SEMANTIC_RAMP_AUTHORED_STEPS = SEMANTIC_RAMP_STEPS;
/** Family seed step required by the design token contract (primaryBackground 8). */
export const SEMANTIC_RAMP_ANCHOR = SEMANTIC_STEP_MAP.primaryBackground;
export const PRESET_RAMP_STEPS = PRESET_COLOR_STEPS;
export const PRESET_RAMP_ANCHOR = PRESET_COLOR_ANCHOR;

export interface FamilyRampOptions {
  /** Overrides the family seed color. */
  seed?: string;
  curveGamma?: number;
  protectHues?: boolean;
  protectHueFamilies?: string[];
  protectHueStrength?: number;
  /** Pins the seed to a one-based authored step. */
  anchorIndex?: number;
  /** Positions the seed along the soft-to-deep curve when `anchorIndex` is absent. */
  anchorRatio?: number;
  /** Primary only: blend non-anchor steps toward this color. */
  mixColor?: string;
  /** Primary only: blend ratio toward the mix color. */
  mixRatio?: number;
  backgroundColor?: string;
}

export interface GeneratedFamilyRamp {
  family: RampFamily;
  kind: RampKind;
  /** Semantic families use the `meta: true` palette contract. */
  meta: boolean;
  mode: RampMode;
  /** Displayed twelve-step ramp (authored for semantic and preset families). */
  steps: string[];
  /** Steps produced by the generator before mirroring. */
  authoredSteps: string[];
  /** One-based anchored step inside `authoredSteps`. */
  anchorIndex: number;
  anchorColor: string;
  /** Colour 0.5.16 metadata; present only for semantic families. */
  paletteMeta?: {
    sourceHex: string;
    seedHex: string;
    pinnedHex: string;
    darkCalibrated: boolean;
    anchorIndex: number;
    baseColor: string;
    hueProtectionApplied: boolean;
    protectHueFamilies: string[];
    protectHueStrength: number;
    steps: {
      index: number;
      color: string;
      tone: number;
      chroma: number;
      isAnchor: boolean;
    }[];
  };
}

interface PaletteMetaResult {
  colors: string[];
  base: {
    anchorIndex: number;
    baseColor: string;
    sourceHex: string;
    seedHex: string;
    pinnedHex: string;
    darkCalibrated: boolean;
    hueProtectionApplied: boolean;
    protectHueFamilies: string[];
    protectHueStrength: number;
  };
  steps: {
    index: number;
    color: string;
    tone: number;
    chroma: number;
    isAnchor: boolean;
  }[];
}

function normalizeHex(color: string, path: string): string {
  if (!/^#[\da-f]{6}$/i.test(color))
    throw new Error(`Invalid generated color at ${path}: ${color}`);
  return color;
}

/**
 * Generates one semantic family: twelve authored steps from the 0.5.16 palette,
 * with the family seed anchored at step eight.
 */
export function generateSemanticRamp(
  family: ColorFamily,
  mode: RampMode,
  options: FamilyRampOptions = {}
): GeneratedFamilyRamp {
  const seed = options.seed ?? DEFAULT_SEMANTIC_COLORS[family];
  if (!/^#[\da-f]{6}$/i.test(seed))
    throw new Error(`Invalid semantic color seed: ${family}`);
  const mixRatio =
    family === "primary"
      ? (options.mixRatio ?? DEFAULT_PALETTE_CONFIG.mixRatio)
      : 0;
  const mixColor =
    family === "primary"
      ? (options.mixColor ??
        (mixRatio > 0 ? (mode === "light" ? "#FFFFFF" : "#000000") : ""))
      : "";
  const protectHues =
    options.protectHues ?? DEFAULT_PALETTE_CONFIG.protectHues;
  const paletteOptions: Record<string, unknown> = {
    list: true,
    meta: true,
    format: "hex",
    steps: SEMANTIC_RAMP_AUTHORED_STEPS,
    dark: mode === "dark",
    curveGamma: options.curveGamma ?? DEFAULT_PALETTE_CONFIG.curveGamma,
  };
  if (options.anchorIndex !== undefined)
    paletteOptions.anchorIndex = options.anchorIndex;
  else if (options.anchorRatio !== undefined)
    paletteOptions.anchorRatio = options.anchorRatio;
  else paletteOptions.anchorIndex = SEMANTIC_RAMP_ANCHOR;
  if (protectHues) {
    paletteOptions.protectHueFamilies = [
      ...(options.protectHueFamilies ??
        DEFAULT_PALETTE_CONFIG.protectHueFamilies),
    ];
    paletteOptions.protectHueStrength =
      options.protectHueStrength ?? DEFAULT_PALETTE_CONFIG.protectHueStrength;
  }
  if (mixColor && mixRatio > 0) {
    paletteOptions.mixColor = mixColor;
    paletteOptions.mixRatio = mixRatio;
  }
  if (options.backgroundColor)
    paletteOptions.backgroundColor = options.backgroundColor;
  const generated = palette.generate(
    seed,
    paletteOptions as unknown as Parameters<typeof palette.generate>[1]
  ) as unknown as PaletteMetaResult;
  if (
    !generated ||
    !generated.base ||
    !Array.isArray(generated.colors) ||
    generated.colors.length !== SEMANTIC_RAMP_AUTHORED_STEPS ||
    !Array.isArray(generated.steps)
  )
    throw new Error(`Invalid generated semantic ramp: ${family}`);
  const authoredSteps = generated.colors.map((color, index) =>
    normalizeHex(color, `${family}[${index}]`)
  );
  const anchorIndex = generated.base.anchorIndex;
  if (
    !Number.isInteger(anchorIndex) ||
    anchorIndex < 1 ||
    anchorIndex > authoredSteps.length
  )
    throw new Error(`Invalid generated anchor for ${family}`);
  return {
    family,
    kind: "semantic",
    meta: true,
    mode,
    steps: [...authoredSteps],
    authoredSteps,
    anchorIndex,
    anchorColor: authoredSteps[anchorIndex - 1]!,
    paletteMeta: {
      sourceHex: generated.base.sourceHex,
      seedHex: generated.base.seedHex,
      pinnedHex: generated.base.pinnedHex,
      darkCalibrated: generated.base.darkCalibrated,
      anchorIndex: generated.base.anchorIndex,
      baseColor: generated.base.baseColor,
      hueProtectionApplied: generated.base.hueProtectionApplied,
      protectHueFamilies: generated.base.protectHueFamilies,
      protectHueStrength: generated.base.protectHueStrength,
      steps: generated.steps.map((step, index) => ({
        index: step.index,
        color: normalizeHex(step.color, `${family}:meta[${index}]`),
        tone: step.tone,
        chroma: step.chroma,
        isAnchor: step.isAnchor,
      })),
    },
  };
}

/** Generates one independent preset family with its twelve authored steps. */
export function generatePresetRamp(
  family: PresetColorFamily,
  mode: RampMode,
  options: Pick<FamilyRampOptions, "seed" | "curveGamma"> = {}
): GeneratedFamilyRamp {
  const authoredSteps = generatePresetColorRamp(family, mode, options.seed, {
    curveGamma: options.curveGamma,
  });
  return {
    family,
    kind: "preset",
    meta: false,
    mode,
    steps: [...authoredSteps],
    authoredSteps: [...authoredSteps],
    anchorIndex: PRESET_RAMP_ANCHOR,
    anchorColor: authoredSteps[PRESET_RAMP_ANCHOR - 1]!,
  };
}

/** Dispatches to the semantic or preset generator by family name. */
export function generateFamilyRamp(
  family: RampFamily,
  mode: RampMode,
  options: FamilyRampOptions = {}
): GeneratedFamilyRamp {
  if (Object.hasOwn(PRESET_COLOR_SEEDS, family))
    return generatePresetRamp(family as PresetColorFamily, mode, options);
  return generateSemanticRamp(family as ColorFamily, mode, options);
}