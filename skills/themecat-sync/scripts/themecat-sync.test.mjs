import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  DEFAULT_PROJECT_PATH,
  listThemes,
  mapTokens,
  readTheme,
  saveDraft,
  status,
  syncWrite,
  tokenCssName,
} from "./themecat-sync.mjs";

async function startMockCompanion(t, routes) {
  const requests = [];
  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString("utf8");
    const body = text ? JSON.parse(text) : undefined;
    requests.push({ method: request.method, url: request.url, body });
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
    const payload = typeof handler === "function" ? handler(body) : handler;
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(payload));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  return { baseUrl, requests };
}

async function tempJson(t, value) {
  const dir = await mkdtemp(join(tmpdir(), "themecat-sync-test-"));
  const file = join(dir, "payload.json");
  await writeFile(file, JSON.stringify(value), "utf8");
  return file;
}

const themePackage = {
  schemaVersion: 1,
  meta: { name: "acme", displayName: "Acme" },
  base: { version: "1.0.0" },
  overlay: { tokens: {} },
};

test("status combines /health and /sync/assistants", async (t) => {
  const { baseUrl, requests } = await startMockCompanion(t, {
    "GET /health": { service: "themecat-companion", version: "0.0.0" },
    "GET /sync/assistants": { files: [], bindings: {} },
  });
  const result = await status({ baseUrl });
  assert.equal(result.health.service, "themecat-companion");
  assert.deepEqual(result.files, []);
  assert.deepEqual(result.bindings, {});
  assert.deepEqual(
    requests.map((r) => `${r.method} ${r.url}`),
    ["GET /health", "GET /sync/assistants"]
  );
});

test("listThemes and readTheme hit the theme routes", async (t) => {
  const { baseUrl, requests } = await startMockCompanion(t, {
    "GET /themes": [{ id: "theme-1", displayName: "Acme" }],
    "GET /themes/theme-1": { id: "theme-1", package: themePackage },
  });
  const list = await listThemes({ baseUrl });
  assert.equal(list[0].id, "theme-1");
  const doc = await readTheme("theme-1", { baseUrl });
  assert.equal(doc.package.meta.name, "acme");
  assert.deepEqual(
    requests.map((r) => r.url),
    ["/themes", "/themes/theme-1"]
  );
});

test("readTheme requires an id", async () => {
  await assert.rejects(() => readTheme(undefined), /--id is required/);
});

test("saveDraft wraps a bare ThemePackage and forwards PUT options", async (t) => {
  const { baseUrl, requests } = await startMockCompanion(t, {
    "PUT /themes/theme-1": { id: "theme-1", ok: true },
  });
  const file = await tempJson(t, themePackage);
  await saveDraft({
    id: "theme-1",
    file,
    note: "hover states",
    checkpoint: "before-hover",
    expectedSnapshotId: "snap-9",
    baseUrl,
  });
  const put = requests.find((r) => r.method === "PUT");
  assert.equal(put.url, "/themes/theme-1");
  assert.deepEqual(put.body.package, themePackage);
  assert.equal(put.body.note, "hover states");
  assert.equal(put.body.checkpoint, "before-hover");
  assert.equal(put.body.expectedSnapshotId, "snap-9");
});

test("saveDraft passes an envelope body through unchanged", async (t) => {
  const { baseUrl, requests } = await startMockCompanion(t, {
    "PUT /themes/theme-1": { id: "theme-1" },
  });
  const envelope = { package: themePackage, expectedSnapshotId: "snap-1" };
  const file = await tempJson(t, envelope);
  await saveDraft({ id: "theme-1", file, baseUrl });
  assert.deepEqual(requests[0].body, envelope);
});

test("saveDraft --via import-apply posts to /sync/import/apply", async (t) => {
  const { baseUrl, requests } = await startMockCompanion(t, {
    "POST /sync/import/apply": { applied: true },
  });
  const payload = { themeId: "theme-1", entries: [] };
  const file = await tempJson(t, payload);
  const result = await saveDraft({
    id: "theme-1",
    file,
    via: "import-apply",
    baseUrl,
  });
  assert.equal(result.applied, true);
  assert.equal(requests[0].url, "/sync/import/apply");
  assert.deepEqual(requests[0].body, payload);
});

test("syncWrite accepts a bare array or an updates envelope", async (t) => {
  const { baseUrl, requests } = await startMockCompanion(t, {
    "POST /sync/assistants/write": { appliedCount: 2, snapshot: null },
  });
  const updates = [{ variableId: "v1" }, { variableId: "v2" }];
  const arrayFile = await tempJson(t, updates);
  const result = await syncWrite({
    fileId: "file-1",
    file: arrayFile,
    baseUrl,
  });
  assert.equal(result.appliedCount, 2);
  assert.deepEqual(requests[0].body, { fileId: "file-1", updates });

  const envelopeFile = await tempJson(t, { updates });
  await syncWrite({ fileId: "file-1", file: envelopeFile, baseUrl });
  assert.deepEqual(requests[1].body, { fileId: "file-1", updates });
});

