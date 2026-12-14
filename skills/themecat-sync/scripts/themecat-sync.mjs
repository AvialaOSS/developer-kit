#!/usr/bin/env node
// ThemeCat Companion client for business-theme designers.
// Scope: ThemePackage overlays only. Never writes Base files or Git.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const DEFAULT_BASE_URL = "http://127.0.0.1:4318";
export const DEFAULT_TOKEN_INDEX_URL =
  "https://avialaoss.github.io/developer-kit/token-index.json";
const CACHE_DIR = join(tmpdir(), "aviala-themecat-sync-cache");
const CACHE_INDEX_PATH = join(CACHE_DIR, "token-index.json");

const RELATIVE_PROJECT_PATH = join(
  "packages",
  "tokens",
  "source",
  "theme-engine",
  "ald.project.json"
);

/** Locate ald.project.json from env override or by walking up from cwd/DEVKIT_ROOT. */
export function resolveDefaultProjectPath(cwd = process.cwd()) {
  const explicit = process.env.THEMECAT_PROJECT_PATH?.trim();
  if (explicit) return resolve(explicit);
  const roots = [cwd, process.env.DEVKIT_ROOT?.trim()].filter(Boolean);
  for (const start of roots) {
    let dir = resolve(start);
    while (true) {
      const candidate = join(dir, RELATIVE_PROJECT_PATH);
      if (existsSync(candidate)) return candidate;
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return join(resolve(cwd), RELATIVE_PROJECT_PATH);
}

export const DEFAULT_PROJECT_PATH = resolveDefaultProjectPath();

export function resolveBaseUrl(explicit) {
  return String(
    explicit ?? process.env.THEMECAT_COMPANION_URL ?? DEFAULT_BASE_URL
  ).replace(/\/+$/, "");
}

export async function companionRequest(
  path,
  { method = "GET", body, baseUrl } = {}
) {
  const url = `${resolveBaseUrl(baseUrl)}${path}`;
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(200_000),
    });
  } catch (error) {
    throw new Error(
      `Companion is not reachable at ${url}. Start the ThemeCat Companion ` +
        `(default 127.0.0.1:4318) and retry. (${error.message})`
    );
  }
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const code = payload?.error?.code ?? "http-error";
    const message = payload?.error?.message ?? `HTTP ${response.status}`;
    throw new Error(`${code}: ${message}`);
  }
  return payload;
}

export function tokenCssName(token) {
  const parts = Array.isArray(token.path)
    ? token.path
    : String(token.path ?? "").split("/");
  return (
    token.cssName ??
    "--" +
      parts
        .join("-")
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .toLowerCase()
  );
}

function describeValue(value, tokensById) {
  if (!value || typeof value !== "object") return value ?? null;
  if (value.kind === "alias") {
    const target = tokensById.get(value.targetId);
    return {
      kind: "alias",
      targetId: value.targetId,
      targetPath:
        value.targetPath ??
        (target
          ? Array.isArray(target.path)
            ? target.path.join("/")
            : target.path
          : null),
    };
  }
  if (value.kind === "literal") return { kind: "literal", value: value.value };
  return { kind: value.kind };
}

