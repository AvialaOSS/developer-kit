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
const snapshotUrl = url(
  compile("snapshot-adapter").replace('"./project"', JSON.stringify(projectUrl))
);
const hashUrl = url(compile("content-hash"));
const editUrl = url(
  compile("project-edit").replace('"./project"', JSON.stringify(projectUrl))
);
const diffUrl = url(
  compile("project-diff").replace('"./project"', JSON.stringify(projectUrl))
);
const compatibilityUrl = url(
  compile("project-compatibility")
    .replace('"./project-diff"', JSON.stringify(diffUrl))
    .replace('"./project"', JSON.stringify(projectUrl))
);
const proposalUrl = url(
  compile("project-figma-proposal")
    .replace('"./project-edit"', JSON.stringify(editUrl))
    .replace('"./project-compatibility"', JSON.stringify(compatibilityUrl))
    .replace('"./project"', JSON.stringify(projectUrl))
    .replace('"./snapshot-adapter"', JSON.stringify(snapshotUrl))
    .replace('"./content-hash"', JSON.stringify(hashUrl))
);
const { prepareFigmaProposal, acceptFigmaProposal, figmaLedgerKey } =
  await import(proposalUrl);

const SOURCE = "figma-file-1";
const PROJECT_ID = "project-1";
const modeId = (collection, mode) => JSON.stringify([collection, mode]);
const color = (r, g, b, a = 1) => ({ kind: "literal", value: { r, g, b, a } });
const number = (value) => ({ kind: "literal", value });
const clone = (value) => JSON.parse(JSON.stringify(value));
const provenance = {
  fileId: SOURCE,
  captureFingerprint: "a".repeat(64),
  proposalId: "b".repeat(64),
};

const baseProject = () => ({
  schemaVersion: 1,
  id: PROJECT_ID,
  draftRevision: 3,
  collections: [
    {
      id: "engine-color",
      name: "Color",
      axis: "color",
      modes: [
        { id: "engine-light", name: "Light" },
        { id: "engine-dark", name: "Dark" },
      ],
      defaultModeId: "engine-light",
    },
    {
      id: "engine-size",
      name: "Size",
      axis: "none",
      modes: [{ id: "engine-base", name: "Default" }],
      defaultModeId: "engine-base",
    },
  ],
  tokens: [
    {
      id: "engine-color-brand",
      collectionId: "engine-color",
      path: ["brand"],
      layer: "foundation",
      type: "color",
      valuesByMode: {
        "engine-light": color(0.1, 0.1, 0.1),
        "engine-dark": color(0.9, 0.9, 0.9),
      },
    },
    {
      id: "engine-gap",
      collectionId: "engine-size",
      path: ["gap"],
      layer: "foundation",
      type: "number",
      unit: "px",
      valuesByMode: { "engine-base": number(4) },
    },
  ],
  cssCompatibility: [],
});

const baseSnapshot = () => ({
  format: "themebuilder-figma-snapshot",
  version: 1,
  file: SOURCE,
  name: "Theme",
  exportedAt: "2026-01-01T00:00:00.000Z",
  data: {
    collections: [
      {
        id: "c-color",
        name: "Color",
        defaultModeId: "m-light",
        modes: [
          { id: "m-light", name: "Light", sourceId: "s-light" },
          { id: "m-dark", name: "Dark", sourceId: "s-dark" },
        ],
        source: { file: SOURCE, id: "ext-color" },
      },
      {
        id: "c-size",
        name: "Size",
        defaultModeId: "m-base",
        modes: [{ id: "m-base", name: "Default", sourceId: "s-base" }],
        source: { file: SOURCE, id: "ext-size" },
      },
    ],
    variables: [
      {
        id: "v-brand",
        collectionId: "c-color",
        name: "brand",
        type: "COLOR",
        values: {
          "m-light": color(0.1, 0.1, 0.1),
          "m-dark": color(0.9, 0.9, 0.9),
        },
        source: { file: SOURCE, id: "var-brand" },
      },
      {
        id: "v-gap",
        collectionId: "c-size",
        name: "gap",
        type: "FLOAT",
        values: { "m-base": number(4) },
        source: { file: SOURCE, id: "var-gap" },
      },
    ],
  },
});

