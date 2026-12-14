import { DEFAULT_PALETTE_CONFIG } from "@aviala-design/tokens";
import {
  createProjectRelease,
  generateSemanticRamp,
  parseProject,
  parseThemePackage,
  sha256ContentHasher,
  type ProjectRelease,
  type ThemePackage,
  type TokenProject,
  type TokenValue,
} from "@aviala-design/tokens/project";

/**
 * Brand-only business theme recipe.
 *
 * Mirrors the ThemeCat create wizard (themecat-cloud
 * `apps/themecat/src/features/create/wizard-recipe.ts`) for the primary family
 * only: the same `generateSemanticRamp` call with the same options, so a
 * package authored here matches what ThemeCat produces for the same seed.
 * Neutral, semantic and component tokens stay on the base release; semantic
 * and component aliases follow the overridden ramp automatically.
 */

export const BRAND_COLLECTION = "Aviala Design Colors";
export const BRAND_FAMILY = "primary";
export const BRAND_STEPS = 12;
/** One-based step that carries the seed (the primaryBackground contract). */
export const BRAND_ANCHOR_STEP = 8;
/**
 * The current base differs from the last stamped release (1.0.0) by CSS
 * removals and identity changes, so the next stamp has to be a major.
 */
export const PREVIEW_BASE_VERSION = "2.0.0";

const HEX = /^#[\da-f]{6}$/i;
const PACKAGE_NAME = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const STEP = /^primary-(\d+)$/;

export type RampPair = { light: string[]; dark: string[] };

export type BrandThemeInput = {
  release: ProjectRelease;
  seed: string;
  /** npm package suffix; published as `@aviala-bot/<name>`. */
  name: string;
  displayName?: string;
  description?: string;
};

export function isBrandSeed(value: string): boolean {
  return HEX.test(value.trim());
}

export function normalizeSeed(value: string): string {
  const seed = value.trim().toUpperCase();
  if (!HEX.test(seed)) throw new Error(`Invalid brand seed: ${value}`);
  return seed;
}

/** Same rule as parseThemePackage; returns a message instead of throwing. */
export function validatePackageName(name: string): string | null {
  if (!name) return "请填写包名";
  if (name.length > 214) return "包名不能超过 214 个字符";
  if (!PACKAGE_NAME.test(name))
    return "只能使用小写字母、数字和连字符，且不能以连字符开头或结尾";
  return null;
}

const rampOptions = () => ({
  protectHues: true,
  protectHueStrength: DEFAULT_PALETTE_CONFIG.protectHueStrength,
});

export function generateBrandRamps(seed: string): RampPair {
  const normalized = normalizeSeed(seed).toLowerCase();
  const ramp = (mode: "light" | "dark") =>
    generateSemanticRamp(BRAND_FAMILY, mode, {
      seed: normalized,
      ...rampOptions(),
    }).steps.map((step) => step.toUpperCase());
  return { light: ramp("light"), dark: ramp("dark") };
}

type BrandSlots = {
  lightModeId: string;
  darkModeId: string;
  steps: { step: number; tokenId: string }[];
};

function brandSlots(project: TokenProject): BrandSlots {
  const collection = project.collections.find(
    (entry) => entry.name === BRAND_COLLECTION
  );
  const light = collection?.modes.find((mode) => mode.name === "Light");
  const dark = collection?.modes.find((mode) => mode.name === "Dark");
  if (!collection || !light || !dark)
    throw new Error(`Base release is missing ${BRAND_COLLECTION} Light/Dark`);
  const steps: BrandSlots["steps"] = [];
  for (const token of project.tokens) {
    if (
      token.collectionId !== collection.id ||
      token.type !== "color" ||
      token.path.length !== 2 ||
      token.path[0] !== BRAND_FAMILY
    )
      continue;
    const match = STEP.exec(token.path[1] ?? "");
    if (match) steps.push({ step: Number(match[1]), tokenId: token.id });
  }
  steps.sort((left, right) => left.step - right.step);
  if (
    steps.length !== BRAND_STEPS ||
    steps.some((entry, index) => entry.step !== index + 1)
  )
    throw new Error(
      `Expected ${BRAND_FAMILY}-1…${BRAND_STEPS} in ${BRAND_COLLECTION}, found ${steps.length}`
    );
  return { lightModeId: light.id, darkModeId: dark.id, steps };
}

function channel(value: number) {
  return Math.round(value * 255)
    .toString(16)
    .padStart(2, "0");
}

function literalHex(value: TokenValue | undefined): string {
  if (value?.kind !== "literal") return "";
  const color = value.value as { r?: number; g?: number; b?: number };
  if (
    typeof color?.r !== "number" ||
    typeof color.g !== "number" ||
    typeof color.b !== "number"
  )
    return "";
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`.toUpperCase();
}

function colorLiteral(hex: string): TokenValue {
  return {
    kind: "literal",
    value: {
      r: Number.parseInt(hex.slice(1, 3), 16) / 255,
      g: Number.parseInt(hex.slice(3, 5), 16) / 255,
      b: Number.parseInt(hex.slice(5, 7), 16) / 255,
      a: 1,
    },
  };
}

/** The hand-tuned base ramp, for side-by-side comparison. */
export function readBaseBrandRamps(project: TokenProject): RampPair {
  const slots = brandSlots(project);
  const byId = new Map(project.tokens.map((token) => [token.id, token]));
  const read = (modeId: string) =>
    slots.steps.map(({ tokenId }) =>
      literalHex(byId.get(tokenId)?.valuesByMode[modeId])
    );
  return { light: read(slots.lightModeId), dark: read(slots.darkModeId) };
}

export function buildBrandThemePackage(input: BrandThemeInput): ThemePackage {
  const nameError = validatePackageName(input.name);
  if (nameError) throw new Error(nameError);
  const seed = normalizeSeed(input.seed);
  const ramps = generateBrandRamps(seed);
  const slots = brandSlots(input.release.project);
  const base = {
    projectId: input.release.projectId,
    version: input.release.version,
    contentHash: input.release.contentHash,
  };
  const overrides = slots.steps.flatMap(({ step, tokenId }) => [
    {
      tokenId,
      modeId: slots.lightModeId,
      value: colorLiteral(ramps.light[step - 1]!),
    },
    {
      tokenId,
      modeId: slots.darkModeId,
      value: colorLiteral(ramps.dark[step - 1]!),
    },
  ]);
  const displayName = input.displayName?.trim();
  const description = input.description?.trim();
  return parseThemePackage({
    schemaVersion: 1,
    meta: {
      name: input.name,
      ...(displayName ? { displayName } : {}),
      ...(description ? { description } : {}),
    },
    base,
    overlay: { id: input.name, base, overrides },
    authoring: {
      seeds: { primary: seed },
      paletteConfig: {
        families: {
          primary: {
            ...rampOptions(),
            curveGamma: DEFAULT_PALETTE_CONFIG.curveGamma,
          },
        },
      },
      customSteps: {},
    },
  });
}

/**
 * In-memory release of the current base project. The content hash depends on
 * the project only, so it equals the one a later stamp of the same content at
 * the same version writes to `@aviala-design/base/release.json`.
 */
export async function createPreviewBaseRelease(
  projectJson: string,
  version = PREVIEW_BASE_VERSION
): Promise<ProjectRelease> {
  return createProjectRelease(
    parseProject(projectJson),
    version,
    sha256ContentHasher
  );
}
