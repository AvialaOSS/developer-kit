import assert from "node:assert/strict";
import test from "node:test";
import {
  createProjectRelease,
  findUpgradeCandidates,
  isCompatibleUpgradeCandidate,
  reviewThemeUpgrade,
  sha256ContentHasher,
} from "../dist/project.js";

const literal = (value) => ({ kind: "literal", value });
const alias = (targetId) => ({ kind: "alias", targetId });
const hash = sha256ContentHasher;
const fixture = () => ({
  schemaVersion: 1,
  id: "base",
  draftRevision: 1,
  collections: [
    {
      id: "c",
      name: "Numbers",
      axis: "none",
      modes: [{ id: "m", name: "Default" }],
      defaultModeId: "m",
    },
  ],
  tokens: [
    {
      id: "a",
      collectionId: "c",
      path: ["a"],
      layer: "foundation",
      type: "number",
      unit: "px",
      valuesByMode: { m: literal(4) },
    },
    {
      id: "b",
      collectionId: "c",
      path: ["b"],
      layer: "foundation",
      type: "number",
      unit: "px",
      valuesByMode: { m: literal(8) },
    },
    {
      id: "component",
      collectionId: "c",
      path: ["component", "gap"],
      layer: "component",
      type: "number",
      unit: "px",
      valuesByMode: { m: alias("b") },
    },
  ],
  cssCompatibility: [],
});
const overlay = (release) => ({
  id: "custom",
  base: {
    projectId: release.projectId,
    version: release.version,
    contentHash: release.contentHash,
  },
  overrides: [{ tokenId: "component", modeId: "m", value: alias("a") }],
});
const candidateIds = (review, tokenId) =>
  (review.candidates[tokenId] ?? []).map((candidate) => candidate.tokenId);

test("candidate filtering keeps only the same type and unit", async () => {
  const from = await createProjectRelease(fixture(), "1.0.0", hash);
  const draft = fixture();
  draft.tokens[0].unit = "rem";
  const to = await createProjectRelease(draft, "2.0.0", hash);
  assert.deepEqual(
    candidateIds(
      {
        candidates: {
          a: findUpgradeCandidates(from.project.tokens[0], to.project),
        },
      },
      "a"
    ),
    ["b", "component"]
  );
  assert.equal(
    isCompatibleUpgradeCandidate(from.project.tokens[0], to.project.tokens[0]),
    false
  );
  assert.equal(
    isCompatibleUpgradeCandidate(from.project.tokens[0], to.project.tokens[1]),
    true
  );
});

test("a removed alias target reports structured conflicts and candidates", async () => {
  const from = await createProjectRelease(fixture(), "1.0.0", hash);
  const draft = fixture();
  draft.tokens = draft.tokens.filter((token) => token.id !== "a");
  const to = await createProjectRelease(draft, "2.0.0", hash);
  const review = reviewThemeUpgrade(overlay(from), from, to);
  assert.equal(review.complete, false);
  assert.deepEqual(
    review.conflicts.map((conflict) => conflict.kind),
    ["alias-missing"]
  );
  assert.deepEqual(review.conflicts[0].affectedOverrides, [
    { tokenId: "component", modeId: "m" },
  ]);
  assert.deepEqual(candidateIds(review, "a"), ["b", "component"]);
  assert.equal(review.unresolved.length, 1);
  const replaced = reviewThemeUpgrade(overlay(from), from, to, {
    tokenReplacements: { a: "b" },
  });
  assert.equal(replaced.complete, true);
  assert.deepEqual(replaced.conflicts, []);
  const dropped = reviewThemeUpgrade(overlay(from), from, to, {
    dropOverrides: [{ tokenId: "component", modeId: "m" }],
  });
  assert.equal(dropped.complete, true);
});