const baseBindings = () => [
  {
    source: SOURCE,
    kind: "collection",
    externalId: "ext-color",
    engineId: "engine-color",
  },
  {
    source: SOURCE,
    kind: "mode",
    externalId: modeId("ext-color", "s-light"),
    engineId: "engine-light",
  },
  {
    source: SOURCE,
    kind: "mode",
    externalId: modeId("ext-color", "s-dark"),
    engineId: "engine-dark",
  },
  {
    source: SOURCE,
    kind: "collection",
    externalId: "ext-size",
    engineId: "engine-size",
  },
  {
    source: SOURCE,
    kind: "mode",
    externalId: modeId("ext-size", "s-base"),
    engineId: "engine-base",
  },
  {
    source: SOURCE,
    kind: "token",
    externalId: "var-brand",
    engineId: "engine-color-brand",
  },
  {
    source: SOURCE,
    kind: "token",
    externalId: "var-gap",
    engineId: "engine-gap",
  },
];

const baseImportConfig = () => ({
  rules: {
    "ext-color": { axis: "color", layer: "foundation", css: "path" },
    "ext-size": { axis: "none", layer: "foundation", css: "path" },
  },
});

const ledgerKey = (externalId, field, modeExternalId) =>
  figmaLedgerKey(SOURCE, "token", externalId, field, modeExternalId);

function confirmTokens(snapshot) {
  const entries = {};
  for (const variable of snapshot.data.variables) {
    const collection = snapshot.data.collections.find(
      (item) => item.id === variable.collectionId
    );
    const externalId = variable.source.id;
    entries[ledgerKey(externalId, "presence")] = {
      state: "present",
      by: provenance,
    };
    entries[ledgerKey(externalId, "name")] = {
      state: "present",
      by: provenance,
      value: variable.name,
    };
    for (const [internalModeId, value] of Object.entries(variable.values)) {
      const mode = collection.modes.find((item) => item.id === internalModeId);
      entries[
        ledgerKey(
          externalId,
          "value",
          modeId(collection.source.id, mode.sourceId)
        )
      ] = {
        state: "present",
        by: provenance,
        value: clone(value),
      };
    }
  }
  return {
    schemaVersion: 1,
    projectId: PROJECT_ID,
    source: SOURCE,
    revision: 1,
    entries,
  };
}

function scenario(options = {}) {
  const snapshot = options.snapshot ?? baseSnapshot();
  return {
    project: options.project ?? baseProject(),
    sourceDoc: {
      schemaVersion: 1,
      projectId: PROJECT_ID,
      source: SOURCE,
      bindings: options.bindings ?? baseBindings(),
    },
    ledger: options.ledger ?? confirmTokens(snapshot),
    capture: {
      fileId: SOURCE,
      capturedAt: "2026-01-01T00:00:00.000Z",
      snapshot,
    },
    importConfig: options.importConfig ?? baseImportConfig(),
  };
}

const reportOf = async (options) =>
  (await prepareFigmaProposal(scenario(options))).report;

test("a clean baseline is equivalent everywhere and proposal IDs are deterministic", async () => {
  const first = await reportOf();
  assert.match(first.proposalId, /^[a-f0-9]{64}$/);
  assert.equal(first.items.length, 5);
  assert.ok(first.items.every((item) => item.status === "equivalent"));
  assert.deepEqual(first.summary, {
    incoming: 0,
    equivalent: 5,
    conflict: 0,
    unset: 0,
    unsupported: 0,
    blocked: 0,
    "read-only": 0,
  });
  const second = await reportOf();
  assert.deepEqual(second, first);
  assert.equal(second.proposalId, first.proposalId);
});

test("a confirmed name and value change produce two incoming items", async () => {
  const snapshot = baseSnapshot();
  const ledger = confirmTokens(snapshot);
  snapshot.data.variables[0].name = "brand-2";
  snapshot.data.variables[0].values["m-light"] = color(0.2, 0.2, 0.2);
  const report = await reportOf({ snapshot, ledger });
  assert.equal(report.summary.incoming, 2);
  assert.deepEqual(
    report.items
      .filter(
        (item) => item.externalId === "var-brand" && item.status === "incoming"
      )
      .map((item) => [item.field, item.modeExternalId ?? null]),
    [
      ["name", null],
      ["value", modeId("ext-color", "s-light")],
    ]
  );
});

