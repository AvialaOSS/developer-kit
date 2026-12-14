import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  collectionByName,
  draftComponentTokens,
  findToken,
  listComponentTokens,
  literalsNearlyEqual,
  loadProject,
  nearlyEqual,
  resolveDefaultProjectPath,
  searchTokens,
  summarizeProject,
  tokenCssName,
} from "./token-helper.mjs";
import {
  analyzeAssistants,
  applyDraft,
  auditProjectAliases,
  exportAndCommit,
  inspect,
  protectBranch,
  sanitizeBranchName,
  writeFigma,
} from "./ald-align.mjs";
import {
  CONVERSATION_PATH,
  buildConversationPayload,
  buildSpiralPrompt,
  createConversation,
  main as dispatchMain,
  resolveAddress,
} from "./dispatch-spiral.mjs";

// ---------- fixtures ----------

function fixtureProject({ brokenAlias = false } = {}) {
  return {
    schemaVersion: 1,
    id: "project_fixture",
    draftRevision: 1,
    collections: [
      {
        id: "col_color",
        name: "colorSystem",
        axis: "color",
        modes: [
          { id: "mode_light", name: "Light" },
          { id: "mode_dark", name: "Dark" },
        ],
        defaultModeId: "mode_light",
      },
      {
        id: "col_comp",
        name: "componentToken",
        axis: "none",
        modes: [{ id: "mode_default", name: "Default" }],
        defaultModeId: "mode_default",
      },
    ],
    tokens: [
      {
        id: "token_brand",
        collectionId: "col_color",
        path: ["brand", "6"],
        layer: "foundation",
        type: "color",
        valuesByMode: {
          mode_light: {
            kind: "literal",
            value: { r: 0.2, g: 0.4, b: 0.6, a: 1 },
          },
          mode_dark: {
            kind: "literal",
            value: { r: 0.3, g: 0.5, b: 0.7, a: 1 },
          },
        },
      },
      {
        id: "token_height",
        collectionId: "col_comp",
        path: ["button", "size", "medium", "height"],
        layer: "component",
        type: "number",
        unit: "px",
        valuesByMode: { mode_default: { kind: "literal", value: 32 } },
      },
      ...(brokenAlias
        ? [
            {
              id: "token_broken",
              collectionId: "col_comp",
              path: ["button", "color", "primary", "background-default"],
              layer: "component",
              type: "color",
              valuesByMode: {
                mode_default: { kind: "alias", targetId: "token_missing" },
              },
            },
          ]
        : []),
    ],
    cssCompatibility: [],
  };
}

async function tempJson(t, value, name = "payload.json") {
  const dir = await mkdtemp(join(tmpdir(), "ald-align-test-"));
  const file = join(dir, name);
  await writeFile(file, JSON.stringify(value), "utf8");
  return file;
}

async function startMockServer(t, routes) {
  const requests = [];
  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString("utf8");
    const body = text ? JSON.parse(text) : undefined;
    requests.push({
      method: request.method,
      url: request.url,
      headers: request.headers,
      body,
    });
    const handler = routes[`${request.method} ${request.url}`];
    if (!handler) {
      response.writeHead(404, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          error: {
            code: "not-found",
            message: `Unknown route: ${request.url}`,
          },
        })
      );
      return;
    }
    const outcome =
      typeof handler === "function" ? handler(body, requests) : handler;
    const httpStatus = outcome?.httpStatus ?? 200;
    const payload =
      outcome?.httpStatus === undefined ? outcome : outcome.payload;
    response.writeHead(httpStatus, { "content-type": "application/json" });
    response.end(JSON.stringify(payload ?? {}));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    requests,
  };
}

function workspaceDoc(overrides = {}) {
  return {
    id: "ws1",
    name: "ALD Base",
    root: "C:/repo",
    revision: "rev-1",
    sourceRevision: "src-1",
    currentSourceRevision: "src-1",
    sourceChanged: false,
    hasChanges: true,
    diagnostics: [],
    project: fixtureProject(),
    ...overrides,
  };
}

