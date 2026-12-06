/**
 * Pure theme-consumption helpers, kept free of React and the token engine so
 * registry resolution and prop contracts stay unit-testable in Node.
 */

/** Structural subset of ThemePackage needed for identity and base checks. */
export interface ThemePackageIdentity {
  meta: { name: string; displayName?: string };
  base: ProjectReleaseIdentity;
}

/** Structural subset of DefineThemeOptions needed for identity resolution. */
export interface DefinedThemeIdentity {
  id?: string;
  name?: string;
}

/** Structural subset of ProjectRelease needed for base compatibility checks. */
export interface ProjectReleaseIdentity {
  projectId: string;
  version: string;
  contentHash: string;
}

export interface ThemeIdentity {
  id: string;
  name: string;
}

export type FrozenDefinedTheme<TPackage, TBase> = Readonly<{
  id: string;
  name: string;
  package: TPackage;
  base: TBase;
}>;

/**
 * A theme package declares the base release it targets; a mismatch means the
 * package was authored against a different release and there is no fallback.
 */
export function assertThemeBaseCompatible(
  themePackage: ThemePackageIdentity,
  base: ProjectReleaseIdentity
): void {
  if (themePackage.base.projectId !== base.projectId) {
    throw new Error(
      `Theme package targets project "${themePackage.base.projectId}" but the base release is "${base.projectId}"`
    );
  }
  if (themePackage.base.version !== base.version) {
    throw new Error(
      `Theme package targets ${base.projectId}@${themePackage.base.version} but the base release is ${base.projectId}@${base.version}`
    );
  }
  if (themePackage.base.contentHash !== base.contentHash) {
    throw new Error(
      `Theme package contentHash does not match the base release ${base.projectId}@${base.version}`
    );
  }
}

/** Registry id defaults to the package meta name; display name prefers displayName. */
export function resolveThemeIdentity(
  options: DefinedThemeIdentity,
  themePackage: ThemePackageIdentity
): ThemeIdentity {
  return {
    id: options.id ?? themePackage.meta.name,
    name:
      options.name ?? themePackage.meta.displayName ?? themePackage.meta.name,
  };
}

export function finalizeDefinedTheme<TPackage, TBase>(
  identity: ThemeIdentity,
  themePackage: TPackage,
  base: TBase
): FrozenDefinedTheme<TPackage, TBase> {
  return Object.freeze({
    id: identity.id,
    name: identity.name,
    package: themePackage,
    base,
  });
}

export type ThemeProviderMode = "none" | "single" | "registry";

/** Throws on prop combinations ThemeProvider cannot resolve; returns the mode. */
export function validateThemeProviderThemeProps(input: {
  theme?: unknown;
  themes?: unknown;
  project?: unknown;
}): ThemeProviderMode {
  const hasTheme = input.theme !== undefined;
  const hasThemes = input.themes !== undefined;
  const hasProject = input.project !== undefined;
  if (hasTheme && hasThemes) {
    throw new Error(
      "ThemeProvider accepts either theme or themes, not both at once"
    );
  }
  if ((hasTheme || hasThemes) && hasProject) {
    throw new Error(
      "ThemeProvider theme/themes cannot be combined with the project prop"
    );
  }
  return hasTheme ? "single" : hasThemes ? "registry" : "none";
}

/** Registry invariants: non-empty, unique ids, resolvable defaultThemeId. */
export function validateThemeRegistry<T extends { id: string }>(
  themes: readonly T[],
  defaultThemeId?: string
): void {
  if (!themes.length) {
    throw new Error("themes must contain at least one defined theme");
  }
  const seen = new Set<string>();
  for (const theme of themes) {
    if (seen.has(theme.id)) {
      throw new Error(`Duplicate theme id in themes: ${theme.id}`);
    }
    seen.add(theme.id);
  }
  if (defaultThemeId !== undefined && !seen.has(defaultThemeId)) {
    throw new Error(
      `defaultThemeId "${defaultThemeId}" is not present in themes`
    );
  }
}

/** Initial active id: defaultThemeId when given, otherwise the first theme. */
export function resolveInitialThemeId<T extends { id: string }>(
  themes: readonly T[],
  defaultThemeId?: string
): string {
  validateThemeRegistry(themes, defaultThemeId);
  return defaultThemeId ?? themes[0]!.id;
}

export function findThemeById<T extends { id: string }>(
  themes: readonly T[],
  id: string
): T | undefined {
  return themes.find((theme) => theme.id === id);
}

/** A stored id that no longer exists falls back to the initial id. */
export function resolveStoredThemeId<T extends { id: string }>(
  themes: readonly T[],
  storedThemeId: string | null,
  initialThemeId: string
): string {
  if (storedThemeId === null) return initialThemeId;
  return findThemeById(themes, storedThemeId) === undefined
    ? initialThemeId
    : storedThemeId;
}
