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
const diffUrl = url(
  compile("project-diff").replace('"./project"', JSON.stringify(projectUrl))
);
const editUrl = url(
  compile("project-edit").replace('"./project"', JSON.stringify(projectUrl))
);
const compatibilityUrl = url(
  compile("project-compatibility")
    .replace('"./project-diff"', JSON.stringify(diffUrl))
    .replace('"./project"', JSON.stringify(projectUrl))
);
const { assessProjectCompatibility } = await import(compatibilityUrl);
const { deleteProjectToken, renameProjectToken } = await import(editUrl);

const color = (r, g, b, a = 1) => ({ kind: "literal", value: { r, g, b, a } });
const number = (value) => ({ kind: "literal", value });
const literal = (value) => ({ kind: "literal", value });
const alias = (targetId) => ({ kind: "alias", targetId });
const clone = (value) => JSON.parse(JSON.stringify(value));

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
const density = (modes) => ({
  id: "density",
  name: "Density",
  axis: "density",
  modes,
  defaultModeId: "standard",
});
const standard = { id: "standard", name: "Default" };
const mobile = { id: "mobile", name: "Mobile Friendly" };
const codes = (report) => report.issues.map((issue) => issue.code);

test("unchanged graphs ignore revisions and ordering", () => {
  const before = fixture();
  const after = clone(before);
  after.draftRevision = 99;
  after.tokens.reverse();
  after.collections.reverse();
  for (const collection of after.collections) collection.modes.reverse();
  assert.deepEqual(assessProjectCompatibility(before, after), {
    projectId: "project",
    changes: [],
    issues: [],
    requiredBump: "none",
    diagnostics: [],
    publishable: true,
    impact: {
      directTokenIds: [],
      dependentTokenIds: [],
      componentTokenIds: [],
    },
  });
});

test("an active token addition is additive and suggests a minor bump", () => {
  const before = fixture();
  const after = clone(before);
  after.tokens.push({
    id: "brand-color",
    collectionId: "color",
    path: ["brand"],
    layer: "foundation",
    type: "color",
    valuesByMode: {
      light: color(0.2, 0.3, 0.4),
      dark: color(0.8, 0.7, 0.6),
    },
  });
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), ["token-added"]);
  assert.equal(report.issues[0].severity, "additive");
  assert.equal(report.issues[0].tokenId, "brand-color");
  assert.equal(report.requiredBump, "minor");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["brand-color"],
    dependentTokenIds: [],
    componentTokenIds: [],
  });
});

test("renames that keep every public CSS name are patch-level", () => {
  const before = fixture();
  const after = renameProjectToken(before, "base-color", ["base", "primary"]);
  assert.deepEqual(after.cssCompatibility, [
    { name: "--base-color", targetId: "base-color" },
  ]);
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), ["token-path-changed"]);
  assert.ok(report.issues.every((issue) => issue.severity === "behavioral"));
  assert.equal(report.requiredBump, "patch");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["base-color"],
    dependentTokenIds: ["button-bg", "surface"],
    componentTokenIds: ["button-bg"],
  });
});

test("dropped or retargeted public CSS names are breaking", () => {
  const renamed = clone(fixture());
  token(renamed, "base-color").path = ["base", "primary"];
  const dropped = assessProjectCompatibility(fixture(), renamed);
  assert.ok(
    dropped.issues.some(
      (issue) =>
        issue.code === "css-name-removed" &&
        issue.severity === "breaking" &&
        issue.tokenId === "base-color" &&
        issue.cssName === "--base-color"
    )
  );
  assert.equal(dropped.requiredBump, "major");
  assert.equal(dropped.publishable, true);

  const before = fixture();
  before.cssCompatibility = [{ name: "--legacy", targetId: "surface" }];
  const after = clone(before);
  after.cssCompatibility = [{ name: "--legacy", targetId: "base-color" }];
  const retargeted = assessProjectCompatibility(before, after);
  assert.deepEqual(
    retargeted.issues.map((issue) => [
      issue.code,
      issue.severity,
      issue.tokenId,
      issue.cssName,
    ]),
    [["css-name-removed", "breaking", "surface", "--legacy"]]
  );
  assert.equal(retargeted.requiredBump, "major");
  assert.equal(retargeted.publishable, true);
  assert.deepEqual(retargeted.impact, {
    directTokenIds: ["base-color", "surface"],
    dependentTokenIds: ["button-bg"],
    componentTokenIds: ["button-bg"],
  });
});

test("same path under a new identity is a removal plus addition, never a rename", () => {
  const before = fixture();
  before.tokens.push({
    id: "legacy",
    collectionId: "size",
    path: ["legacy"],
    layer: "foundation",
    type: "number",
    unit: "px",
    valuesByMode: { base: number(1) },
  });
  const after = clone(before);
  after.tokens = after.tokens.filter((item) => item.id !== "legacy");
  after.tokens.push({
    id: "legacy-2",
    collectionId: "size",
    path: ["legacy"],
    layer: "foundation",
    type: "number",
    unit: "px",
    cssName: "--legacy-2",
    valuesByMode: { base: number(1) },
  });
  after.cssCompatibility = [{ name: "--legacy", targetId: "legacy-2" }];
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), ["token-added", "token-removed"]);
  assert.ok(!codes(report).some((code) => code.includes("rename")));
  assert.equal(report.requiredBump, "major");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["legacy", "legacy-2"],
    dependentTokenIds: [],
    componentTokenIds: [],
  });
});

