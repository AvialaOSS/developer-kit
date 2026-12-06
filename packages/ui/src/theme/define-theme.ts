import {
  parseThemePackage,
  type ProjectRelease,
  type ThemePackage,
} from "@aviala-design/tokens/project";
import {
  assertThemeBaseCompatible,
  finalizeDefinedTheme,
  resolveThemeIdentity,
} from "./theme-registry";

export interface DefineThemeOptions {
  /** Registry id; defaults to the package meta name. */
  id?: string;
  /** Display name; defaults to the package displayName, then the meta name. */
  name?: string;
  /** A theme package object or its JSON text. */
  package: unknown;
  /** The base release object, including its project snapshot. */
  base: unknown;
}

export type DefinedTheme = Readonly<{
  id: string;
  name: string;
  package: ThemePackage;
  base: ProjectRelease;
}>;

/**
 * Validates a theme package against its declared base release and returns a
 * frozen registry entry. The projectId, version, and contentHash must match.
 */
export function defineTheme(options: DefineThemeOptions): DefinedTheme {
  const themePackage = parseThemePackage(options.package);
  const base = options.base as Partial<ProjectRelease> | null;
  if (
    !base ||
    typeof base !== "object" ||
    Array.isArray(base) ||
    typeof base.projectId !== "string" ||
    typeof base.version !== "string" ||
    typeof base.contentHash !== "string" ||
    !base.project ||
    typeof base.project !== "object" ||
    Array.isArray(base.project)
  ) {
    throw new Error(
      "Invalid base release: expected projectId, version, contentHash and a project snapshot"
    );
  }
  const release = base as ProjectRelease;
  assertThemeBaseCompatible(themePackage, release);
  // Materialization validates the full snapshot and verifies its content hash.
  return finalizeDefinedTheme(
    resolveThemeIdentity(options, themePackage),
    themePackage,
    release
  );
}