test("syncWrite rejects an empty updates list", async (t) => {
  const file = await tempJson(t, { updates: [] });
  await assert.rejects(
    () => syncWrite({ fileId: "file-1", file }),
    /non-empty array/
  );
});

test("companion errors surface code and message", async (t) => {
  const { baseUrl } = await startMockCompanion(t, {});
  await assert.rejects(
    () => readTheme("missing", { baseUrl }),
    /not-found: Unknown route/
  );
});

test("mapTokens reads the real Base project read-only for button", async () => {
  const result = await mapTokens({ component: "button" });
  assert.equal(result.component, "button");
  assert.ok(result.count > 0, "expected button component tokens in Base");
  assert.equal(result.tokens.length, result.count);
  for (const token of result.tokens) {
    assert.ok(token.path.startsWith("button/"));
    assert.ok(token.cssName.startsWith("--button-"));
    assert.ok(token.id.startsWith("token_"));
  }
  const alias = result.tokens.find((token) => token.value?.kind === "alias");
  assert.ok(alias, "expected at least one alias-valued component token");
  assert.ok(alias.value.targetPath, "alias target path should resolve");
});

test("mapTokens --query filters by path and css name", async () => {
  const all = await mapTokens({ component: "button" });
  const hover = await mapTokens({ component: "button", query: "hover" });
  assert.ok(hover.count > 0);
  assert.ok(hover.count < all.count);
  for (const token of hover.tokens)
    assert.ok(token.path.includes("hover") || token.cssName.includes("hover"));
});

test("mapTokens returns empty for an unknown component", async () => {
  const result = await mapTokens({ component: "no-such-component" });
  assert.equal(result.count, 0);
  assert.deepEqual(result.tokens, []);
});

test("mapTokens requires --component", async () => {
  await assert.rejects(() => mapTokens({}), /--component is required/);
});

test("tokenCssName matches the engine kebab-case convention", () => {
  assert.equal(
    tokenCssName({
      path: ["button", "color", "primary", "background-default"],
    }),
    "--button-color-primary-background-default"
  );
  assert.equal(
    tokenCssName({ path: ["Button", "buttonShape"] }),
    "--button-button-shape"
  );
  assert.equal(
    tokenCssName({ path: ["x"], cssName: "--custom-name" }),
    "--custom-name"
  );
});

test("DEFAULT_PROJECT_PATH points at the Base source file", () => {
  assert.ok(
    DEFAULT_PROJECT_PATH.replaceAll("\\", "/").endsWith(
      "packages/tokens/source/theme-engine/ald.project.json"
    )
  );
});

test("mapTokens supports compact token-index.json without a local Devkit clone", async (t) => {
  const indexFile = await tempJson(t, {
    schemaVersion: 1,
    components: ["button"],
    tokens: [
      {
        id: "tok_1",
        path: "button/color/primary/background-default",
        cssName: "--button-color-primary-background-default",
        type: "color",
        collection: "componentToken",
        value: { kind: "alias", targetId: "tok_brand", targetPath: "brand/6" },
      },
      {
        id: "tok_2",
        path: "input/color/default/background-default",
        cssName: "--input-color-default-background-default",
        type: "color",
        collection: "componentToken",
        value: { kind: "literal", value: { r: 1, g: 1, b: 1, a: 1 } },
      },
    ],
  });
  const result = await mapTokens({
    component: "button",
    tokenIndex: indexFile,
  });
  assert.equal(result.source, "token-index-file");
  assert.equal(result.count, 1);
  assert.equal(
    result.tokens[0].path,
    "button/color/primary/background-default"
  );
  assert.equal(result.tokens[0].value.targetPath, "brand/6");
});

test("mapTokens can read embedded base snapshot from Companion theme", async (t) => {
  const { baseUrl } = await startMockCompanion(t, {
    "GET /themes/theme-1": {
      id: "theme-1",
      base: {
        project: {
          schemaVersion: 1,
          collections: [
            {
              id: "col_comp",
              name: "componentToken",
              defaultModeId: "mode_default",
            },
          ],
          tokens: [
            {
              id: "tok_btn",
              collectionId: "col_comp",
              path: ["button", "size", "medium", "height"],
              layer: "component",
              type: "number",
              unit: "px",
              valuesByMode: { mode_default: { kind: "literal", value: 32 } },
            },
          ],
        },
      },
    },
  });
  const missingProject = join(
    await mkdtemp(join(tmpdir(), "no-devkit-")),
    "missing.json"
  );
  const prevEnv = process.env.THEMECAT_PROJECT_PATH;
  process.env.THEMECAT_PROJECT_PATH = missingProject;
  try {
    const result = await mapTokens({
      component: "button",
      themeId: "theme-1",
      baseUrl,
      offline: true,
    });
    assert.equal(result.source, "companion-theme");
    assert.equal(result.count, 1);
    assert.equal(result.tokens[0].path, "button/size/medium/height");
  } finally {
    if (prevEnv === undefined) delete process.env.THEMECAT_PROJECT_PATH;
    else process.env.THEMECAT_PROJECT_PATH = prevEnv;
  }
});
