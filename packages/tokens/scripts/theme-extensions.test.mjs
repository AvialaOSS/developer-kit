import assert from "node:assert/strict";
import test from "node:test";
import {
  clearMaterializeCache,
  createProjectRelease,
  materializeTheme,
  resolveProject,
  sha256ContentHasher,
} from "../dist/project.js";

const hash = sha256ContentHasher;
const literals = (hex) => ({
  kind: "literal",
  value: {
    r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255,
    b: parseInt(hex.slice(5, 7), 16) / 255,
    a: 1,
  },
});
const alias = (targetId) => ({ kind: "alias", targetId });
const fixture = () => ({
  schemaVersion: 1,
  id: "base",
  draftRevision: 1,
  collections: [
    {
      id: "cs",
      name: "colorSystem",
      axis: "color",
      modes: [
        { id: "light", name: "Light" },
        { id: "dark", name: "Dark" },
      ],
      defaultModeId: "light",
    },
    {
      id: "adc",
      name: "Aviala Design Colors",
      axis: "color",
      modes: [
        { id: "light-adc", name: "Light" },
        { id: "dark-adc", name: "Dark" },
      ],
      defaultModeId: "light-adc",
    },
  ],
  tokens: [
    {
      id: "adc-blue-1",
      collectionId: "adc",
      path: ["blue", "blue-1"],
      layer: "foundation",
      type: "color",
      cssName: "--aviala-adc-blue-blue-1",
      valuesByMode: {
        "light-adc": literals("#ffffff"),
        "dark-adc": literals("#000000"),
      },
    },
    {
      id: "public-blue-1",
      collectionId: "cs",
      path: ["blue", "blue-1"],
      layer: "semantic",
      type: "color",
      cssName: "--aviala-blue-blue-1",
      valuesByMode: {
        light: alias("adc-blue-1"),
        dark: alias("adc-blue-1"),
      },
    },
  ],
  cssCompatibility: [],
});
const ramp = (start) =>
  Array.from(
    { length: 12 },
    (value, index) =>
      `#${(start + index).toString(16).padStart(2, "0").repeat(3)}`
  );
const extensions = () => ({
  families: [{ name: "brand", light: ramp(17), dark: ramp(33) }],
});
const overlay = (release) => ({
  id: "custom",
  base: {
    projectId: release.projectId,
    version: release.version,
    contentHash: release.contentHash,
  },
  overrides: [
    { tokenId: "public-blue-1", modeId: "light", value: literals("#ff0000") },
  ],
});

test("extensions add foundation and semantic families without touching base tokens", async () => {
  const release = await createProjectRelease(fixture(), "1.0.0", hash);
  const theme = overlay(release);
  const plain = await materializeTheme(theme, release, hash);
  const extensionSet = extensions();
  const original = structuredClone(extensionSet);
  const extended = await materializeTheme(theme, release, hash, extensionSet);
  assert.deepEqual(extensionSet, original);
  assert.deepEqual(extended.tokens.slice(0, plain.tokens.length), plain.tokens);
  assert.equal(extended.tokens.length, plain.tokens.length + 24);
  assert.equal(extended.draftRevision, plain.draftRevision + 1);
  const foundation = extended.tokens.find(
    (token) => token.id === `${release.projectId}:extension-foundation:brand:1`
  );
  const semantic = extended.tokens.find(
    (token) => token.id === `${release.projectId}:extension-color:brand:1`
  );
  assert.equal(foundation.collectionId, "adc");
  assert.equal(foundation.cssName, "--aviala-adc-brand-brand-1");
  assert.equal(semantic.collectionId, "cs");
  assert.equal(semantic.cssName, "--aviala-brand-brand-1");
  assert.deepEqual(semantic.valuesByMode.light, alias(foundation.id));
  const light = resolveProject(extended, { color: "Light" });
  const dark = resolveProject(extended, { color: "Dark" });
  assert.deepEqual(
    light[semantic.id],
    literals(extensionSet.families[0].light[0]).value
  );
  assert.deepEqual(
    dark[semantic.id],
    literals(extensionSet.families[0].dark[0]).value
  );
});

test("extension family and CSS names cannot collide", async () => {
  const release = await createProjectRelease(fixture(), "1.0.0", hash);
  const theme = overlay(release);
  const family = extensions();
  family.families[0].name = "blue";
  await assert.rejects(
    materializeTheme(theme, release, hash, family),
    /family name collides/
  );
  const cssName = extensions();
  cssName.families[0].cssName = "--aviala-blue-blue";
  await assert.rejects(
    materializeTheme(theme, release, hash, cssName),
    /CSS name collides/
  );
  const publicAndFoundation = extensions();
  publicAndFoundation.families[0].cssName = "--aviala-adc-brand-brand";
  await assert.rejects(
    materializeTheme(theme, release, hash, publicAndFoundation),
    /public and foundation/
  );
  const mutual = extensions();
  mutual.families.push({
    name: "accent",
    cssName: "--aviala-brand-brand",
    light: ramp(49),
    dark: ramp(65),
  });
  await assert.rejects(
    materializeTheme(theme, release, hash, mutual),
    /between families/
  );
  const invalid = extensions();
  invalid.families[0].light = invalid.families[0].light.slice(0, 11);
  await assert.rejects(
    materializeTheme(theme, release, hash, invalid),
    /12 steps/
  );
});

test("materialization cache skips reverification and clears explicitly", async () => {
  const release = await createProjectRelease(fixture(), "1.0.0", hash);
  const theme = overlay(release);
  const extensionSet = extensions();
  let calls = 0;
  const counting = async (value) => {
    calls += 1;
    return hash(value);
  };
  clearMaterializeCache();
  const first = await materializeTheme(theme, release, counting, extensionSet);
  assert.equal(calls, 3);
  const second = await materializeTheme(theme, release, counting, extensionSet);
  assert.equal(calls, 5);
  assert.deepEqual(second, first);
  assert.notStrictEqual(second, first);
  const changed = extensions();
  changed.families[0].light[0] = "#abcdef";
  const third = await materializeTheme(theme, release, counting, changed);
  assert.equal(calls, 8);
  assert.notDeepEqual(third, first);
  clearMaterializeCache();
  await materializeTheme(theme, release, counting, extensionSet);
  assert.equal(calls, 11);
});