function gitStatus(overrides = {}) {
  return {
    workspaceId: "ws1",
    branch: "feat/ald-button",
    headCommit: "a".repeat(40),
    detached: false,
    upstream: null,
    ahead: 0,
    behind: 0,
    dirty: false,
    changes: [],
    remotes: ["origin"],
    ...overrides,
  };
}

function assistant(overrides = {}) {
  return {
    id: "file-color",
    name: "ALD Color",
    initialized: true,
    boundRole: "color",
    boundThemeId: "theme-1",
    collectionKeys: {},
    ...overrides,
  };
}

// ---------- token-helper ----------

test("summarizeProject reports the real Base collections and layers", async () => {
  const project = await loadProject();
  const summary = summarizeProject(project);
  const names = summary.collections.map((collection) => collection.name);
  for (const expected of [
    "numbers",
    "fontWeight",
    "colorSystem",
    "componentToken",
    "control",
  ])
    assert.ok(names.includes(expected), `missing collection ${expected}`);
  assert.ok(
    names.includes("specialEffect") || names.includes("specialEffort"),
    "missing effects collection (specialEffect / specialEffort)"
  );
  assert.ok(summary.layerCounts.component > 0);
  assert.ok(summary.components.includes("button"));
  assert.equal(summary.tokenCount, project.tokens.length);
});

test("searchTokens filters by query and collection on the real project", async () => {
  const project = await loadProject();
  const result = searchTokens(project, {
    query: "button",
    collection: "componentToken",
  });
  assert.ok(result.count > 0);
  for (const token of result.tokens) {
    assert.equal(token.collection, "componentToken");
    assert.ok(token.path.toLowerCase().includes("button"));
  }
});

test("listComponentTokens returns button tokens with resolved aliases", async () => {
  const project = await loadProject();
  const result = listComponentTokens(project, "button");
  assert.ok(result.count > 0);
  const alias = result.tokens.find((token) => token.value?.kind === "alias");
  assert.ok(alias);
  assert.ok(alias.value.targetPath);
});

test("findToken resolves ids, collection-qualified paths, and bare paths", () => {
  const project = fixtureProject();
  assert.equal(findToken(project, "token_brand").id, "token_brand");
  assert.equal(findToken(project, "colorSystem/brand/6").id, "token_brand");
  assert.equal(findToken(project, "brand/6").id, "token_brand");
  assert.equal(findToken(project, "no/such/token"), undefined);
});

test("draftComponentTokens emits valid componentToken entries with aliases", () => {
  const project = fixtureProject();
  const result = draftComponentTokens(project, {
    component: "button",
    tokens: [
      {
        path: ["button", "color", "primary", "background-hover"],
        type: "color",
        alias: "colorSystem/brand/6",
        description: "Hover background",
      },
      {
        path: "button/size/compact/height",
        type: "number",
        unit: "px",
        value: 28,
      },
    ],
  });
  assert.equal(result.collectionId, "col_comp");
  assert.equal(result.tokens.length, 2);
  const [color, number] = result.tokens;
  assert.equal(color.layer, "component");
  assert.equal(color.collectionId, "col_comp");
  assert.deepEqual(color.valuesByMode, {
    mode_default: { kind: "alias", targetId: "token_brand" },
  });
  assert.equal(color.description, "Hover background");
  assert.ok(color.id.startsWith("token_"));
  assert.deepEqual(number.valuesByMode, {
    mode_default: { kind: "literal", value: 28 },
  });
  assert.equal(number.unit, "px");
  assert.equal(tokenCssName(color), "--button-color-primary-background-hover");
  const alphaDraft = draftComponentTokens(project, {
    component: "button",
    tokens: [
      {
        path: ["button", "color", "ghost", "background-hover"],
        type: "color",
        alias: "colorSystem/brand/6",
        alpha: 0.72,
      },
    ],
  });
  assert.deepEqual(alphaDraft.tokens[0].valuesByMode, {
    mode_default: {
      kind: "colorWithAlpha",
      color: { kind: "alias", targetId: "token_brand" },
      alpha: { kind: "literal", value: 0.72 },
    },
  });
});