test("type and unit changes are breaking even when values stay readable", () => {
  const before = fixture();
  const after = clone(before);
  for (const id of ["gap", "button-gap"]) {
    const target = token(after, id);
    target.type = "string";
    delete target.unit;
    target.valuesByMode.base = literal("wide");
  }
  const report = assessProjectCompatibility(before, after);
  const counts = codes(report).reduce(
    (all, code) => ({ ...all, [code]: (all[code] ?? 0) + 1 }),
    {}
  );
  assert.deepEqual(counts, {
    "token-type-changed": 2,
    "token-unit-changed": 2,
    "token-value-changed": 2,
  });
  assert.equal(report.requiredBump, "major");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["button-gap", "gap"],
    dependentTokenIds: [],
    componentTokenIds: ["button-gap"],
  });
});

test("collection moves are breaking for the token identity", () => {
  const before = fixture();
  const after = clone(before);
  const moved = token(after, "gap");
  moved.collectionId = "color";
  moved.valuesByMode = {
    light: number(4),
    dark: number(5),
  };
  const report = assessProjectCompatibility(before, after);
  assert.ok(
    report.issues.some(
      (issue) =>
        issue.code === "token-collection-changed" &&
        issue.severity === "breaking" &&
        issue.tokenId === "gap"
    )
  );
  assert.equal(report.requiredBump, "major");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["gap"],
    dependentTokenIds: ["button-gap"],
    componentTokenIds: ["button-gap"],
  });
});

test("retirements are breaking and impact uses the prior graph", () => {
  const before = fixture();
  const after = deleteProjectToken(before, "surface");
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), ["token-removed"]);
  assert.equal(report.issues[0].severity, "breaking");
  assert.equal(report.requiredBump, "major");
  assert.equal(report.publishable, false);
  assert.equal(report.diagnostics.length, 2);
  assert.ok(
    report.diagnostics.every(
      (diagnostic) => diagnostic.code === "alias-missing"
    )
  );
  assert.deepEqual(report.impact, {
    directTokenIds: ["surface"],
    dependentTokenIds: ["button-bg"],
    componentTokenIds: ["button-bg"],
  });
});

test("tombstone metadata alone never fakes a token deletion", () => {
  const before = fixture();
  before.tombstones = [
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
  const after = clone(before);
  after.tombstones[0].path = ["retired", "legacy"];
  after.tombstones[0].unit = "rem";
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(
    report.changes.map((change) => change.field),
    ["path", "unit"]
  );
  assert.deepEqual(report.issues, []);
  assert.equal(report.requiredBump, "none");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: [],
    dependentTokenIds: [],
    componentTokenIds: [],
  });
});

test("collection additions and removals are additive and breaking", () => {
  const before = fixture();
  before.collections.push(density([standard]));
  const after = clone(before);
  after.collections = after.collections.filter(
    (collection) => collection.id !== "density"
  );
  const removed = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(removed), ["collection-removed"]);
  assert.equal(removed.requiredBump, "major");
  assert.equal(removed.publishable, true);

  const added = assessProjectCompatibility(after, before);
  assert.deepEqual(codes(added), ["collection-added"]);
  assert.equal(added.requiredBump, "minor");
  assert.equal(added.publishable, true);
});

test("mode additions and removals follow collection identities", () => {
  const before = fixture();
  before.collections.push(density([standard]));
  const after = clone(before);
  after.collections
    .find((collection) => collection.id === "density")
    .modes.push(mobile);
  const added = assessProjectCompatibility(before, after);
  assert.deepEqual(
    added.issues.map((issue) => [issue.code, issue.severity, issue.modeId]),
    [["mode-added", "additive", "mobile"]]
  );
  assert.equal(added.requiredBump, "minor");
  assert.equal(added.publishable, true);

  const removed = assessProjectCompatibility(after, before);
  assert.deepEqual(codes(removed), ["mode-removed"]);
  assert.equal(removed.issues[0].severity, "breaking");
  assert.equal(removed.requiredBump, "major");
});

test("mode renames are breaking and include every affected collection token", () => {
  const before = fixture();
  const after = clone(before);
  const collection = after.collections.find((item) => item.id === "color");
  collection.modes = [
    { id: "light", name: "Dark" },
    { id: "dark", name: "Light" },
  ];
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(
    report.issues.map((issue) => [issue.code, issue.modeId]),
    [
      ["mode-renamed", "dark"],
      ["mode-renamed", "light"],
    ]
  );
  assert.equal(report.requiredBump, "major");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["base-color", "button-bg", "surface"],
    dependentTokenIds: [],
    componentTokenIds: ["button-bg"],
  });
});

