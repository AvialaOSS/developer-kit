import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const compile = (name) =>
  ts.transpileModule(
    readFileSync(new URL(`../src/engine/${name}.ts`, import.meta.url), "utf8"),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ES2022,
      },
    }
  ).outputText;
const url = (value) =>
  `data:text/javascript;base64,${Buffer.from(value).toString("base64")}`;
const projectUrl = url(compile("project"));
const { parseProjectDraft } = await import(projectUrl);
const editUrl = url(
  compile("project-edit").replace('"./project"', JSON.stringify(projectUrl))
);
const { addProjectToken, deleteProjectToken, setProjectTokenValues } =
  await import(editUrl);
const { affectedProjectTokens, diffProjects } = await import(
  url(
    compile("project-diff").replace('"./project"', JSON.stringify(projectUrl))
  )
);

const color = (r, g, b, a = 1) => ({ kind: "literal", value: { r, g, b, a } });
const number = (value) => ({ kind: "literal", value });
const alias = (targetId) => ({ kind: "alias", targetId });

const fixture = () => ({
  schemaVersion: 1,
  id: "project",
  draftRevision: 3,
  collections: [
    {
      id: "color",
      name: "Color",
      axis: "color",
      modes: [
        { id: "light", name: "Light" },
        { id: "dark", name: "Dark" },
      ],
      defaultModeId: "light",
    },
    {
      id: "size",
      name: "Size",
      axis: "none",
      modes: [{ id: "base", name: "Default" }],
      defaultModeId: "base",
    },
  ],
  tokens: [
    {
      id: "base-color",
      collectionId: "color",
      path: ["base", "color"],
      layer: "foundation",
      type: "color",
      valuesByMode: {
        light: color(0.1, 0.1, 0.1),
        dark: color(0.9, 0.9, 0.9),
      },
    },
    {
      id: "base-alpha",
      collectionId: "size",
      path: ["base", "alpha"],
      layer: "foundation",
      type: "number",
      unit: "ratio",
      valuesByMode: { base: number(0.5) },
    },
    {
      id: "surface",
      collectionId: "color",
      path: ["surface"],
      layer: "semantic",
      type: "color",
      valuesByMode: {
        light: {
          kind: "colorWithAlpha",
          color: alias("base-color"),
          alpha: alias("base-alpha"),
        },
        dark: alias("base-color"),
      },
    },
    {
      id: "button-bg",
      collectionId: "color",
      path: ["button", "background"],
      layer: "component",
      type: "color",
      valuesByMode: { light: alias("surface"), dark: alias("surface") },
    },
    {
      id: "gap",
      collectionId: "size",
      path: ["gap"],
      layer: "foundation",
      type: "number",
      unit: "px",
      valuesByMode: { base: number(4) },
    },
    {
      id: "button-gap",
      collectionId: "size",
      path: ["button", "gap"],
      layer: "component",
      type: "number",
      unit: "px",
      valuesByMode: { base: alias("gap") },
    },
  ],
  cssCompatibility: [],
});

const token = (project, id) => project.tokens.find((item) => item.id === id);
const key = (...parts) => JSON.stringify(parts);

test("fixtures satisfy the draft model", () => {
  assert.doesNotThrow(() => parseProjectDraft(JSON.stringify(fixture())));
});

test("value edits apply as one revision and keep nested values private", () => {
  const original = fixture();
  const snapshot = JSON.stringify(original);
  const edited = color(0, 0, 0);
  const next = setProjectTokenValues(original, [
    { tokenId: "base-color", modeId: "light", value: edited },
    { tokenId: "gap", modeId: "base", value: number(8) },
  ]);
  assert.equal(next.draftRevision, original.draftRevision + 1);
  assert.equal(JSON.stringify(original), snapshot);
  assert.deepEqual(token(next, "base-color").valuesByMode.light, edited);
  assert.equal(token(next, "gap").valuesByMode.base.value, 8);
  assert.deepEqual(
    token(next, "base-color").valuesByMode.dark,
    color(0.9, 0.9, 0.9)
  );
  edited.value.r = 1;
  assert.equal(token(next, "base-color").valuesByMode.light.value.r, 0);
  token(next, "base-color").valuesByMode.light.value.r = 0.5;
  assert.equal(token(original, "base-color").valuesByMode.light.value.r, 0.1);
});