test("draftComponentTokens rejects invalid specs", () => {
  const project = fixtureProject();
  const base = {
    path: ["button", "color", "primary", "background-hover"],
    type: "color",
    alias: "colorSystem/brand/6",
  };
  const cases = [
    [{ ...base, path: ["button", "color", "primary"] }], // 3 parts
    [{ ...base, path: ["card", "color", "primary", "bg"] }], // wrong component
    [{ ...base, alias: "no/such/token" }], // unbound target
    [{ ...base, type: "number", unit: "px" }], // alias type mismatch
    [
      {
        ...base,
        path: ["button", "size", "medium", "height"],
        type: "number",
        unit: "px",
        alias: undefined,
        value: 32,
      },
    ], // duplicate existing
    [{ ...base, type: "number", alias: undefined, value: 32 }], // missing unit
    [{ ...base, value: { r: 0, g: 0, b: 0, a: 1 } }], // alias AND value
    [{ ...base, alias: undefined }], // neither
  ];
  for (const tokens of cases)
    assert.throws(
      () => draftComponentTokens(project, { component: "button", tokens }),
      /Invalid draft spec/
    );
  assert.throws(
    () =>
      draftComponentTokens(project, { component: "Button!", tokens: [base] }),
    /kebab-case/
  );
});

test("draftComponentTokens warns when a literal matches a token within 1e-5", () => {
  const project = fixtureProject();
  const result = draftComponentTokens(project, {
    component: "button",
    tokens: [
      {
        path: ["button", "color", "primary", "background-default"],
        type: "color",
        value: { r: 0.2000001, g: 0.4, b: 0.6, a: 1 },
      },
    ],
  });
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /brand\/6/);
  assert.match(result.warnings[0], /prefer an alias/);
});

test("draftComponentTokens works against the real Base project", async () => {
  const project = await loadProject();
  const colorSystem = collectionByName(project, "colorSystem");
  const target = project.tokens.find(
    (token) => token.collectionId === colorSystem.id && token.type === "color"
  );
  assert.ok(target, "expected a colorSystem color token");
  const result = draftComponentTokens(project, {
    component: "button",
    tokens: [
      {
        path: ["button", "color", "zz-test", "background-default"],
        type: "color",
        alias: target.id,
      },
    ],
  });
  const componentToken = collectionByName(project, "componentToken");
  assert.equal(result.collectionId, componentToken.id);
  assert.deepEqual(Object.keys(result.tokens[0].valuesByMode), [
    componentToken.defaultModeId,
  ]);
});

test("nearlyEqual uses 1e-5 float tolerance", () => {
  assert.equal(nearlyEqual(0.30000000001, 0.3), true);
  assert.equal(nearlyEqual(0.3, 0.300009), true);
  assert.equal(nearlyEqual(0.3, 0.31), false);
  assert.equal(nearlyEqual("0.3", 0.3), false);
  assert.equal(
    literalsNearlyEqual(
      { r: 0.2000001, g: 0.4, b: 0.6, a: 1 },
      { r: 0.2, g: 0.4, b: 0.6, a: 1 }
    ),
    true
  );
  assert.equal(literalsNearlyEqual([0.1, 0.2], [0.1, 0.200001]), true);
});

test("resolveDefaultProjectPath finds ald.project.json from nested cwd", () => {
  const fromRoot = resolveDefaultProjectPath(process.cwd());
  const fromNested = resolveDefaultProjectPath(`${process.cwd()}/packages/ui`);
  assert.equal(fromNested, fromRoot);
  assert.ok(
    fromNested
      .replaceAll("\\", "/")
      .endsWith("packages/tokens/source/theme-engine/ald.project.json")
  );
});