test("a local-only edit is not proposed while a remote change stays incoming", async () => {
  const changed = baseSnapshot();
  const changedLedger = confirmTokens(changed);
  changed.data.variables[0].name = "brand-remote";
  const incoming = await reportOf({ snapshot: changed, ledger: changedLedger });
  assert.equal(
    incoming.items.find(
      (item) => item.externalId === "var-brand" && item.field === "name"
    ).status,
    "incoming"
  );

  const project = baseProject();
  project.tokens[0].path = ["brand-local"];
  const local = await reportOf({ project });
  assert.equal(
    local.items.filter(
      (item) => item.externalId === "var-brand" && item.field === "name"
    ).length,
    0
  );
});

test("three divergent name versions become a conflict with all three values", async () => {
  const snapshot = baseSnapshot();
  const ledger = confirmTokens(snapshot);
  snapshot.data.variables[0].name = "brand-remote";
  const project = baseProject();
  project.tokens[0].path = ["brand-local"];
  const report = await reportOf({ snapshot, ledger, project });
  const item = report.items.find(
    (candidate) =>
      candidate.externalId === "var-brand" && candidate.field === "name"
  );
  assert.equal(item.status, "conflict");
  assert.equal(item.confirmed, "brand");
  assert.equal(item.local, "brand-local");
  assert.equal(item.remote, "brand-remote");
});

test("an empty ledger leaves presence, name and value unset", async () => {
  const ledger = {
    schemaVersion: 1,
    projectId: PROJECT_ID,
    source: SOURCE,
    revision: 0,
    entries: {},
  };
  const report = await reportOf({ ledger });
  assert.equal(report.summary.unset, 7);
  assert.deepEqual(
    new Set(report.items.map((item) => item.field)),
    new Set(["presence", "name", "value"])
  );
});

test("a confirmed token missing from the capture proposes only its presence", async () => {
  const snapshot = baseSnapshot();
  const ledger = confirmTokens(snapshot);
  snapshot.data.variables = snapshot.data.variables.filter(
    (variable) => variable.id !== "v-gap"
  );
  const project = baseProject();
  project.tokens.push({
    id: "private",
    collectionId: "engine-size",
    path: ["private"],
    layer: "foundation",
    type: "number",
    unit: "px",
    valuesByMode: { "engine-base": number(1) },
  });
  const report = await reportOf({ snapshot, ledger, project });
  const gapItems = report.items.filter((item) => item.tokenId === "engine-gap");
  assert.equal(gapItems.length, 1);
  assert.equal(gapItems[0].kind, "bound-presence");
  assert.equal(gapItems[0].status, "incoming");
  assert.equal(gapItems[0].collectionExternalId, "ext-size");
  assert.ok(gapItems[0].reasons.includes("structure-not-applied-in-slice"));
  assert.ok(!report.items.some((item) => item.tokenId === "private"));
});

test("non-empty metadata is unsupported without suppressing value items", async () => {
  const snapshot = baseSnapshot();
  snapshot.data.variables[0].metadata = { note: "brand" };
  const report = await reportOf({ snapshot });
  const metadata = report.items.find((item) => item.kind === "metadata");
  assert.equal(metadata.status, "unsupported");
  assert.deepEqual(metadata.reasons, ["metadata-not-confirmed"]);
  assert.deepEqual(metadata.remote, { note: "brand" });
  assert.equal(
    report.items.filter(
      (item) => item.externalId === "var-brand" && item.field === "value"
    ).length,
    2
  );
});

test("a read-only binding yields a single read-only item", async () => {
  const bindings = baseBindings();
  bindings.find(
    (binding) => binding.kind === "token" && binding.externalId === "var-brand"
  ).readOnly = true;
  const report = await reportOf({ bindings });
  const brandItems = report.items.filter(
    (item) => item.tokenId === "engine-color-brand"
  );
  assert.equal(brandItems.length, 1);
  assert.equal(brandItems[0].status, "read-only");
});

test("an alias without an active source binding is blocked, never flattened", async () => {
  const snapshot = baseSnapshot();
  snapshot.data.variables.push({
    id: "v-orphan",
    collectionId: "c-color",
    name: "orphan",
    type: "COLOR",
    values: {
      "m-light": color(0.5, 0.5, 0.5),
      "m-dark": color(0.6, 0.6, 0.6),
    },
    source: { file: SOURCE, id: "var-orphan" },
  });
  snapshot.data.variables[0].values["m-light"] = {
    kind: "alias",
    target: "v-orphan",
  };
  const report = await reportOf({ snapshot });
  const light = report.items.find(
    (item) =>
      item.externalId === "var-brand" &&
      item.modeExternalId === modeId("ext-color", "s-light")
  );
  assert.equal(light.status, "blocked");
  assert.ok(light.reasons.includes("unbound-alias-target"));
  const dark = report.items.find(
    (item) =>
      item.externalId === "var-brand" &&
      item.modeExternalId === modeId("ext-color", "s-dark")
  );
  assert.equal(dark.status, "equivalent");
});