test("semantically unchanged edits keep the revision and return a clone", () => {
  const original = fixture();
  const next = setProjectTokenValues(original, [
    {
      tokenId: "button-bg",
      modeId: "light",
      value: { targetId: "surface", kind: "alias" },
    },
    {
      tokenId: "surface",
      modeId: "light",
      value: {
        alpha: alias("base-alpha"),
        kind: "colorWithAlpha",
        color: alias("base-color"),
      },
    },
  ]);
  assert.equal(next.draftRevision, original.draftRevision);
  assert.deepEqual(next, original);
  assert.notEqual(next, original);
  const empty = setProjectTokenValues(original, []);
  assert.deepEqual(empty, original);
  assert.notEqual(empty, original);
});

test("invalid batches fail atomically without touching the input", () => {
  const original = fixture();
  const snapshot = JSON.stringify(original);
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "gap", modeId: "base", value: number(8) },
        { tokenId: "missing", modeId: "base", value: number(1) },
      ]),
    /Token not found/
  );
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "gap", modeId: "missing", value: number(8) },
      ]),
    /Mode not found/
  );
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "gap", modeId: "base", value: number(8) },
        { tokenId: "gap", modeId: "base", value: number(9) },
      ]),
    /Duplicate edit/
  );
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "gap", modeId: "base", value: number(8) },
        { tokenId: "base-color", modeId: "light", value: number(1) },
      ]),
    /literal|type/i
  );
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "gap", modeId: "base", value: alias("base-color") },
      ]),
    /alias-type|Incompatible/i
  );
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "gap", modeId: "base", value: alias("base-alpha") },
      ]),
    /alias-type|Incompatible/i
  );
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "base-color", modeId: "light", value: alias("surface") },
      ]),
    /cycle|resolution/i
  );
  assert.equal(JSON.stringify(original), snapshot);
});

test("drafts may keep missing aliases after a value edit", () => {
  const next = setProjectTokenValues(fixture(), [
    { tokenId: "button-bg", modeId: "light", value: alias("ghost") },
  ]);
  assert.deepEqual(token(next, "button-bg").valuesByMode.light, alias("ghost"));
  assert.equal(next.draftRevision, 4);
});

test("batches validate the final graph instead of rejecting edits in isolation", () => {
  const original = fixture();
  const snapshot = JSON.stringify(original);
  assert.throws(
    () =>
      setProjectTokenValues(original, [
        { tokenId: "base-color", modeId: "dark", value: alias("surface") },
      ]),
    /cycle|resolution/i
  );
  const next = setProjectTokenValues(original, [
    { tokenId: "base-color", modeId: "dark", value: alias("surface") },
    { tokenId: "surface", modeId: "dark", value: color(0.2, 0.2, 0.2) },
  ]);
  assert.equal(next.draftRevision, original.draftRevision + 1);
  assert.equal(JSON.stringify(original), snapshot);
  assert.deepEqual(
    token(next, "base-color").valuesByMode.dark,
    alias("surface")
  );
  assert.deepEqual(
    token(next, "surface").valuesByMode.dark,
    color(0.2, 0.2, 0.2)
  );
  assert.deepEqual(parseProjectDraft(JSON.stringify(next)), next);
});

test("adding a token uses the caller identity and one revision", () => {
  const original = fixture();
  const snapshot = JSON.stringify(original);
  const brand = {
    id: "brand-color",
    collectionId: "color",
    path: ["brand"],
    layer: "foundation",
    type: "color",
    valuesByMode: { light: color(0.2, 0.3, 0.4), dark: color(0.8, 0.7, 0.6) },
  };
  const next = addProjectToken(original, brand);
  assert.equal(next.draftRevision, original.draftRevision + 1);
  assert.equal(JSON.stringify(original), snapshot);
  assert.deepEqual(next.tokens.at(-1), brand);
  brand.valuesByMode.light.value.r = 1;
  assert.equal(next.tokens.at(-1).valuesByMode.light.value.r, 0.2);
});