// ---------- ald-align ----------

test("inspect reports a healthy dual-file setup without issues", async (t) => {
  const projectPath = await tempJson(t, fixtureProject(), "project.json");
  const color = assistant();
  const component = assistant({
    id: "file-comp",
    name: "ALD Components",
    boundRole: "component",
    linkedColorFileId: "file-color",
  });
  color.linkedComponentFileId = "file-comp";
  const { baseUrl } = await startMockServer(t, {
    "GET /health": { service: "themecat-companion" },
    "GET /themes": [{ id: "theme-1" }],
    "GET /sync/assistants": { files: [color, component], bindings: {} },
    "GET /workspaces": [{ id: "ws1", name: "ALD Base" }],
    "GET /workspaces/ws1": workspaceDoc(),
    "GET /workspaces/ws1/git/status": gitStatus(),
    "GET /workspaces/ws1/figma/ledger": {
      ledger: {
        schemaVersion: 1,
        revision: 3,
        source: "file-color",
        entries: {},
      },
    },
  });
  const result = await inspect({ baseUrl, projectPath });
  assert.deepEqual(result.issues, []);
  assert.equal(result.workspace.id, "ws1");
  assert.equal(result.workspace.revision, "rev-1");
  assert.equal(
    result.workspace.project,
    undefined,
    "must not dump the project"
  );
  assert.equal(result.git.branch, "feat/ald-button");
  assert.equal(result.ledger.entryCount, 0);
  assert.equal(result.project.id, "project_fixture");
});

test("inspect flags stale bindings, ledger drift, and broken aliases", async (t) => {
  const projectPath = await tempJson(
    t,
    fixtureProject({ brokenAlias: true }),
    "project.json"
  );
  const staleColor = assistant({ boundThemeId: "theme-gone" });
  const duplicateColor = assistant({ id: "file-color-2", name: "Old Color" });
  const component = assistant({
    id: "file-comp",
    boundRole: "component",
    linkedColorFileId: "file-color-2",
    rebindReport: { blocked: [{ reason: "unbound-alias-target" }] },
  });
  const { baseUrl } = await startMockServer(t, {
    "GET /health": { service: "themecat-companion" },
    "GET /themes": [{ id: "theme-1" }],
    "GET /sync/assistants": {
      files: [staleColor, duplicateColor, component],
      bindings: {},
    },
    "GET /workspaces": [{ id: "ws1" }],
    "GET /workspaces/ws1": workspaceDoc({ sourceChanged: true }),
    "GET /workspaces/ws1/git/status": gitStatus({
      branch: "main",
      dirty: true,
    }),
    "GET /workspaces/ws1/figma/ledger": {
      ledger: {
        revision: 2,
        entries: {
          "token-a": { ignoreLedger: true },
          "token-b": { status: "blocked (unbound-alias-target)" },
        },
      },
    },
  });
  const result = await inspect({ baseUrl, projectPath });
  const codes = result.issues.map((issue) => issue.code);
  for (const expected of [
    "stale-bound-theme",
    "duplicate-role-binding",
    "dual-file-link-mismatch",
    "unbound-alias-target",
    "source-changed",
    "main-branch-dirty",
    "stale-ledger-entry",
  ])
    assert.ok(codes.includes(expected), `missing issue ${expected}`);
  assert.equal(result.ledger.entryCount, 2);
});