test("rem values honor remPixels, and a missing numeric unit blocks instead of throwing", async () => {
  const project = baseProject();
  const gap = project.tokens.find((token) => token.id === "engine-gap");
  gap.unit = "rem";
  gap.valuesByMode["engine-base"] = number(0.25);
  const remReport = await reportOf({
    project,
    importConfig: { ...baseImportConfig(), remPixels: 16 },
  });
  const remItem = remReport.items.find(
    (item) => item.externalId === "var-gap" && item.field === "value"
  );
  assert.equal(remItem.status, "equivalent");

  const blockedProject = baseProject();
  delete blockedProject.tokens.find((token) => token.id === "engine-gap").unit;
  const blockedReport = await reportOf({ project: blockedProject });
  const blocked = blockedReport.items.find(
    (item) => item.externalId === "var-gap" && item.field === "value"
  );
  assert.equal(blocked.status, "blocked");
  assert.match(blocked.reasons[0], /unit/i);
});

test("invalid captures are rejected with stable messages", async () => {
  const mutate = (change) => {
    const snapshot = baseSnapshot();
    change(snapshot);
    return scenario({ snapshot, ledger: confirmTokens(baseSnapshot()) });
  };
  await assert.rejects(
    prepareFigmaProposal(
      mutate((snapshot) =>
        snapshot.data.variables.push(clone(snapshot.data.variables[0]))
      )
    ),
    /duplicate variable identity/
  );
  await assert.rejects(
    prepareFigmaProposal(
      mutate((snapshot) => {
        delete snapshot.data.collections[0].modes[0].sourceId;
      })
    ),
    /mode source ID is required/
  );
  await assert.rejects(
    prepareFigmaProposal(
      mutate((snapshot) => {
        snapshot.file = "other-file";
      })
    ),
    /snapshot file mismatch/
  );
  await assert.rejects(
    prepareFigmaProposal(
      mutate((snapshot) => {
        snapshot.data.variables[0].values["m-light"] = {
          kind: "literal",
          value: Infinity,
        };
      })
    ),
    /non-finite/
  );
});

test("inputs stay untouched, own __proto__ keys survive and reports are frozen", async () => {
  const snapshot = baseSnapshot();
  snapshot.data.variables[0].metadata = JSON.parse(
    '{"__proto__":{"polluted":true},"note":"x"}'
  );
  const data = scenario({ snapshot });
  const captureBefore = JSON.stringify(data.capture);
  const projectBefore = JSON.stringify(data.project);
  const sourceBefore = JSON.stringify(data.sourceDoc);
  const ledgerBefore = JSON.stringify(data.ledger);

  const prepared = await prepareFigmaProposal(data);
  assert.equal(JSON.stringify(data.capture), captureBefore);
  assert.equal(JSON.stringify(data.project), projectBefore);
  assert.equal(JSON.stringify(data.sourceDoc), sourceBefore);
  assert.equal(JSON.stringify(data.ledger), ledgerBefore);
  assert.equal(Object.prototype.polluted, undefined);

  const metadata = prepared.report.items.find(
    (item) => item.kind === "metadata" && item.externalId === "var-brand"
  );
  assert.ok(Object.hasOwn(metadata.remote, "__proto__"));
  assert.ok(Object.isFrozen(metadata.remote));

  const value = prepared.report.items.find(
    (item) => item.externalId === "var-brand" && item.field === "value"
  );
  assert.ok(Object.isFrozen(value.local));

  assert.ok(Object.isFrozen(prepared.report));
  assert.ok(Object.isFrozen(prepared.report.items));
  assert.ok(Object.isFrozen(prepared.report.summary));
  assert.ok(prepared.report.items.every((item) => Object.isFrozen(item)));

  const plainSnapshot = baseSnapshot();
  plainSnapshot.data.variables[0].metadata = { note: "x" };
  const plain = await reportOf({ snapshot: plainSnapshot });
  assert.notEqual(plain.captureFingerprint, prepared.report.captureFingerprint);
});