test("adding a token rejects identities, CSS names and invalid shapes", () => {
  const original = fixture();
  const base = {
    id: "brand-color",
    collectionId: "color",
    path: ["brand"],
    layer: "foundation",
    type: "color",
    valuesByMode: { light: color(0, 0, 0), dark: color(1, 1, 1) },
  };
  assert.throws(
    () => addProjectToken(original, { ...base, id: "gap" }),
    /already exists/
  );
  const deleted = deleteProjectToken(original, "gap");
  assert.throws(
    () =>
      addProjectToken(deleted, {
        ...base,
        id: "gap",
        collectionId: "size",
        path: ["gap"],
        type: "number",
        unit: "px",
        valuesByMode: { base: number(6) },
      }),
    /retired/
  );
  assert.throws(
    () => addProjectToken(original, { ...base, cssName: "--surface" }),
    /CSS name collision/
  );
  const compatible = fixture();
  compatible.cssCompatibility = [{ name: "--legacy", targetId: "surface" }];
  assert.throws(
    () => addProjectToken(compatible, { ...base, cssName: "--legacy" }),
    /CSS name collision/
  );
  assert.throws(
    () => addProjectToken(original, { ...base, collectionId: "missing" }),
    /collection/
  );
  assert.throws(
    () => addProjectToken(original, { ...base, type: "number" }),
    /unit|type/i
  );
  assert.throws(
    () =>
      addProjectToken(original, {
        ...base,
        type: "number",
        unit: "em",
        valuesByMode: { light: number(1), dark: number(2) },
      }),
    /unit/
  );
  assert.throws(
    () => addProjectToken(original, { ...base, unit: "px" }),
    /unit/
  );
  assert.throws(
    () => addProjectToken(original, { ...base, type: "mystery" }),
    /type|Invalid/i
  );
  assert.throws(
    () =>
      addProjectToken(original, {
        ...base,
        valuesByMode: { light: color(0, 0, 0) },
      }),
    /Missing value|mode-value/i
  );
  assert.throws(
    () =>
      addProjectToken(original, {
        ...base,
        valuesByMode: {
          light: color(0, 0, 0),
          dark: color(1, 1, 1),
          extra: color(0, 0, 0),
        },
      }),
    /unknown mode/i
  );
  assert.throws(
    () =>
      addProjectToken(original, {
        ...base,
        valuesByMode: { light: alias("gap"), dark: alias("surface") },
      }),
    /alias-type|Incompatible/i
  );
  assert.throws(
    () => addProjectToken(original, { ...base, path: ["base", "color"] }),
    /Duplicate|path|CSS/i
  );
  const invalid = fixture();
  invalid.tokens[0].valuesByMode.light = { kind: "literal", value: "bad" };
  const snapshot = JSON.stringify(invalid);
  assert.throws(() => addProjectToken(invalid, base), /literal/i);
  assert.equal(JSON.stringify(invalid), snapshot);
});

test("diff ignores revisions, array order and reports one mode-level change", () => {
  assert.deepEqual(diffProjects(fixture(), fixture()), []);
  const reordered = fixture();
  reordered.draftRevision = 99;
  reordered.tokens.reverse();
  reordered.collections.reverse();
  for (const collection of reordered.collections) collection.modes.reverse();
  assert.deepEqual(diffProjects(fixture(), reordered), []);
  const next = fixture();
  token(next, "button-bg").valuesByMode.light = alias("base-color");
  next.draftRevision = 10;
  const changes = diffProjects(fixture(), next);
  assert.deepEqual(changes, [
    {
      key: key("tokens", "button-bg", "valuesByMode", "light"),
      entity: "token",
      entityId: "button-bg",
      field: "valuesByMode",
      status: "changed",
      before: alias("surface"),
      after: alias("base-color"),
      tokenId: "button-bg",
      modeId: "light",
    },
  ]);
});