test("collection name and default mode changes are behavioral", () => {
  const before = fixture();
  const after = clone(before);
  const collection = after.collections.find((item) => item.id === "color");
  collection.name = "Palette";
  collection.defaultModeId = "dark";
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), [
    "collection-default-mode-changed",
    "collection-name-changed",
  ]);
  assert.ok(report.issues.every((issue) => issue.severity === "behavioral"));
  assert.equal(report.requiredBump, "patch");
  assert.equal(report.publishable, true);
});

test("collection axis changes are breaking and reach alias dependents", () => {
  const before = fixture();
  const after = clone(before);
  after.collections.find((collection) => collection.id === "size").axis =
    "density";
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), ["collection-axis-changed"]);
  assert.equal(report.requiredBump, "major");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["base-alpha", "button-gap", "gap"],
    dependentTokenIds: ["button-bg", "surface"],
    componentTokenIds: ["button-bg", "button-gap"],
  });
});

test("value changes propagate through nested aliases and color composition", () => {
  const before = fixture();
  const after = clone(before);
  token(after, "base-color").valuesByMode.light = color(0.2, 0.3, 0.4);
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), ["token-value-changed"]);
  assert.equal(report.requiredBump, "patch");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["base-color"],
    dependentTokenIds: ["button-bg", "surface"],
    componentTokenIds: ["button-bg"],
  });
});

test("added compatibility names are additive and include their target", () => {
  const before = fixture();
  const after = clone(before);
  after.cssCompatibility = [{ name: "--old-surface", targetId: "surface" }];
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(
    report.issues.map((issue) => [
      issue.code,
      issue.severity,
      issue.tokenId,
      issue.cssName,
    ]),
    [["css-compat-added", "additive", "surface", "--old-surface"]]
  );
  assert.equal(report.requiredBump, "minor");
  assert.equal(report.publishable, true);
  assert.deepEqual(report.impact, {
    directTokenIds: ["surface"],
    dependentTokenIds: ["button-bg"],
    componentTokenIds: ["button-bg"],
  });
});

test("missing aliases stay analysable but never publishable", () => {
  const before = fixture();
  const after = clone(before);
  token(after, "button-gap").valuesByMode.base = alias("ghost");
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(codes(report), ["token-value-changed"]);
  assert.equal(report.requiredBump, "patch");
  assert.equal(report.publishable, false);
  assert.ok(
    report.diagnostics.some(
      (diagnostic) =>
        diagnostic.code === "alias-missing" &&
        diagnostic.tokenId === "button-gap"
    )
  );
});

test("CSS collisions stay diagnostics from validateProject", () => {
  const before = fixture();
  const after = clone(before);
  after.cssCompatibility = [{ name: "--surface", targetId: "gap" }];
  const report = assessProjectCompatibility(before, after);
  assert.deepEqual(report.issues, []);
  assert.equal(report.requiredBump, "none");
  assert.equal(report.publishable, false);
  assert.ok(
    report.diagnostics.some(
      (diagnostic) =>
        diagnostic.code === "css-name" &&
        diagnostic.message.includes("--surface")
    )
  );
});

test("foreign project identities and unsupported schemas are rejected", () => {
  assert.throws(
    () => assessProjectCompatibility(fixture(), { ...fixture(), id: "other" }),
    /different project identities/
  );
  assert.throws(
    () =>
      assessProjectCompatibility(fixture(), {
        ...fixture(),
        schemaVersion: 2,
      }),
    /Unsupported project schema version/
  );
});

test("reports are deterministic, JSON-safe and detached from inputs", () => {
  const before = fixture();
  const after = clone(before);
  token(after, "base-color").valuesByMode.light = color(0.2, 0.35, 0.5);
  token(after, "gap").path = ["spacing"];
  const beforeSnapshot = JSON.stringify(before);
  const afterSnapshot = JSON.stringify(after);

  const first = assessProjectCompatibility(before, after);
  const second = assessProjectCompatibility(before, after);
  assert.deepEqual(second, first);
  assert.deepEqual(JSON.parse(JSON.stringify(first)), first);
  assert.equal(JSON.stringify(before), beforeSnapshot);
  assert.equal(JSON.stringify(after), afterSnapshot);

  const reversedBefore = clone(before);
  const reversedAfter = clone(after);
  reversedBefore.tokens.reverse();
  reversedBefore.collections.reverse();
  reversedAfter.tokens.reverse();
  reversedAfter.collections.reverse();
  for (const collection of reversedBefore.collections)
    collection.modes.reverse();
  for (const collection of reversedAfter.collections)
    collection.modes.reverse();
  assert.deepEqual(
    assessProjectCompatibility(reversedBefore, reversedAfter),
    first
  );

  first.changes[0].before.value.r = 9;
  first.issues[0].message = "mutated";
  first.impact.directTokenIds.push("ghost");
  assert.equal(JSON.stringify(before), beforeSnapshot);
  assert.equal(JSON.stringify(after), afterSnapshot);
});