test("unbound source variables produce no items and never touch the project", async () => {
  const snapshot = baseSnapshot();
  snapshot.data.variables.push({
    id: "v-extra",
    collectionId: "c-size",
    name: "extra",
    type: "COLOR",
    values: { "m-base": color(0.3, 0.3, 0.3) },
    source: { file: SOURCE, id: "var-extra" },
  });
  const data = scenario({ snapshot });
  const projectBefore = JSON.stringify(data.project);
  const report = (await prepareFigmaProposal(data)).report;
  assert.ok(!report.items.some((item) => item.externalId === "var-extra"));
  assert.equal(JSON.stringify(data.project), projectBefore);
});

const brandNameKey = ledgerKey("var-brand", "name");
const brandLightKey = ledgerKey(
  "var-brand",
  "value",
  modeId("ext-color", "s-light")
);
const brandDarkKey = ledgerKey(
  "var-brand",
  "value",
  modeId("ext-color", "s-dark")
);
const brandPresenceKey = ledgerKey("var-brand", "presence");
const brandToken = (project) =>
  project.tokens.find((token) => token.id === "engine-color-brand");

test("accepting only a value leaves the confirmed name and CSS names alone", async () => {
  const snapshot = baseSnapshot();
  const ledger = confirmTokens(snapshot);
  snapshot.data.variables[0].name = "brand-remote";
  snapshot.data.variables[0].values["m-light"] = color(0.2, 0.2, 0.2);
  const data = scenario({ snapshot, ledger });
  const preparation = await prepareFigmaProposal(data);
  const result = await acceptFigmaProposal(preparation, data, {
    acceptKeys: [brandLightKey],
  });
  const brand = brandToken(result.project);
  assert.deepEqual(brand.path, ["brand"]);
  assert.deepEqual(brand.valuesByMode["engine-light"], color(0.2, 0.2, 0.2));
  assert.equal(result.project.draftRevision, 4);
  assert.deepEqual(result.project.cssCompatibility, []);
  assert.equal(result.ledger.entries[brandNameKey].value, "brand");
  assert.equal(result.ledger.revision, 2);
  assert.deepEqual(result.applied, [brandLightKey]);
  assert.deepEqual(result.retained, []);
});

test("a conflict resigning to local leaves project and ledger untouched", async () => {
  const snapshot = baseSnapshot();
  const ledger = confirmTokens(snapshot);
  snapshot.data.variables[0].name = "brand-remote";
  const project = baseProject();
  project.tokens[0].path = ["brand-local"];
  const data = scenario({ snapshot, ledger, project });
  const preparation = await prepareFigmaProposal(data);
  const result = await acceptFigmaProposal(preparation, data, {
    acceptKeys: [brandNameKey],
    conflicts: { [brandNameKey]: "local" },
  });
  assert.deepEqual(result.project, data.project);
  assert.deepEqual(result.ledger, data.ledger);
  assert.deepEqual(result.retained, [brandNameKey]);
  assert.deepEqual(result.applied, []);

  const again = await prepareFigmaProposal(
    scenario({ snapshot, ledger: result.ledger, project: result.project })
  );
  const item = again.report.items.find(
    (candidate) => candidate.key === brandNameKey
  );
  assert.equal(item.status, "conflict");
  assert.equal(item.confirmed, "brand");
  assert.equal(item.local, "brand-local");
  assert.equal(item.remote, "brand-remote");
});

test("a conflict choosing incoming renames, records the old CSS name and confirms the ledger", async () => {
  const snapshot = baseSnapshot();
  const ledger = confirmTokens(snapshot);
  snapshot.data.variables[0].name = "brand-remote";
  const project = baseProject();
  project.tokens[0].path = ["brand-local"];
  const data = scenario({ snapshot, ledger, project });
  const preparation = await prepareFigmaProposal(data);
  const result = await acceptFigmaProposal(preparation, data, {
    acceptKeys: [brandNameKey],
    conflicts: { [brandNameKey]: "incoming" },
  });
  assert.deepEqual(brandToken(result.project).path, ["brand-remote"]);
  assert.deepEqual(result.project.cssCompatibility, [
    { name: "--brand-local", targetId: "engine-color-brand" },
  ]);
  assert.equal(result.ledger.entries[brandNameKey].value, "brand-remote");
  assert.equal(result.ledger.revision, 2);
  assert.deepEqual(result.applied, [brandNameKey]);

  const again = await prepareFigmaProposal(
    scenario({ snapshot, ledger: result.ledger, project: result.project })
  );
  assert.equal(
    again.report.items.find((item) => item.key === brandNameKey).status,
    "equivalent"
  );
});