test("analyzeAssistants detects duplicate remote collections and missing roles", () => {
  const result = analyzeAssistants(
    {
      files: [
        assistant({ collectionKeys: { colorSystem: "keyA" } }),
        assistant({
          id: "file-comp",
          boundRole: "component",
          collectionKeys: { colorSystem: "keyB" },
        }),
      ],
      bindings: {},
    },
    [{ id: "theme-1" }]
  );
  const codes = result.issues.map((issue) => issue.code);
  assert.ok(codes.includes("duplicate-remote-collection"));
  const missing = analyzeAssistants({ files: [], bindings: {} }, []);
  const missingCodes = missing.issues.map((issue) => issue.code);
  assert.ok(missingCodes.includes("missing-color-assistant"));
  assert.ok(missingCodes.includes("missing-component-assistant"));
  const wsBound = analyzeAssistants(
    {
      files: [
        assistant({ boundThemeId: "ws-1" }),
        assistant({
          id: "file-comp",
          boundRole: "component",
          boundThemeId: "ws-1",
        }),
      ],
      bindings: {},
    },
    [{ id: "theme-1" }],
    [{ id: "ws-1" }]
  );
  assert.deepEqual(wsBound.issues, []);
});

test("auditProjectAliases finds unbound alias targets", () => {
  assert.deepEqual(auditProjectAliases(fixtureProject()), []);
  const issues = auditProjectAliases(fixtureProject({ brokenAlias: true }));
  assert.equal(issues.length, 1);
  assert.equal(issues[0].code, "unbound-alias-target");
  assert.equal(issues[0].tokenId, "token_broken");
});

test("sanitizeBranchName produces feat/ald- slugs", () => {
  assert.equal(sanitizeBranchName("Date Picker!!"), "feat/ald-date-picker");
  assert.equal(sanitizeBranchName("feat/ald-button"), "feat/ald-button");
  assert.equal(sanitizeBranchName("  Button/Group  "), "feat/ald-button-group");
  assert.throws(() => sanitizeBranchName("!!!"), /empty after sanitization/);
});

test("applyDraft PUTs the project with the current expectedRevision", async (t) => {
  const projectPath = await tempJson(t, fixtureProject(), "draft.json");
  const { baseUrl, requests } = await startMockServer(t, {
    "GET /workspaces/ws1": workspaceDoc(),
    "PUT /workspaces/ws1/draft": { id: "ws1", revision: "rev-2" },
  });
  const result = await applyDraft({
    workspace: "ws1",
    file: projectPath,
    baseUrl,
  });
  assert.equal(result.revision, "rev-2");
  const put = requests.find((request) => request.method === "PUT");
  assert.equal(put.url, "/workspaces/ws1/draft");
  assert.equal(put.body.expectedRevision, "rev-1");
  assert.equal(put.body.project.id, "project_fixture");
});

test("applyDraft refuses a drifted source and accepts proposals", async (t) => {
  const projectPath = await tempJson(t, fixtureProject(), "draft.json");
  const { baseUrl, requests } = await startMockServer(t, {
    "GET /workspaces/ws1": workspaceDoc({ sourceChanged: true }),
    "POST /workspaces/ws1/figma/proposals/prop-1/accept": { accepted: true },
  });
  await assert.rejects(
    () => applyDraft({ workspace: "ws1", file: projectPath, baseUrl }),
    /source-changed/
  );
  const accepted = await applyDraft({
    workspace: "ws1",
    proposalId: "prop-1",
    acceptKeys: ["token-a", "token-b"],
    expectedRevision: "rev-9",
    baseUrl,
  });
  assert.equal(accepted.accepted, true);
  const post = requests.find((request) => request.method === "POST");
  assert.deepEqual(post.body, {
    acceptKeys: ["token-a", "token-b"],
    expectedRevision: "rev-9",
  });
});

