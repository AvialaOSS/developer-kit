import {
  parseThemeExtensions,
  validateThemeOverlay,
  type ThemeExtensions,
  type ThemeOverlay,
} from "./project-theme";

export interface ThemePackageMeta {
  /** npm package suffix; the published name is `@aviala-bot/<name>`. */
  name: string;
  displayName?: string;
  description?: string;
}
export interface ThemePackageBase {
  projectId: string;
  version: string;
  contentHash: string;
}
export interface ThemePackageAuthoring {
  seeds?: Record<string, string>;
  paletteConfig?: unknown;
  customSteps?: unknown;
}
export interface ThemePackage {
  schemaVersion: 1;
  meta: ThemePackageMeta;
  /** A reference triple only; releases are never embedded in a package. */
  base: ThemePackageBase;
  overlay: ThemeOverlay;
  extensions?: ThemeExtensions;
  authoring?: ThemePackageAuthoring;
}

function shape(
  value: unknown,
  allowed: string[],
  required: string[],
  path: string
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error(`Invalid object at ${path}`);
  const result = value as Record<string, unknown>;
  for (const key of Object.keys(result))
    if (!allowed.includes(key)) throw new Error(`Unknown field: ${path}.${key}`);
  for (const key of required)
    if (!Object.hasOwn(result, key))
      throw new Error(`Missing field: ${path}.${key}`);
  return result;
}
function text(value: unknown, path: string): asserts value is string {
  if (typeof value !== "string" || !value.trim())
    throw new Error(`Invalid string at ${path}`);
}
function baseReference(value: unknown, path: string): ThemePackageBase {
  const base = shape(
    value,
    ["projectId", "version", "contentHash"],
    ["projectId", "version", "contentHash"],
    path
  );
  text(base.projectId, `${path}.projectId`);
  if (
    typeof base.version !== "string" ||
    !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(base.version) ||
    base.version
      .split(".")
      .some((part) => !Number.isSafeInteger(Number(part)))
  )
    throw new Error(`Release version must be major.minor.patch at ${path}.version`);
  if (
    typeof base.contentHash !== "string" ||
    !/^[a-f0-9]{64}$/.test(base.contentHash)
  )
    throw new Error(`Invalid hash at ${path}.contentHash`);
  return base as unknown as ThemePackageBase;
}
function sameBase(left: ThemePackageBase, right: ThemePackageBase): boolean {
  return (
    left.projectId === right.projectId &&
    left.version === right.version &&
    left.contentHash === right.contentHash
  );
}

/**
 * Strict parser for the portable ThemePackage format.
 * Accepts a parsed object or its JSON text; legacy theme migration belongs to the host.
 */
export function parseThemePackage(input: unknown): ThemePackage {
  const parsed = typeof input === "string" ? JSON.parse(input) : input;
  const value = shape(
    parsed,
    ["schemaVersion", "meta", "base", "overlay", "extensions", "authoring"],
    ["schemaVersion", "meta", "base", "overlay"],
    "themePackage"
  );
  if (value.schemaVersion !== 1)
    throw new Error("Unsupported theme package schema version");
  const meta = shape(
    value.meta,
    ["name", "displayName", "description"],
    ["name"],
    "themePackage.meta"
  );
  text(meta.name, "themePackage.meta.name");
  const name = meta.name as string;
  if (
    name.length > 214 ||
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name)
  )
    throw new Error(
      "Invalid package name at themePackage.meta.name: use lowercase letters, digits and hyphens"
    );
  for (const key of ["displayName", "description"] as const)
    if (Object.hasOwn(meta, key)) text(meta[key], `themePackage.meta.${key}`);
  const base = baseReference(value.base, "themePackage.base");
  const overlay = validateThemeOverlay(value.overlay);
  if (!sameBase(base, overlay.base))
    throw new Error("Theme package base does not match its overlay base");
  const extensions = Object.hasOwn(value, "extensions")
    ? parseThemeExtensions(value.extensions)
    : undefined;
  let authoring: ThemePackageAuthoring | undefined;
  if (Object.hasOwn(value, "authoring")) {
    const source = shape(
      value.authoring,
      ["seeds", "paletteConfig", "customSteps"],
      [],
      "themePackage.authoring"
    );
    if (Object.hasOwn(source, "seeds")) {
      const seeds = shape(
        source.seeds,
        Object.keys(source.seeds ?? {}),
        [],
        "themePackage.authoring.seeds"
      );
      for (const [key, seed] of Object.entries(seeds))
        text(seed, `themePackage.authoring.seeds.${key}`);
    }
    authoring = source as unknown as ThemePackageAuthoring;
  }
  return {
    schemaVersion: 1,
    meta: meta as unknown as ThemePackageMeta,
    base,
    overlay,
    ...(extensions === undefined ? {} : { extensions }),
    ...(authoring === undefined ? {} : { authoring }),
  };
}