function normalizeComponentTokenDataset(doc) {
  if (!doc || typeof doc !== "object")
    throw new Error("Token dataset must be a JSON object");
  if (!Array.isArray(doc.tokens))
    throw new Error("Token dataset missing tokens array");

  const isCompactIndex =
    doc.tokens.length === 0 ||
    typeof doc.tokens[0]?.path === "string" ||
    doc.tokens[0]?.valuesByMode === undefined;

  if (isCompactIndex) {
    return doc.tokens.map((token) => {
      const pathStr = Array.isArray(token.path)
        ? token.path.join("/")
        : String(token.path ?? "");
      return {
        id: token.id,
        path: pathStr,
        component: pathStr.split("/")[0]?.toLowerCase() ?? "",
        cssName: token.cssName ?? tokenCssName({ path: pathStr }),
        type: token.type,
        ...(token.unit === undefined ? {} : { unit: token.unit }),
        collection: token.collection ?? "componentToken",
        value: token.value ?? null,
      };
    });
  }

  const tokensById = new Map(doc.tokens.map((token) => [token.id, token]));
  const collectionsById = new Map(
    (doc.collections ?? []).map((collection) => [collection.id, collection])
  );
  const rows = [];
  for (const token of doc.tokens) {
    if (token.layer !== "component") continue;
    const pathStr = Array.isArray(token.path)
      ? token.path.join("/")
      : String(token.path ?? "");
    const collection = collectionsById.get(token.collectionId);
    rows.push({
      id: token.id,
      path: pathStr,
      component: pathStr.split("/")[0]?.toLowerCase() ?? "",
      cssName: tokenCssName(token),
      type: token.type,
      ...(token.unit === undefined ? {} : { unit: token.unit }),
      collection: collection?.name ?? token.collectionId,
      value: describeValue(
        token.valuesByMode?.[collection?.defaultModeId],
        tokensById
      ),
    });
  }
  return rows;
}