test("protectBranch creates feat/ald-<slug> from main with confirm:true", async (t) => {
  const { baseUrl, requests } = await startMockServer(t, {
    "GET /workspaces/ws1/git/status": gitStatus({ branch: "main" }),
    "GET /workspaces/ws1": workspaceDoc(),
    "POST /workspaces/ws1/git/prepare-branch": { planId: "plan-1" },
    "POST /workspaces/ws1/git/execute-branch": { status: "branch-created" },
  });
  const result = await protectBranch({
    workspace: "ws1",
    branch: "Date Picker",
    baseUrl,
  });
  assert.equal(result.status, "branch-created");
  assert.equal(result.branchName, "feat/ald-date-picker");
  const prepare = requests.find((r) => r.url.endsWith("prepare-branch"));
  assert.deepEqual(prepare.body, {
    branchName: "feat/ald-date-picker",
    expectedRevision: "rev-1",
    expectedSourceRevision: "src-1",
  });
  const execute = requests.find((r) => r.url.endsWith("execute-branch"));
  assert.deepEqual(execute.body, { planId: "plan-1", confirm: true });
});

test("protectBranch is a no-op on a feature branch", async (t) => {
  const { baseUrl, requests } = await startMockServer(t, {
    "GET /workspaces/ws1/git/status": gitStatus(),
  });
  const result = await protectBranch({
    workspace: "ws1",
    branch: "button",
    baseUrl,
  });
  assert.deepEqual(result, {
    status: "already-protected",
    branch: "feat/ald-button",
  });
  assert.equal(requests.length, 1);
});

test("exportAndCommit exports then commits with fresh revisions", async (t) => {
  let exported = false;
  const { baseUrl, requests } = await startMockServer(t, {
    "GET /workspaces/ws1": () =>
      exported
        ? workspaceDoc({ revision: "rev-2", hasChanges: false })
        : workspaceDoc(),
    "POST /workspaces/ws1/export": () => {
      exported = true;
      return { exported: true };
    },
    "POST /workspaces/ws1/git/prepare-commit": { planId: "plan-2" },
    "POST /workspaces/ws1/git/execute-commit": { status: "commit-created" },
  });
  const result = await exportAndCommit({
    workspace: "ws1",
    message: "feat(tokens): align button component tokens with Figma",
    baseUrl,
  });
  assert.equal(result.commit.status, "commit-created");
  const exportRequest = requests.find((r) => r.url.endsWith("/export"));
  assert.deepEqual(exportRequest.body, {
    expectedRevision: "rev-1",
    expectedSourceRevision: "src-1",
    confirm: true,
  });
  const prepare = requests.find((r) => r.url.endsWith("prepare-commit"));
  assert.equal(prepare.body.expectedRevision, "rev-2");
  assert.equal(
    prepare.body.message,
    "feat(tokens): align button component tokens with Figma"
  );
  const execute = requests.find((r) => r.url.endsWith("execute-commit"));
  assert.deepEqual(execute.body, { planId: "plan-2", confirm: true });
  const order = requests.map((r) => `${r.method} ${r.url}`);
  assert.ok(
    order.indexOf("POST /workspaces/ws1/export") <
      order.indexOf("POST /workspaces/ws1/git/prepare-commit")
  );
});

test("exportAndCommit short-circuits when nothing changed", async (t) => {
  const { baseUrl, requests } = await startMockServer(t, {
    "GET /workspaces/ws1": workspaceDoc({ hasChanges: false }),
  });
  const result = await exportAndCommit({
    workspace: "ws1",
    message: "feat(tokens): noop",
    baseUrl,
  });
  assert.deepEqual(result, { status: "nothing-to-commit" });
  assert.equal(requests.length, 1);
});

test("writeFigma posts updates to /sync/assistants/write", async (t) => {
  const updates = [{ variableId: "v1" }];
  const file = await tempJson(t, { updates });
  const { baseUrl, requests } = await startMockServer(t, {
    "POST /sync/assistants/write": { appliedCount: 1, snapshot: null },
  });
  const result = await writeFigma({ fileId: "file-1", file, baseUrl });
  assert.equal(result.appliedCount, 1);
  assert.deepEqual(requests[0].body, { fileId: "file-1", updates });
});