test("accepting one mode value leaves the other mode unconfirmed and unchanged", async () => {
  const snapshot = baseSnapshot();
  const ledger = confirmTokens(snapshot);
  snapshot.data.variables[0].values["m-light"] = color(0.2, 0.2, 0.2);
  snapshot.data.variables[0].values["m-dark"] = color(0.8, 0.8, 0.8);
  const data = scenario({ snapshot, ledger });
  const preparation = await prepareFigmaProposal(data);
  const result = await acceptFigmaProposal(preparation, data, {
    acceptKeys: [brandLightKey],
  });
  const brand = brandToken(result.project);
  assert.deepEqual(brand.valuesByMode["engine-light"], color(0.2, 0.2, 0.2));
  assert.deepEqual(brand.valuesByMode["engine-dark"], color(0.9, 0.9, 0.9));
  assert.deepEqual(
    result.ledger.entries[brandLightKey].value,
    color(0.2, 0.2, 0.2)
  );
  assert.deepEqual(
    result.ledger.entries[brandDarkKey].value,
    color(0.9, 0.9, 0.9)
  );
  assert.equal(result.ledger.revision, 2);

  const again = await prepareFigmaProposal(
    scenario({ snapshot, ledger: result.ledger, project: result.project })
  );
  const light = again.report.items.find((item) => item.key === brandLightKey);
  const dark = again.report.items.find((item) => item.key === brandDarkKey);
  assert.equal(light.status, "equivalent");
  assert.equal(dark.status, "incoming");
});

test("accepting an equivalent field advances the ledger once and then stays idempotent", async () => {
  const data = scenario();
  const preparation = await prepareFigmaProposal(data);
  const first = await acceptFigmaProposal(preparation, data, {
    acceptKeys: [brandNameKey],
  });
  assert.equal(first.ledger.revision, 2);
  assert.equal(first.project.draftRevision, 3);

  const secondData = scenario({ project: first.project, ledger: first.ledger });
  const secondPreparation = await prepareFigmaProposal(secondData);
  const second = await acceptFigmaProposal(secondPreparation, secondData, {
    acceptKeys: [brandNameKey],
  });
  assert.equal(second.ledger.revision, 2);
  assert.equal(second.project.draftRevision, 3);
  assert.deepEqual(second.applied, []);
});

test("accepting an unset presence writes the ledger only", async () => {
  const data = scenario();
  delete data.ledger.entries[brandPresenceKey];
  const preparation = await prepareFigmaProposal(data);
  assert.equal(
    preparation.report.items.find((item) => item.key === brandPresenceKey)
      .status,
    "unset"
  );
  const result = await acceptFigmaProposal(preparation, data, {
    acceptKeys: [brandPresenceKey],
  });
  assert.deepEqual(result.project, data.project);
  assert.equal(result.ledger.entries[brandPresenceKey].state, "present");
  assert.ok(!Object.hasOwn(result.ledger.entries[brandPresenceKey], "value"));
  assert.equal(result.ledger.revision, 2);
  assert.deepEqual(result.applied, [brandPresenceKey]);
});

test("blocked fixtures expose local-value-missing and confirmed-value-unavailable", async () => {
  const project = baseProject();
  delete project.tokens[0].valuesByMode["engine-light"];
  const missingLocal = await reportOf({ project });
  const localItem = missingLocal.items.find(
    (item) => item.key === brandLightKey
  );
  assert.equal(localItem.status, "blocked");
  assert.deepEqual(localItem.reasons, ["local-value-missing"]);

  const ledger = confirmTokens(baseSnapshot());
  ledger.entries[brandLightKey] = {
    state: "present",
    by: provenance,
    value: { kind: "literal", value: 5 },
  };
  const unavailable = await reportOf({ ledger });
  const confirmedItem = unavailable.items.find(
    (item) => item.key === brandLightKey
  );
  assert.equal(confirmedItem.status, "blocked");
  assert.deepEqual(confirmedItem.reasons, ["confirmed-value-unavailable"]);
});

