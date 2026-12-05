import assert from "node:assert/strict";
import test from "node:test";
import {
  parseThemeExtensions,
  parseThemePackage,
} from "../dist/project.js";

const contentHash = "a".repeat(64);
const base = { projectId: "ald", version: "1.0.0", contentHash };
const color = { kind: "literal", value: { r: 1, g: 0.5, b: 0, a: 1 } };
const ramp = (step) => `#${step.toString(16).padStart(2, "0").repeat(3)}`;
const extensions = {
  families: [
    {
      name: "brand",
      light: Array.from({ length: 12 }, (value, index) => ramp(index + 1)),
      dark: Array.from({ length: 12 }, (value, index) => ramp(index + 1)),
    },
  ],
};
const packageJson = () => ({
  schemaVersion: 1,
  meta: { name: "my-theme", displayName: "My Theme", description: "Demo" },
  base: { ...base },
  overlay: {
    id: "my-theme",
    base: { ...base },
    overrides: [{ tokenId: "primary", modeId: "light", value: color }],
  },
  extensions: structuredClone(extensions),
  authoring: {
    seeds: { primary: "#FF5532" },
    paletteConfig: { curveGamma: 1 },
  },
});

test("parses a valid package from an object or JSON text", () => {
  const value = packageJson();
  assert.deepEqual(parseThemePackage(value), value);
  assert.deepEqual(parseThemePackage(JSON.stringify(value)), value);
  const minimal = {
    schemaVersion: 1,
    meta: { name: "minimal" },
    base: { ...base },
    overlay: {
      id: "minimal",
      base: { ...base },
      overrides: [],
    },
  };
  assert.deepEqual(parseThemePackage(minimal), minimal);
});

test("rejects names that are not valid npm suffixes", () => {
  for (const name of [
    "My-Theme",
    "my theme",
    "@scope/theme",
    "-leading",
    "trailing-",
    "",
    "x".repeat(215),
  ]) {
    const value = packageJson();
    value.meta.name = name;
    assert.throws(() => parseThemePackage(value), /name/);
  }
});

test("rejects unknown fields and unsupported schema versions", () => {
  const value = packageJson();
  value.extra = true;
  assert.throws(() => parseThemePackage(value), /Unknown field/);
  const meta = packageJson();
  meta.meta.extra = true;
  assert.throws(() => parseThemePackage(meta), /Unknown field/);
  const version = packageJson();
  version.schemaVersion = 2;
  assert.throws(() => parseThemePackage(version), /schema version/);
});

test("base is a reference triple and must match the overlay base", () => {
  const embedded = packageJson();
  embedded.base.project = { schemaVersion: 1 };
  assert.throws(() => parseThemePackage(embedded), /Unknown field/);
  for (const baseValue of [
    { ...base, version: "next" },
    { ...base, contentHash: "abc" },
    { projectId: "", version: "1.0.0", contentHash },
  ]) {
    const value = packageJson();
    value.base = baseValue;
    value.overlay.base = { ...baseValue };
    assert.throws(() => parseThemePackage(value), /version|hash|string/);
  }
  const mismatch = packageJson();
  mismatch.overlay.base.version = "2.0.0";
  assert.throws(() => parseThemePackage(mismatch), /does not match/);
});

test("extensions are structurally validated before materialization", () => {
  const missing = packageJson();
  missing.extensions.families[0].light = missing.extensions.families[0].light.slice(
    0,
    11
  );
  assert.throws(() => parseThemePackage(missing), /12 steps/);
  const invalid = packageJson();
  invalid.extensions.families[0].dark = Array(12).fill("red");
  assert.throws(() => parseThemePackage(invalid), /Invalid color/);
  const duplicate = packageJson();
  duplicate.extensions.families.push(
    structuredClone(duplicate.extensions.families[0])
  );
  assert.throws(() => parseThemePackage(duplicate), /Duplicate/);
  const cssName = packageJson();
  cssName.extensions.families[0].cssName = "brand";
  assert.throws(() => parseThemePackage(cssName), /CSS name/);
  assert.equal(
    parseThemeExtensions(extensions).families[0].name,
    "brand"
  );
});

test("authoring accepts only known fields and string seeds", () => {
  const unknown = packageJson();
  unknown.authoring.extra = true;
  assert.throws(() => parseThemePackage(unknown), /Unknown field/);
  const seed = packageJson();
  seed.authoring.seeds.primary = 1;
  assert.throws(() => parseThemePackage(seed), /Invalid string/);
  const palette = packageJson();
  palette.authoring.paletteConfig = undefined;
  assert.doesNotThrow(() => parseThemePackage(palette));
});