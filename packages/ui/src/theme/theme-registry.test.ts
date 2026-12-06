import { describe, expect, it } from "vitest";
import type { ProjectRelease } from "@aviala-design/tokens/project";
import { defineTheme } from "./define-theme";
import {
  assertThemeBaseCompatible,
  finalizeDefinedTheme,
  findThemeById,
  resolveInitialThemeId,
  resolveStoredThemeId,
  resolveThemeIdentity,
  validateThemeProviderThemeProps,
  validateThemeRegistry,
  type ThemePackageIdentity,
} from "./theme-registry";

const base = {
  projectId: "ald",
  version: "1.0.0",
  contentHash: "a".repeat(64),
};

type ThemePackageOverrides = {
  meta?: Partial<ThemePackageIdentity["meta"]>;
  base?: Partial<ThemePackageIdentity["base"]>;
};

function makeThemePackage(
  overrides: ThemePackageOverrides = {}
): ThemePackageIdentity {
  return {
    meta: { name: "ocean", ...overrides.meta },
    base: { ...base, ...overrides.base },
  };
}

const ocean = { id: "ocean" };
const forest = { id: "forest" };

describe("validateThemeProviderThemeProps", () => {
  it("returns the mode for each supported combination", () => {
    expect(validateThemeProviderThemeProps({})).toBe("none");
    expect(validateThemeProviderThemeProps({ theme: ocean })).toBe("single");
    expect(validateThemeProviderThemeProps({ themes: [ocean, forest] })).toBe(
      "registry"
    );
    expect(validateThemeProviderThemeProps({ project: { id: "ald" } })).toBe(
      "none"
    );
  });

  it("rejects theme combined with themes", () => {
    expect(() =>
      validateThemeProviderThemeProps({ theme: ocean, themes: [ocean] })
    ).toThrow(/either theme or themes/);
  });

  it("rejects theme and themes combined with project", () => {
    const project = { id: "ald" };
    expect(() =>
      validateThemeProviderThemeProps({ theme: ocean, project })
    ).toThrow(/cannot be combined with the project prop/);
    expect(() =>
      validateThemeProviderThemeProps({ themes: [ocean], project })
    ).toThrow(/cannot be combined with the project prop/);
  });
});

describe("validateThemeRegistry", () => {
  it("rejects an empty registry", () => {
    expect(() => validateThemeRegistry([])).toThrow(/at least one/);
  });

  it("rejects duplicate ids", () => {
    expect(() => validateThemeRegistry([ocean, forest, ocean])).toThrow(
      /Duplicate theme id in themes: ocean/
    );
  });

  it("rejects a defaultThemeId missing from the registry", () => {
    expect(() => validateThemeRegistry([ocean, forest], "sunset")).toThrow(
      /defaultThemeId "sunset"/
    );
  });

  it("accepts a valid registry with an included default", () => {
    expect(() =>
      validateThemeRegistry([ocean, forest], "forest")
    ).not.toThrow();
  });
});

describe("resolveInitialThemeId", () => {
  it("prefers defaultThemeId over the first theme", () => {
    expect(resolveInitialThemeId([ocean, forest], "forest")).toBe("forest");
  });

  it("falls back to the first theme without defaultThemeId", () => {
    expect(resolveInitialThemeId([ocean, forest])).toBe("ocean");
  });
});

describe("resolveStoredThemeId", () => {
  it("uses the initial id when nothing is stored", () => {
    expect(resolveStoredThemeId([ocean, forest], null, "ocean")).toBe("ocean");
  });

  it("keeps a stored id that exists in the registry", () => {
    expect(resolveStoredThemeId([ocean, forest], "forest", "ocean")).toBe(
      "forest"
    );
  });

  it("falls back to the initial id when the stored id is stale", () => {
    expect(resolveStoredThemeId([ocean, forest], "sunset", "ocean")).toBe(
      "ocean"
    );
  });
});