test("invalid accept selections throw before producing any result", async () => {
  const data = scenario();
  const preparation = await prepareFigmaProposal(data);
  const accept = (choices, authoritative = data) =>
    acceptFigmaProposal(preparation, authoritative, choices);

  await assert.rejects(accept({ acceptKeys: [] }), /Accept keys are required/);
  await assert.rejects(
    accept({ acceptKeys: [brandNameKey, brandNameKey] }),
    /Duplicate accept key/
  );
  await assert.rejects(accept({ acceptKeys: ["nope"] }), /Unknown accept key/);

  const metadataSnapshot = baseSnapshot();
  metadataSnapshot.data.variables[0].metadata = { note: "brand" };
  const metadataData = scenario({ snapshot: metadataSnapshot });
  const metadataPreparation = await prepareFigmaProposal(metadataData);
  const metadataKey = JSON.stringify([
    SOURCE,
    "metadata",
    "token",
    "var-brand",
  ]);
  await assert.rejects(
    acceptFigmaProposal(metadataPreparation, metadataData, {
      acceptKeys: [metadataKey],
    }),
    /Item cannot be accepted/
  );

  const structureProject = baseProject();
  structureProject.collections
    .find((collection) => collection.id === "engine-size")
    .modes.push({ id: "engine-ghost", name: "Ghost" });
  const structureData = scenario({
    project: structureProject,
    bindings: [
      ...baseBindings(),
      {
        source: SOURCE,
        kind: "mode",
        externalId: modeId("ext-size", "s-ghost"),
        engineId: "engine-ghost",
      },
    ],
  });
  const structurePreparation = await prepareFigmaProposal(structureData);
  const structureKey = structurePreparation.report.items.find(
    (item) => item.kind === "structure"
  ).key;
  await assert.rejects(
    acceptFigmaProposal(structurePreparation, structureData, {
      acceptKeys: [structureKey],
    }),
    /Item cannot be accepted/
  );

  const aliasSnapshot = baseSnapshot();
  aliasSnapshot.data.variables.push({
    id: "v-orphan",
    collectionId: "c-color",
    name: "orphan",
    type: "COLOR",
    values: {
      "m-light": color(0.5, 0.5, 0.5),
      "m-dark": color(0.6, 0.6, 0.6),
    },
    source: { file: SOURCE, id: "var-orphan" },
  });
  aliasSnapshot.data.variables[0].values["m-light"] = {
    kind: "alias",
    target: "v-orphan",
  };
  const aliasData = scenario({ snapshot: aliasSnapshot });
  const aliasPreparation = await prepareFigmaProposal(aliasData);
  await assert.rejects(
    acceptFigmaProposal(aliasPreparation, aliasData, {
      acceptKeys: [brandLightKey],
    }),
    /Item cannot be accepted/
  );

  const conflictSnapshot = baseSnapshot();
  const conflictLedger = confirmTokens(conflictSnapshot);
  conflictSnapshot.data.variables[0].name = "brand-remote";
  const conflictProject = baseProject();
  conflictProject.tokens[0].path = ["brand-local"];
  const conflictData = scenario({
    snapshot: conflictSnapshot,
    ledger: conflictLedger,
    project: conflictProject,
  });
  const conflictPreparation = await prepareFigmaProposal(conflictData);
  await assert.rejects(
    acceptFigmaProposal(conflictPreparation, conflictData, {
      acceptKeys: [brandNameKey],
    }),
    /Conflict decision required/
  );
  await assert.rejects(
    acceptFigmaProposal(conflictPreparation, conflictData, {
      acceptKeys: [brandNameKey],
      conflicts: { "unknown-key": "local" },
    }),
    /Unknown conflict key/
  );
  await assert.rejects(
    acceptFigmaProposal(conflictPreparation, conflictData, {
      acceptKeys: [brandNameKey],
      conflicts: { [brandNameKey]: "later" },
    }),
    /Invalid conflict decision/
  );
  const baselinePreparation = await prepareFigmaProposal(scenario());
  await assert.rejects(
    acceptFigmaProposal(baselinePreparation, scenario(), {
      acceptKeys: [brandNameKey],
      conflicts: { [brandNameKey]: "local" },
    }),
    /Conflict decision is not allowed/
  );
});