async function fetchJson(url, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} fetching ${url}`);
  return response.json();
}

function extractProjectFromThemeDoc(doc) {
  const candidates = [
    doc?.base?.project,
    doc?.base?.snapshot?.project,
    doc?.package?.base?.project,
    doc?.package?.base?.snapshot?.project,
    doc?.baseProject,
  ];
  return candidates.find(
    (candidate) =>
      candidate &&
      typeof candidate === "object" &&
      Array.isArray(candidate.tokens)
  );
}

async function resolveTokenDataset({
  projectPath,
  tokenIndex,
  themeId,
  baseUrl,
  offline = false,
  fetchImpl = fetch,
  cachePath = CACHE_INDEX_PATH,
} = {}) {
  const indexRef =
    tokenIndex?.trim() || process.env.THEMECAT_TOKEN_INDEX_URL?.trim();
  if (indexRef) {
    if (/^https?:\/\//i.test(indexRef)) {
      const doc = await fetchJson(indexRef, fetchImpl);
      return {
        source: "token-index-url",
        location: indexRef,
        tokens: normalizeComponentTokenDataset(doc),
      };
    }
    const resolved = resolve(indexRef);
    const doc = JSON.parse(await readFile(resolved, "utf8"));
    return {
      source: "token-index-file",
      location: resolved,
      tokens: normalizeComponentTokenDataset(doc),
    };
  }

  if (projectPath) {
    const resolved = resolve(projectPath);
    const doc = JSON.parse(await readFile(resolved, "utf8"));
    return {
      source: "local-project",
      location: resolved,
      tokens: normalizeComponentTokenDataset(doc),
    };
  }

  const candidateProject = resolveDefaultProjectPath();
  if (existsSync(candidateProject)) {
    const doc = JSON.parse(await readFile(candidateProject, "utf8"));
    return {
      source: "local-project",
      location: candidateProject,
      tokens: normalizeComponentTokenDataset(doc),
    };
  }

  // Fallback 1: Companion read-only theme snapshot (no Devkit clone needed)
  try {
    let targetThemeId = themeId;
    if (!targetThemeId) {
      const themes = await companionRequest("/themes", { baseUrl });
      if (Array.isArray(themes) && themes.length === 1)
        targetThemeId = themes[0].id;
    }
    if (targetThemeId) {
      const themeDoc = await readTheme(targetThemeId, { baseUrl });
      const embedded = extractProjectFromThemeDoc(themeDoc);
      if (embedded) {
        return {
          source: "companion-theme",
          location: `${resolveBaseUrl(baseUrl)}/themes/${targetThemeId}`,
          tokens: normalizeComponentTokenDataset(embedded),
        };
      }
    }
  } catch {
    // Companion offline or lacks embedded project — continue to token-index fallback
  }

  // Fallback 2: Remote hosted token-index.json (cached locally in tmpdir)
  if (!offline) {
    try {
      const doc = await fetchJson(DEFAULT_TOKEN_INDEX_URL, fetchImpl);
      try {
        await mkdir(dirname(cachePath), { recursive: true });
        await writeFile(cachePath, JSON.stringify(doc), "utf8");
      } catch {
        // Cache write is best-effort
      }
      return {
        source: "token-index-remote",
        location: DEFAULT_TOKEN_INDEX_URL,
        tokens: normalizeComponentTokenDataset(doc),
      };
    } catch {
      // Fall through to cached copy if offline/unreachable
    }
  }

  if (existsSync(cachePath)) {
    const doc = JSON.parse(await readFile(cachePath, "utf8"));
    return {
      source: "token-index-cache",
      location: cachePath,
      tokens: normalizeComponentTokenDataset(doc),
    };
  }

  throw new Error(
    "Could not locate Base component tokens. Pass --project <ald.project.json>, " +
      "--token-index <path|url>, connect ThemeCat Companion, or allow fetching " +
      DEFAULT_TOKEN_INDEX_URL
  );
}

export async function status({ baseUrl } = {}) {
  const health = await companionRequest("/health", { baseUrl });
  const assistants = await companionRequest("/sync/assistants", { baseUrl });
  return { health, ...assistants };
}

export async function listThemes({ baseUrl } = {}) {
  return companionRequest("/themes", { baseUrl });
}

export async function readTheme(id, { baseUrl } = {}) {
  if (!id) throw new Error("--id is required");
  return companionRequest(`/themes/${encodeURIComponent(id)}`, { baseUrl });
}

/** Read-only lookup of existing Base component tokens (local project, Companion, or token-index). */
export async function mapTokens({
  component,
  query,
  projectPath,
  tokenIndex,
  themeId,
  baseUrl,
  offline = false,
  fetchImpl,
  cachePath,
}) {
  if (!component || !component.trim())
    throw new Error("--component is required");
  const dataset = await resolveTokenDataset({
    projectPath,
    tokenIndex,
    themeId,
    baseUrl,
    offline,
    fetchImpl,
    cachePath,
  });
  const needle = component.trim().toLowerCase();
  const filter = query?.trim().toLowerCase();
  const matches = [];
  for (const token of dataset.tokens) {
    if (token.component !== needle) continue;
    if (
      filter &&
      !token.path.toLowerCase().includes(filter) &&
      !token.cssName.includes(filter)
    )
      continue;
    matches.push({
      id: token.id,
      path: token.path,
      cssName: token.cssName,
      type: token.type,
      ...(token.unit === undefined ? {} : { unit: token.unit }),
      collection: token.collection,
      value: token.value,
    });
  }
  return {
    component: needle,
    source: dataset.source,
    location: dataset.location,
    count: matches.length,
    tokens: matches,
  };
}

export async function saveDraft({
  id,
  file,
  note,
  checkpoint,
  expectedSnapshotId,
  via = "themes",
  baseUrl,
}) {
  if (!id) throw new Error("--id is required");
  if (!file) throw new Error("--file is required");
  const doc = JSON.parse(await readFile(file, "utf8"));
  if (via === "import-apply")
    return companionRequest("/sync/import/apply", {
      method: "POST",
      body: doc,
      baseUrl,
    });
  if (via !== "themes") throw new Error(`Unknown --via route: ${via}`);
  let body;
  if (doc && typeof doc === "object" && !Array.isArray(doc)) {
    if (doc.package !== undefined) body = { ...doc };
    else if (doc.meta && doc.base && doc.overlay) body = { package: doc };
    else body = doc;
  } else {
    throw new Error("The draft file must be a ThemePackage JSON object");
  }
  if (note !== undefined) body.note = note;
  if (checkpoint !== undefined) body.checkpoint = checkpoint;
  if (expectedSnapshotId !== undefined)
    body.expectedSnapshotId = expectedSnapshotId;
  return companionRequest(`/themes/${encodeURIComponent(id)}`, {
    method: "PUT",
    body,
    baseUrl,
  });
}

export async function syncWrite({ fileId, file, baseUrl }) {
  if (!fileId) throw new Error("--file-id is required");
  if (!file) throw new Error("--file is required");
  const doc = JSON.parse(await readFile(file, "utf8"));
  const updates = Array.isArray(doc) ? doc : doc?.updates;
  if (!Array.isArray(updates) || updates.length === 0)
    throw new Error(
      'updates must be a non-empty array (file may be the array itself or {"updates": [...]})'
    );
  return companionRequest("/sync/assistants/write", {
    method: "POST",
    body: { fileId, updates },
    baseUrl,
  });
}

const USAGE = `themecat-sync — ThemeCat Companion helper (ThemePackage overlay only)