test("companion 409 errors surface their code", async (t) => {
  const projectPath = await tempJson(t, fixtureProject(), "draft.json");
  const { baseUrl } = await startMockServer(t, {
    "GET /workspaces/ws1": workspaceDoc(),
    "PUT /workspaces/ws1/draft": {
      httpStatus: 409,
      payload: {
        error: { code: "draft-changed", message: "The draft changed." },
      },
    },
  });
  await assert.rejects(
    () => applyDraft({ workspace: "ws1", file: projectPath, baseUrl }),
    /draft-changed: The draft changed/
  );
});

// ---------- dispatch-spiral ----------

const spiralSpec = {
  taskType: "modify-component",
  component: "button",
  figma: [
    {
      url: "https://www.figma.com/design/aykyMmGyzVPkAsf8oRBZg0?node-id=1-2",
      nodeId: "1:2",
    },
  ],
  branch: "feat/ald-button",
  tokens: [
    {
      path: ["button", "color", "primary", "background-hover"],
      type: "color",
      alias: "colorSystem/brand/6",
    },
  ],
  workspaceId: "ws1",
  commit: "b".repeat(40),
};

test("buildSpiralPrompt injects every required section", () => {
  const prompt = buildSpiralPrompt(spiralSpec);
  for (const expected of [
    "modify-component",
    "button",
    "https://www.figma.com/design/aykyMmGyzVPkAsf8oRBZg0?node-id=1-2",
    "1:2",
    "feat/ald-button",
    "button/color/primary/background-hover",
    "--button-color-primary-background-hover",
    "colorSystem/brand/6",
    "skills/spiral-component/SKILL.md",
    "skills/spiral-tokens-css/SKILL.md",
    "skills/spiral-changelog/SKILL.md",
    "AGENTS.md",
    "pnpm check:hygiene",
    "pnpm typecheck && pnpm lint && pnpm build",
    "screenshot",
    "ws1",
  ])
    assert.ok(prompt.includes(expected), `prompt missing: ${expected}`);
});

test("buildSpiralPrompt validates the spec", () => {
  assert.throws(
    () => buildSpiralPrompt({ ...spiralSpec, taskType: "refactor" }),
    /taskType/
  );
  assert.throws(() => buildSpiralPrompt({ ...spiralSpec, figma: [] }), /figma/);
  assert.throws(
    () => buildSpiralPrompt({ ...spiralSpec, branch: undefined }),
    /branch/
  );
});

test("buildConversationPayload and resolveAddress", () => {
  const payload = buildConversationPayload({
    projectId: "proj-1",
    title: "Spiral: button",
    prompt: "do it",
  });
  assert.deepEqual(payload, {
    projectId: "proj-1",
    title: "Spiral: button",
    tags: ["ald-align", "spiral"],
    prompt: [{ text: "do it" }],
  });
  assert.equal(
    buildConversationPayload({ projectId: "p", prompt: "x", model: "m" }).model,
    "m"
  );
  assert.deepEqual(buildConversationPayload({ prompt: "x" }), {
    tags: ["ald-align", "spiral"],
    prompt: [{ text: "x" }],
  });
  assert.equal(resolveAddress("127.0.0.1:45999"), "http://127.0.0.1:45999");
  assert.equal(
    resolveAddress("http://localhost:1234/"),
    "http://localhost:1234"
  );
  assert.equal(resolveAddress(""), null);
});

test("createConversation speaks the Connect protocol", async (t) => {
  const { baseUrl, requests } = await startMockServer(t, {
    [`POST ${CONVERSATION_PATH}`]: { conversation: { id: "conv-1" } },
  });
  const result = await createConversation({
    address: baseUrl,
    csrfToken: "csrf-123",
    projectId: "proj-1",
    title: "Spiral: modify-component button",
    prompt: buildSpiralPrompt(spiralSpec),
  });
  assert.equal(result.response.conversation.id, "conv-1");
  const request = requests[0];
  assert.equal(request.url, CONVERSATION_PATH);
  assert.equal(request.headers["content-type"], "application/json");
  assert.equal(request.headers["connect-protocol-version"], "1");
  assert.equal(request.headers["x-antigravity-csrf-token"], "csrf-123");
  assert.equal(request.body.projectId, "proj-1");
  assert.deepEqual(request.body.tags, ["ald-align", "spiral"]);
  assert.ok(Array.isArray(request.body.prompt));
  assert.ok(request.body.prompt[0].text.includes("feat/ald-button"));
});