test("token metadata diffs stay field-scoped; renames are not add/remove pairs", () => {
  const original = fixture();
  const renamed = fixture();
  token(renamed, "base-color").path = ["base", "primary"];
  const changes = diffProjects(original, renamed);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].entity, "token");
  assert.equal(changes[0].entityId, "base-color");
  assert.equal(changes[0].field, "path");
  assert.equal(changes[0].status, "changed");
  assert.deepEqual(changes[0].before, ["base", "color"]);
  assert.deepEqual(changes[0].after, ["base", "primary"]);
  assert.ok(!changes.some((change) => change.status !== "changed"));
  const fixed = fixture();
  token(fixed, "base-color").cssName = "--brand-color";
  const cssChanges = diffProjects(original, fixed);
  assert.equal(cssChanges.length, 1);
  assert.equal(cssChanges[0].field, "cssName");
  assert.equal(cssChanges[0].before, undefined);
  assert.equal(cssChanges[0].after, "--brand-color");
});

test("type and unit changes are reported per field", () => {
  const next = fixture();
  const gap = token(next, "gap");
  gap.type = "string";
  delete gap.unit;
  gap.valuesByMode.base = { kind: "literal", value: "wide" };
  const changes = diffProjects(fixture(), next);
  assert.equal(changes.length, 3);
  const byKey = new Map(changes.map((change) => [change.key, change]));
  assert.equal(byKey.get(key("tokens", "gap", "type")).status, "changed");
  const unit = byKey.get(key("tokens", "gap", "unit"));
  assert.equal(unit.status, "changed");
  assert.equal(unit.before, "px");
  assert.equal(unit.after, undefined);
  const value = byKey.get(key("tokens", "gap", "valuesByMode", "base"));
  assert.equal(value.status, "changed");
  assert.deepEqual(value.after, { kind: "literal", value: "wide" });
});

test("added and removed tokens are one whole-entity change", () => {
  const original = fixture();
  const removed = fixture();
  removed.tokens = removed.tokens.filter((item) => item.id !== "gap");
  const removedChanges = diffProjects(original, removed);
  assert.equal(removedChanges.length, 1);
  assert.equal(removedChanges[0].status, "removed");
  assert.equal(removedChanges[0].field, "");
  assert.equal(removedChanges[0].entityId, "gap");
  assert.deepEqual(removedChanges[0].before, token(original, "gap"));
  removedChanges[0].before.path.push("mutated");
  assert.deepEqual(token(original, "gap").path, ["gap"]);
  const added = fixture();
  const brand = {
    id: "brand",
    collectionId: "size",
    path: ["brand"],
    layer: "foundation",
    type: "number",
    unit: "px",
    valuesByMode: { base: number(2) },
  };
  added.tokens.push(brand);
  const addedChanges = diffProjects(original, added);
  assert.equal(addedChanges.length, 1);
  assert.equal(addedChanges[0].status, "added");
  assert.equal(addedChanges[0].field, "");
  assert.deepEqual(addedChanges[0].after, brand);
});

test("collection, compatibility and tombstone diffs keep stable identities", () => {
  const original = fixture();
  const next = fixture();
  next.collections.find(
    (collection) => collection.id === "color"
  ).modes[0].name = "Bright";
  next.cssCompatibility.push({ name: "--legacy", targetId: "surface" });
  next.tombstones = [
    {
      id: "retired",
      collectionId: "size",
      path: ["retired"],
      type: "number",
      unit: "px",
      cssNames: ["--retired"],
      deletedInRevision: 2,
    },
  ];
  const changes = diffProjects(original, next);
  assert.equal(changes.length, 3);
  const byKey = new Map(changes.map((change) => [change.key, change]));
  const mode = byKey.get(key("collections", "color", "modes", "light"));
  assert.equal(mode.entity, "collection");
  assert.equal(mode.status, "changed");
  assert.equal(mode.modeId, "light");
  assert.deepEqual(mode.before, { id: "light", name: "Light" });
  assert.deepEqual(mode.after, { id: "light", name: "Bright" });
  const compat = byKey.get(key("cssCompatibility", "--legacy"));
  assert.equal(compat.status, "added");
  assert.deepEqual(compat.after, { name: "--legacy", targetId: "surface" });
  const tombstone = byKey.get(key("tombstones", "retired"));
  assert.equal(tombstone.status, "added");
  assert.equal(tombstone.entity, "tombstone");
});