Usage: node themecat-sync.mjs <command> [options]

Commands:
  status                              Companion health + Figma assistant bindings
  list-themes                         List stored themes
  read-theme --id <id>                Read one theme document
  map-tokens --component <name> [--query <q>] [--project <path>]
             [--token-index <path|url>] [--theme <id>] [--offline]
                                      Read-only Base component-token lookup (works with or without a local Devkit clone)
  save-draft --id <id> --file <json> [--note <text>] [--checkpoint <text>]
             [--expected-snapshot-id <id>] [--via themes|import-apply]
                                      Write a ThemePackage draft (default PUT /themes/:id)
  sync-write --file-id <id> --file <updates.json>
                                      Push variable updates via the Figma assistant

Options:
  --base-url <url>   Companion URL (default $THEMECAT_COMPANION_URL or ${DEFAULT_BASE_URL})
`;

export async function main(argv = process.argv.slice(2)) {
  const command = argv[0];
  if (!command || command === "--help" || command === "-h") {
    console.log(USAGE);
    return;
  }
  const { values } = parseArgs({
    args: argv.slice(1),
    options: {
      id: { type: "string" },
      theme: { type: "string" },
      component: { type: "string" },
      query: { type: "string" },
      file: { type: "string" },
      "file-id": { type: "string" },
      "base-url": { type: "string" },
      project: { type: "string" },
      "token-index": { type: "string" },
      offline: { type: "boolean" },
      note: { type: "string" },
      checkpoint: { type: "string" },
      "expected-snapshot-id": { type: "string" },
      via: { type: "string" },
    },
    strict: true,
    allowPositionals: false,
  });
  const baseUrl = values["base-url"];
  let result;
  switch (command) {
    case "status":
      result = await status({ baseUrl });
      break;
    case "list-themes":
      result = await listThemes({ baseUrl });
      break;
    case "read-theme":
      result = await readTheme(values.id, { baseUrl });
      break;
    case "map-tokens":
      result = await mapTokens({
        component: values.component,
        query: values.query,
        projectPath: values.project,
        tokenIndex: values["token-index"],
        themeId: values.theme,
        baseUrl,
        offline: Boolean(values.offline),
      });
      break;
    case "save-draft":
      result = await saveDraft({
        id: values.id,
        file: values.file,
        note: values.note,
        checkpoint: values.checkpoint,
        expectedSnapshotId: values["expected-snapshot-id"],
        via: values.via ?? "themes",
        baseUrl,
      });
      break;
    case "sync-write":
      result = await syncWrite({
        fileId: values["file-id"],
        file: values.file,
        baseUrl,
      });
      break;
    default:
      throw new Error(`Unknown command: ${command}\n\n${USAGE}`);
  }
  console.log(JSON.stringify(result, null, 2));
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(`error: ${error.message}`);
    process.exitCode = 1;
  });
}