test("accepting against stale authoritative state throws", async () => {
  const data = scenario();
  const preparation = await prepareFigmaProposal(data);
  const accept = (authoritative) =>
    acceptFigmaProposal(preparation, authoritative, {
      acceptKeys: [brandNameKey],
    });
  const base = () => ({
    project: data.project,
    sourceDoc: data.sourceDoc,
    ledger: data.ledger,
    importConfig: data.importConfig,
  });

  const changedProject = clone(data.project);
  changedProject.tokens[0].path = ["brand-changed"];
  await assert.rejects(accept({ ...base(), project: changedProject }), {
    message: /Proposal is stale: projectContentHash/,
  });

  const revisedProject = clone(data.project);
  revisedProject.draftRevision += 1;
  await assert.rejects(accept({ ...base(), project: revisedProject }), {
    message: /Proposal is stale: projectContentHash/,
  });

  await assert.rejects(
    accept({ ...base(), ledger: { ...data.ledger, revision: 2 } }),
    { message: /Proposal is stale: ledgerRevision/ }
  );

  const changedEntries = clone(data.ledger);
  changedEntries.entries[brandNameKey] = {
    state: "present",
    by: provenance,
    value: "other",
  };
  await assert.rejects(accept({ ...base(), ledger: changedEntries }), {
    message: /Proposal is stale: ledgerFingerprint/,
  });

  const changedBindings = [
    ...data.sourceDoc.bindings,
    {
      source: SOURCE,
      kind: "collection",
      externalId: "ext-other",
      engineId: "engine-other",
      retired: true,
    },
  ];
  await assert.rejects(
    accept({
      ...base(),
      sourceDoc: { ...data.sourceDoc, bindings: changedBindings },
    }),
    { message: /Proposal is stale: bindingsFingerprint/ }
  );

  const changedSnapshot = baseSnapshot();
  changedSnapshot.data.variables[0].name = "brand-changed";
  await assert.rejects(
    accept({
      ...base(),
      capture: { ...data.capture, snapshot: changedSnapshot },
    }),
    { message: /Proposal is stale: captureFingerprint/ }
  );

  await assert.rejects(
    accept({
      ...base(),
      importConfig: { ...data.importConfig, remPixels: 16 },
    }),
    { message: /Proposal is stale: importConfigFingerprint/ }
  );

  await assert.rejects(
    accept({
      ...base(),
      sourceDoc: { ...data.sourceDoc, source: "other-file" },
    }),
    { message: /Proposal is stale: source/ }
  );
});

test("forged or cloned preparations are rejected", async () => {
  const data = scenario();
  const preparation = await prepareFigmaProposal(data);
  await assert.rejects(
    acceptFigmaProposal(structuredClone(preparation), data, {
      acceptKeys: [brandNameKey],
    }),
    /Untrusted proposal preparation/
  );
  await assert.rejects(
    acceptFigmaProposal({ report: preparation.report }, data, {
      acceptKeys: [brandNameKey],
    }),
    /Untrusted proposal preparation/
  );
});

test("ledger keys and provenance are validated before preparing", async () => {
  const withLedger = (mutate) => {
    const data = scenario();
    mutate(data.ledger);
    return prepareFigmaProposal(data);
  };
  await assert.rejects(
    withLedger((ledger) => {
      ledger.entries["not-a-key"] = { state: "present", by: provenance };
    }),
    /entry key/
  );
  await assert.rejects(
    withLedger((ledger) => {
      ledger.entries[brandNameKey].by = { ...provenance, fileId: "other" };
    }),
    /provenance file mismatch/
  );
  await assert.rejects(
    withLedger((ledger) => {
      ledger.entries[brandNameKey].by = {
        ...provenance,
        captureFingerprint: "xyz",
      };
    }),
    /provenance fingerprint/
  );
  await assert.rejects(
    withLedger((ledger) => {
      ledger.entries[
        JSON.stringify([SOURCE, "token", "var-brand", "name", "extra"])
      ] = { state: "present", by: provenance };
    }),
    /entry key mode must be null/
  );
});

test("bindings must reference existing Engine collections and modes", async () => {
  const badCollection = baseBindings();
  badCollection.find(
    (binding) =>
      binding.kind === "collection" && binding.externalId === "ext-size"
  ).engineId = "engine-ghost";
  await assert.rejects(
    prepareFigmaProposal(scenario({ bindings: badCollection })),
    /Bound Engine collection is missing/
  );

  const badMode = baseBindings();
  badMode.find(
    (binding) =>
      binding.kind === "mode" &&
      binding.externalId === modeId("ext-size", "s-base")
  ).engineId = "engine-ghost";
  await assert.rejects(
    prepareFigmaProposal(scenario({ bindings: badMode })),
    /Bound Engine mode is missing/
  );
});