test("createConversation fails helpfully without an address or network", async () => {
  await assert.rejects(
    () =>
      createConversation({
        address: "",
        projectId: "proj-1",
        prompt: "x",
      }),
    /--dry-run/
  );
  await assert.rejects(
    () =>
      createConversation({
        address: "http://127.0.0.1:1",
        projectId: "proj-1",
        prompt: "x",
        fetchImpl: async () => {
          throw new Error("blocked");
        },
      }),
    /--dry-run/
  );
});

test("dispatch-spiral --dry-run prints the exact payload without HTTP", async (t) => {
  const specFile = await tempJson(t, spiralSpec, "spec.json");
  const logs = [];
  const originalLog = console.log;
  console.log = (...args) => logs.push(args.join(" "));
  try {
    await dispatchMain([
      "--spec",
      specFile,
      "--dry-run",
      "--address",
      "",
      "--project-id",
      "proj-1",
      "--model",
      "model-x",
    ]);
  } finally {
    console.log = originalLog;
  }
  const output = JSON.parse(logs.join("\n"));
  assert.equal(output.url, null);
  assert.equal(output.payload.projectId, "proj-1");
  assert.equal(output.payload.model, "model-x");
  assert.equal(output.payload.title, "Spiral: modify-component button");
  assert.deepEqual(output.payload.tags, ["ald-align", "spiral"]);
  assert.ok(output.payload.prompt[0].text.includes("feat/ald-button"));
});

test("dispatch-spiral --target handoff-file writes markdown without ANTIGRAVITY_LS_ADDRESS", async (t) => {
  const specFile = await tempJson(t, spiralSpec, "spec.json");
  const outDir = await mkdtemp(join(tmpdir(), "spiral-handoff-"));
  const logs = [];
  const originalLog = console.log;
  const prevAddr = process.env.ANTIGRAVITY_LS_ADDRESS;
  delete process.env.ANTIGRAVITY_LS_ADDRESS;
  console.log = (...args) => logs.push(args.join(" "));
  try {
    await dispatchMain([
      "--spec",
      specFile,
      "--target",
      "auto",
      "--out-dir",
      outDir,
      "--no-clipboard",
    ]);
  } finally {
    console.log = originalLog;
    if (prevAddr !== undefined) process.env.ANTIGRAVITY_LS_ADDRESS = prevAddr;
  }
  const output = JSON.parse(logs.join("\n"));
  assert.equal(output.target, "handoff-file");
  assert.equal(output.copiedToClipboard, false);
  assert.ok(output.handoffFile.startsWith(outDir));
  const { readFile } = await import("node:fs/promises");
  const written = await readFile(output.handoffFile, "utf8");
  assert.ok(written.includes("pnpm check:hygiene"));
  assert.ok(written.includes("feat/ald-button"));
});

test("dispatch-spiral --dry-run supports claude and codex targets", async (t) => {
  const specFile = await tempJson(t, spiralSpec, "spec.json");
  for (const target of ["claude", "codex"]) {
    const logs = [];
    const originalLog = console.log;
    console.log = (...args) => logs.push(args.join(" "));
    try {
      await dispatchMain(["--spec", specFile, "--target", target, "--dry-run"]);
    } finally {
      console.log = originalLog;
    }
    const output = JSON.parse(logs.join("\n"));
    assert.equal(output.target, target);
    assert.equal(output.dryRun, true);
    assert.ok(output.command.startsWith(target));
  }
});