describe("findThemeById", () => {
  it("finds the entry and reports unknown ids", () => {
    expect(findThemeById([ocean, forest], "forest")).toBe(forest);
    expect(findThemeById([ocean, forest], "sunset")).toBeUndefined();
  });
});

describe("assertThemeBaseCompatible", () => {
  it("passes when the package targets the exact base release", () => {
    expect(() =>
      assertThemeBaseCompatible(makeThemePackage(), base)
    ).not.toThrow();
  });

  it("throws on a projectId mismatch", () => {
    expect(() =>
      assertThemeBaseCompatible(
        makeThemePackage({ base: { projectId: "other", version: "1.0.0" } }),
        base
      )
    ).toThrow(/targets project "other"/);
  });

  it("throws on a version mismatch", () => {
    expect(() =>
      assertThemeBaseCompatible(
        makeThemePackage({ base: { projectId: "ald", version: "1.1.0" } }),
        base
      )
    ).toThrow(/ald@1\.1\.0 .* base release is ald@1\.0\.0/);
  });
});

describe("defineTheme", () => {
  const release: ProjectRelease = {
    ...base,
    project: {
      schemaVersion: 1,
      id: base.projectId,
      draftRevision: 0,
      collections: [],
      tokens: [],
      cssCompatibility: [],
    },
  };
  const packageJson = JSON.stringify({
    schemaVersion: 1,
    meta: { name: "ocean", displayName: "Ocean" },
    base,
    overlay: { id: "ocean", base, overrides: [] },
  });

  it("accepts JSON targeting the exact supplied release", () => {
    const baseJson: unknown = JSON.parse(JSON.stringify(release));
    const defined = defineTheme({ package: packageJson, base: baseJson });
    expect(defined).toMatchObject({ id: "ocean", name: "Ocean" });
    expect(defined.package.base).toEqual(base);
  });

  it("rejects a base release without a project snapshot synchronously", () => {
    expect(() => defineTheme({ package: packageJson, base })).toThrow(
      /Invalid base release/
    );
  });

  it.each([
    [{ projectId: "other" }, /targets project "ald"/],
    [{ version: "1.1.0" }, /targets ald@1\.0\.0 .* release is ald@1\.1\.0/],
    [{ contentHash: "b".repeat(64) }, /contentHash does not match/],
  ])("rejects a base release with %o synchronously", (mismatch, error) => {
    expect(() =>
      defineTheme({ package: packageJson, base: { ...release, ...mismatch } })
    ).toThrow(error);
  });
});

describe("resolveThemeIdentity", () => {
  it("defaults the id to the package meta name", () => {
    expect(
      resolveThemeIdentity(
        {},
        makeThemePackage({ meta: { displayName: "Ocean" } })
      )
    ).toEqual({
      id: "ocean",
      name: "Ocean",
    });
  });

  it("falls back to the meta name when displayName is absent", () => {
    const themePackage = makeThemePackage({ meta: { name: "ocean" } });
    expect(resolveThemeIdentity({}, themePackage)).toEqual({
      id: "ocean",
      name: "ocean",
    });
  });

  it("prefers explicit id and name", () => {
    expect(
      resolveThemeIdentity({ id: "sea", name: "Deep Sea" }, makeThemePackage())
    ).toEqual({ id: "sea", name: "Deep Sea" });
  });
});

describe("finalizeDefinedTheme", () => {
  it("returns a frozen record carrying the package and base", () => {
    const themePackage = makeThemePackage();
    const release = { ...base, release: true };
    const defined = finalizeDefinedTheme(
      { id: "ocean", name: "Ocean" },
      themePackage,
      release
    );
    expect(defined.id).toBe("ocean");
    expect(defined.name).toBe("Ocean");
    expect(defined.package).toBe(themePackage);
    expect(defined.base).toBe(release);
    expect(Object.isFrozen(defined)).toBe(true);
  });
});