test("compatibility target changes and collection additions are separate entries", () => {
  const original = fixture();
  original.cssCompatibility = [{ name: "--legacy", targetId: "surface" }];
  const next = fixture();
  next.cssCompatibility = [
    { name: "--legacy", targetId: "base-color" },
    { name: "--new", targetId: "gap" },
  ];
  next.collections.push({
    id: "density",
    name: "Density",
    axis: "none",
    modes: [{ id: "standard", name: "Default" }],
    defaultModeId: "standard",
  });
  const changes = diffProjects(original, next);
  assert.equal(changes.length, 3);
  const byKey = new Map(changes.map((change) => [change.key, change]));
  const target = byKey.get(key("cssCompatibility", "--legacy", "targetId"));
  assert.equal(target.status, "changed");
  assert.equal(target.before, "surface");
  assert.equal(target.after, "base-color");
  assert.equal(byKey.get(key("cssCompatibility", "--new")).status, "added");
  const collection = byKey.get(key("collections", "density"));
  assert.equal(collection.status, "added");
  assert.equal(collection.field, "");
});

test("collection, mode, compatibility removals and tombstone fields use stable keys", () => {
  const density = {
    id: "density",
    name: "Density",
    axis: "none",
    modes: [{ id: "standard", name: "Default" }],
    defaultModeId: "standard",
  };
  const retired = {
    id: "retired",
    collectionId: "size",
    path: ["retired"],
    type: "number",
    unit: "px",
    cssNames: ["--retired"],
    deletedInRevision: 1,
  };
  const original = fixture();
  original.collections.push(density);
  original.cssCompatibility = [
    { name: "--legacy", targetId: "surface" },
    { name: "--old", targetId: "gap" },
  ];
  original.tombstones = [retired];
  const next = fixture();
  next.cssCompatibility = [{ name: "--old", targetId: "gap" }];
  next.tombstones = [{ ...retired, path: ["retired", "legacy"], unit: "rem" }];
  next.collections.find((collection) => collection.id === "size").modes = [
    { id: "compact", name: "Compact" },
  ];
  const changes = diffProjects(original, next);
  assert.equal(changes.length, 6);
  const byKey = new Map(changes.map((change) => [change.key, change]));

  const collection = byKey.get(key("collections", "density"));
  assert.equal(collection.status, "removed");
  assert.equal(collection.field, "");
  assert.deepEqual(collection.before, density);
  assert.equal(collection.after, undefined);

  const removedMode = byKey.get(key("collections", "size", "modes", "base"));
  assert.equal(removedMode.status, "removed");
  assert.equal(removedMode.modeId, "base");
  assert.deepEqual(removedMode.before, { id: "base", name: "Default" });
  assert.equal(removedMode.after, undefined);

  const addedMode = byKey.get(key("collections", "size", "modes", "compact"));
  assert.equal(addedMode.status, "added");
  assert.equal(addedMode.modeId, "compact");
  assert.deepEqual(addedMode.after, { id: "compact", name: "Compact" });
  assert.equal(addedMode.before, undefined);

  const compat = byKey.get(key("cssCompatibility", "--legacy"));
  assert.equal(compat.status, "removed");
  assert.deepEqual(compat.before, { name: "--legacy", targetId: "surface" });
  assert.equal(compat.after, undefined);
  assert.equal(byKey.has(key("cssCompatibility", "--old")), false);

  const path = byKey.get(key("tombstones", "retired", "path"));
  assert.equal(path.status, "changed");
  assert.deepEqual(path.before, ["retired"]);
  assert.deepEqual(path.after, ["retired", "legacy"]);

  const unit = byKey.get(key("tombstones", "retired", "unit"));
  assert.equal(unit.status, "changed");
  assert.equal(unit.before, "px");
  assert.equal(unit.after, "rem");

  original.tokens.reverse();
  original.collections.reverse();
  original.cssCompatibility.reverse();
  original.tombstones.reverse();
  for (const item of original.collections) item.modes.reverse();
  next.tokens.reverse();
  next.collections.reverse();
  next.cssCompatibility.reverse();
  next.tombstones.reverse();
  for (const item of next.collections) item.modes.reverse();
  assert.deepEqual(diffProjects(original, next), changes);
});

