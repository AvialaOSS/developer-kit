import assert from "node:assert/strict";
import test from "node:test";
import {
  PRESET_COLOR_FAMILIES,
  PRESET_COLOR_SEEDS,
  SEMANTIC_RAMP_ANCHOR,
  SEMANTIC_RAMP_AUTHORED_STEPS,
  SEMANTIC_RAMP_FAMILIES,
  generateFamilyRamp,
  generatePresetColorRamp,
  generatePresetRamp,
  generateSemanticRamp,
} from "../dist/project.js";
import { DEFAULT_SEMANTIC_COLORS } from "../dist/index.js";

test("semantic families author twelve steps with anchor index eight", () => {
  for (const family of SEMANTIC_RAMP_FAMILIES) {
    const ramp = generateSemanticRamp(family, "light");
    assert.equal(ramp.kind, "semantic");
    assert.equal(ramp.meta, true);
    assert.equal(ramp.family, family);
    assert.equal(ramp.authoredSteps.length, SEMANTIC_RAMP_AUTHORED_STEPS);
    assert.equal(ramp.authoredSteps.length, 12);
    assert.equal(ramp.steps.length, 12);
    assert.deepEqual(ramp.steps, ramp.authoredSteps);
    assert.equal(new Set(ramp.steps).size, 12);
    assert.equal(ramp.anchorIndex, SEMANTIC_RAMP_ANCHOR);
    assert.equal(ramp.anchorIndex, 8);
    assert.equal(
      ramp.anchorColor.toLowerCase(),
      ramp.authoredSteps[7].toLowerCase()
    );
    assert.equal(
      ramp.anchorColor.toLowerCase(),
      DEFAULT_SEMANTIC_COLORS[family].toLowerCase()
    );
    assert.deepEqual(generateSemanticRamp(family, "light"), ramp);
    const dark = generateSemanticRamp(family, "dark");
    assert.equal(dark.anchorIndex, SEMANTIC_RAMP_ANCHOR);
    assert.notDeepEqual(dark.steps, ramp.steps);
  }
});

test("preset families author twelve steps with anchor index eight", () => {
  for (const family of PRESET_COLOR_FAMILIES) {
    const ramp = generateFamilyRamp(family, "light");
    assert.equal(ramp.kind, "preset");
    assert.equal(ramp.meta, false);
    assert.equal(ramp.authoredSteps.length, 12);
    assert.equal(ramp.steps.length, 12);
    assert.deepEqual(ramp.steps, ramp.authoredSteps);
    assert.equal(ramp.anchorIndex, 8);
    assert.equal(ramp.anchorColor.toUpperCase(), PRESET_COLOR_SEEDS[family]);
    assert.equal(ramp.paletteMeta, undefined);
    assert.deepEqual(generatePresetRamp(family, "light"), ramp);
  }
});

test("preset curve gamma reshapes sides without moving the anchor", () => {
  const base = generatePresetColorRamp("red", "light", "#F53F3F");
  const curved = generatePresetColorRamp("red", "light", "#F53F3F", {
    curveGamma: 1.3,
  });
  assert.equal(curved.length, 12);
  assert.equal(curved[0], base[0]);
  assert.equal(curved[7], base[7]);
  assert.equal(curved[11], base[11]);
  assert.notDeepEqual(curved.slice(1, 7), base.slice(1, 7));
  assert.deepEqual(
    generatePresetRamp("red", "light", { curveGamma: 1.3 }).steps,
    curved
  );
  assert.throws(
    () => generatePresetColorRamp("red", "light", "#F53F3F", { curveGamma: 9 }),
    /gamma/
  );
});

test("only the primary family applies white/black mixing", () => {
  const primary = generateSemanticRamp("primary", "light");
  const mixedPrimary = generateSemanticRamp("primary", "light", {
    mixRatio: 0.2,
  });
  assert.notDeepEqual(mixedPrimary.steps, primary.steps);
  assert.deepEqual(
    mixedPrimary.steps,
    generateSemanticRamp("primary", "light", {
      mixRatio: 0.2,
      mixColor: "#FFFFFF",
    }).steps
  );
  assert.deepEqual(
    generateSemanticRamp("primary", "dark", { mixRatio: 0.2 }).steps,
    generateSemanticRamp("primary", "dark", {
      mixRatio: 0.2,
      mixColor: "#000000",
    }).steps
  );
  const success = generateSemanticRamp("success", "light");
  assert.deepEqual(
    generateSemanticRamp("success", "light", {
      mixRatio: 0.2,
      mixColor: "#123456",
    }).steps,
    success.steps
  );
});

test("colour metadata is exposed for semantic families", () => {
  const ramp = generateSemanticRamp("primary", "light");
  assert.equal(ramp.paletteMeta.anchorIndex, SEMANTIC_RAMP_ANCHOR);
  assert.equal(ramp.paletteMeta.sourceHex, "#ff5532");
  assert.equal(ramp.paletteMeta.seedHex, "#ff5532");
  assert.equal(
    ramp.paletteMeta.baseColor.toLowerCase(),
    ramp.anchorColor.toLowerCase()
  );
  assert.equal(typeof ramp.paletteMeta.darkCalibrated, "boolean");
  assert.equal(typeof ramp.paletteMeta.hueProtectionApplied, "boolean");
  assert.equal(Array.isArray(ramp.paletteMeta.protectHueFamilies), true);
  assert.equal(ramp.paletteMeta.steps.length, 12);
  assert.equal(
    ramp.paletteMeta.steps.filter((step) => step.isAnchor).length,
    1
  );
  assert.equal(ramp.paletteMeta.steps[ramp.anchorIndex - 1].isAnchor, true);
  assert.equal(
    ramp.paletteMeta.steps[ramp.anchorIndex - 1].index,
    ramp.anchorIndex
  );
  assert.equal(typeof ramp.paletteMeta.steps[0].tone, "number");
  assert.equal(typeof ramp.paletteMeta.steps[0].chroma, "number");
  const custom = generateSemanticRamp("primary", "light", {
    seed: "#123456",
  });
  assert.equal(custom.anchorColor.toLowerCase(), "#123456");
  assert.throws(
    () => generateSemanticRamp("primary", "light", { seed: "blue" }),
    /seed/
  );
});

test("ramp generation is deterministic across dispatch paths", () => {
  for (const family of [...SEMANTIC_RAMP_FAMILIES, ...PRESET_COLOR_FAMILIES])
    assert.deepEqual(
      generateFamilyRamp(family, "dark"),
      generateFamilyRamp(family, "dark")
    );
});