test("an incompatible alias target excludes itself from candidates", async () => {
  const from = await createProjectRelease(fixture(), "1.0.0", hash);
  const draft = fixture();
  draft.tokens[0].unit = "rem";
  const to = await createProjectRelease(draft, "2.0.0", hash);
  const review = reviewThemeUpgrade(overlay(from), from, to);
  assert.deepEqual(
    review.conflicts.map((conflict) => conflict.kind),
    ["alias-incompatible"]
  );
  assert.deepEqual(candidateIds(review, "a"), ["b", "component"]);
  const rejected = reviewThemeUpgrade(overlay(from), from, to, {
    tokenReplacements: { a: "a" },
  });
  assert.equal(rejected.complete, false);
  assert.match(rejected.issues.join("\n"), /Incompatible replacement/);
});

test("missing override modes require an explicit replacement or drop", async () => {
  const from = await createProjectRelease(fixture(), "1.0.0", hash);
  const draft = fixture();
  draft.collections[0].modes = [{ id: "m2", name: "Default" }];
  draft.collections[0].defaultModeId = "m2";
  for (const token of draft.tokens)
    token.valuesByMode = { m2: token.valuesByMode.m };
  const to = await createProjectRelease(draft, "2.0.0", hash);
  const review = reviewThemeUpgrade(overlay(from), from, to);
  assert.deepEqual(
    review.conflicts.map((conflict) => conflict.kind),
    ["mode-missing"]
  );
  assert.equal(review.unresolved.length, 1);
  assert.equal(
    reviewThemeUpgrade(overlay(from), from, to, {
      modeReplacements: { m: "m2" },
    }).complete,
    true
  );
  assert.equal(
    reviewThemeUpgrade(overlay(from), from, to, {
      dropOverrides: [{ tokenId: "component", modeId: "m" }],
    }).complete,
    true
  );
});

test("a changed override token is reported as incompatible", async () => {
  const from = await createProjectRelease(fixture(), "1.0.0", hash);
  const draft = fixture();
  draft.tokens[2].type = "string";
  delete draft.tokens[2].unit;
  draft.tokens[2].valuesByMode = { m: literal("gap") };
  const to = await createProjectRelease(draft, "2.0.0", hash);
  const review = reviewThemeUpgrade(overlay(from), from, to);
  assert.deepEqual(
    review.conflicts.map((conflict) => conflict.kind),
    ["token-incompatible"]
  );
  assert.equal(
    reviewThemeUpgrade(overlay(from), from, to, {
      tokenReplacements: { component: "b" },
    }).complete,
    true
  );
});

test("stale or malformed decisions are reported instead of ignored", async () => {
  const from = await createProjectRelease(fixture(), "1.0.0", hash);
  const draft = fixture();
  draft.tokens = draft.tokens.filter((token) => token.id !== "a");
  const to = await createProjectRelease(draft, "2.0.0", hash);
  const stale = reviewThemeUpgrade(overlay(from), from, to, {
    tokenReplacements: { b: "a" },
  });
  assert.match(stale.issues.join("\n"), /Unused token replacement: b/);
  const unusedMode = reviewThemeUpgrade(overlay(from), from, to, {
    modeReplacements: { unknown: "m" },
  });
  assert.match(unusedMode.issues.join("\n"), /Unused mode replacement/);
  const unknownDrop = reviewThemeUpgrade(overlay(from), from, to, {
    dropOverrides: [{ tokenId: "unknown", modeId: "m" }],
  });
  assert.match(unknownDrop.issues.join("\n"), /Unknown or duplicate/);
  const malformed = reviewThemeUpgrade(overlay(from), from, to, []);
  assert.equal(malformed.complete, false);
  assert.match(malformed.issues.join("\n"), /Invalid decisions/);
});

test("different projects and conflicting immutable releases are rejected", async () => {
  const from = await createProjectRelease(fixture(), "1.0.0", hash);
  const other = fixture();
  other.id = "other";
  const different = await createProjectRelease(other, "2.0.0", hash);
  const review = reviewThemeUpgrade(overlay(from), from, different);
  assert.match(review.issues.join("\n"), /different base project/);
  const conflictingDraft = fixture();
  conflictingDraft.tokens[0].valuesByMode.m = literal(99);
  const conflicting = await createProjectRelease(
    conflictingDraft,
    "1.0.0",
    hash
  );
  const sameVersion = reviewThemeUpgrade(overlay(from), from, conflicting);
  assert.match(sameVersion.issues.join("\n"), /Conflicting immutable release/);
});