test("diff rejects foreign identities and stays stable across mirrored ordering", () => {
  assert.throws(
    () => diffProjects(fixture(), { ...fixture(), id: "other" }),
    /different project identities/
  );
  const before = fixture();
  const after = fixture();
  token(after, "base-color").valuesByMode.dark = color(0, 0, 0);
  token(after, "gap").path = ["spacing"];
  const expected = diffProjects(before, after);
  const mirroredBefore = fixture();
  const mirroredAfter = fixture();
  mirroredBefore.tokens.reverse();
  mirroredAfter.tokens.reverse();
  token(mirroredAfter, "base-color").valuesByMode.dark = color(0, 0, 0);
  token(mirroredAfter, "gap").path = ["spacing"];
  assert.deepEqual(diffProjects(mirroredBefore, mirroredAfter), expected);
});

test("impact analysis follows nested aliases across modes", () => {
  const project = fixture();
  assert.deepEqual(affectedProjectTokens(project, ["base-color"]), {
    directTokenIds: ["base-color"],
    dependentTokenIds: ["button-bg", "surface"],
    componentTokenIds: ["button-bg"],
  });
  assert.deepEqual(affectedProjectTokens(project, ["base-alpha"]), {
    directTokenIds: ["base-alpha"],
    dependentTokenIds: ["button-bg", "surface"],
    componentTokenIds: ["button-bg"],
  });
  assert.deepEqual(affectedProjectTokens(project, ["gap"]), {
    directTokenIds: ["gap"],
    dependentTokenIds: ["button-gap"],
    componentTokenIds: ["button-gap"],
  });
  assert.deepEqual(affectedProjectTokens(project, ["button-gap"]), {
    directTokenIds: ["button-gap"],
    dependentTokenIds: [],
    componentTokenIds: ["button-gap"],
  });
  const border = {
    id: "border",
    collectionId: "color",
    path: ["border"],
    layer: "semantic",
    type: "color",
    valuesByMode: { light: color(0, 0, 0), dark: alias("base-color") },
  };
  const buttonBorder = {
    id: "button-border",
    collectionId: "color",
    path: ["button", "border"],
    layer: "component",
    type: "color",
    valuesByMode: { light: alias("border"), dark: alias("border") },
  };
  project.tokens.push(border, buttonBorder);
  assert.deepEqual(affectedProjectTokens(project, ["base-color"]), {
    directTokenIds: ["base-color"],
    dependentTokenIds: ["border", "button-bg", "button-border", "surface"],
    componentTokenIds: ["button-bg", "button-border"],
  });
});

test("impact analysis dedupes, ignores unknown ids and tolerates cycles", () => {
  const project = fixture();
  assert.deepEqual(
    affectedProjectTokens(project, ["surface", "surface", "ghost"]),
    {
      directTokenIds: ["surface"],
      dependentTokenIds: ["button-bg"],
      componentTokenIds: ["button-bg"],
    }
  );
  token(project, "base-color").valuesByMode.light = alias("button-bg");
  assert.deepEqual(affectedProjectTokens(project, ["base-color"]), {
    directTokenIds: ["base-color"],
    dependentTokenIds: ["button-bg", "surface"],
    componentTokenIds: ["button-bg"],
  });
  const beforeDeletion = fixture();
  const afterDeletion = fixture();
  afterDeletion.tokens = afterDeletion.tokens.filter(
    (item) => item.id !== "surface"
  );
  assert.deepEqual(affectedProjectTokens(beforeDeletion, ["surface"]), {
    directTokenIds: ["surface"],
    dependentTokenIds: ["button-bg"],
    componentTokenIds: ["button-bg"],
  });
  assert.deepEqual(affectedProjectTokens(afterDeletion, ["surface"]), {
    directTokenIds: [],
    dependentTokenIds: [],
    componentTokenIds: [],
  });
});
