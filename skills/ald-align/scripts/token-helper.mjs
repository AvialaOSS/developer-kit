#!/usr/bin/env node
// Offline token lookup and component-token drafting against ald.project.json.
// Never load the 1MB+ Base project into LLM context — query it through this CLI.
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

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

export const FLOAT_EPSILON = 1e-5;

export function nearlyEqual(a, b, epsilon = FLOAT_EPSILON) {
  return (
    typeof a === "number" &&
    typeof b === "number" &&
    Number.isFinite(a) &&
    Number.isFinite(b) &&
    Math.abs(a - b) <= epsilon
  );
}

export function literalsNearlyEqual(a, b, epsilon = FLOAT_EPSILON) {
  if (typeof a === "number" || typeof b === "number")
    return nearlyEqual(a, b, epsilon);
  if (Array.isArray(a) && Array.isArray(b))
    return (
      a.length === b.length &&
      a.every((item, index) => literalsNearlyEqual(item, b[index], epsilon))
    );
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keys = ["r", "g", "b", "a"];
    return keys.every((key) => nearlyEqual(a[key], b[key], epsilon));
  }
  return a === b;
}

export function tokenCssName(token) {
  return (
    token.cssName ??
    "--" +
      token.path
        .join("-")
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .toLowerCase()
  );
}

export async function loadProject(projectPath = resolveDefaultProjectPath()) {
  const project = JSON.parse(await readFile(projectPath, "utf8"));
  if (
    project?.schemaVersion !== 1 ||
    !Array.isArray(project.collections) ||
    !Array.isArray(project.tokens)
  )
    throw new Error(`Not a TokenProject document: ${projectPath}`);
  return project;
}

export function collectionByName(project, name) {
  const needle = String(name ?? "").toLowerCase();
  return project.collections.find(
    (collection) => collection.name.toLowerCase() === needle
  );
}

/** Resolve a token by id, "collection/path", or a unique bare path. */
export function findToken(project, ref) {
  if (typeof ref !== "string" || !ref.trim()) return undefined;
  const needle = ref.trim();
  const byId = project.tokens.find((token) => token.id === needle);
  if (byId) return byId;
  const collectionsById = new Map(
    project.collections.map((collection) => [collection.id, collection])
  );
  const normalized = needle.toLowerCase();
  const matches = project.tokens.filter((token) => {
    const path = token.path.join("/").toLowerCase();
    if (path === normalized) return true;
    const collection = collectionsById.get(token.collectionId);
    return (
      collection !== undefined &&
      `${collection.name.toLowerCase()}/${path}` === normalized
    );
  });
  if (matches.length > 1)
    throw new Error(
      `Ambiguous token reference "${needle}" — qualify it with the collection name`
    );
  return matches[0];
}

function defaultValue(project, token) {
  const collection = project.collections.find(
    (item) => item.id === token.collectionId
  );
  return token.valuesByMode[collection?.defaultModeId];
}

function describeValue(project, token, value) {
  if (!value || typeof value !== "object") return value ?? null;
  if (value.kind === "alias") {
    const target = project.tokens.find((item) => item.id === value.targetId);
    return {
      kind: "alias",
      targetId: value.targetId,
      targetPath: target ? target.path.join("/") : null,
    };
  }
  if (value.kind === "literal") return { kind: "literal", value: value.value };
  return { kind: value.kind };
}

function tokenRow(project, token) {
  const collection = project.collections.find(
    (item) => item.id === token.collectionId
  );
  return {
    id: token.id,
    path: token.path.join("/"),
    cssName: tokenCssName(token),
    layer: token.layer,
    type: token.type,
    ...(token.unit === undefined ? {} : { unit: token.unit }),
    collection: collection?.name ?? token.collectionId,
    value: describeValue(project, token, defaultValue(project, token)),
    ...(token.description === undefined
      ? {}
      : { description: token.description }),
  };
}

export function summarizeProject(project) {
  const layerCounts = {};
  const perCollection = {};
  const componentNames = new Set();
  for (const token of project.tokens) {
    layerCounts[token.layer] = (layerCounts[token.layer] ?? 0) + 1;
    perCollection[token.collectionId] =
      (perCollection[token.collectionId] ?? 0) + 1;
    if (token.layer === "component") componentNames.add(token.path[0]);
  }
  return {
    id: project.id,
    draftRevision: project.draftRevision,
    tokenCount: project.tokens.length,
    layerCounts,
    collections: project.collections.map((collection) => ({
      id: collection.id,
      name: collection.name,
      axis: collection.axis,
      modes: collection.modes.map((mode) => mode.name),
      defaultModeId: collection.defaultModeId,
      tokenCount: perCollection[collection.id] ?? 0,
    })),
    components: [...componentNames].sort(),
  };
}

export function searchTokens(project, { query, collection } = {}) {
  const needle = query?.trim().toLowerCase();
  const collectionFilter = collection?.trim().toLowerCase();
  const collectionsById = new Map(
    project.collections.map((item) => [item.id, item])
  );
  const matches = [];
  for (const token of project.tokens) {
    const collectionName = collectionsById.get(token.collectionId)?.name ?? "";
    if (collectionFilter && collectionName.toLowerCase() !== collectionFilter)
      continue;
    const path = token.path.join("/").toLowerCase();
    const cssName = tokenCssName(token);
    if (
      needle &&
      !path.includes(needle) &&
      !cssName.includes(needle) &&
      !(token.description ?? "").toLowerCase().includes(needle)
    )
      continue;
    matches.push(tokenRow(project, token));
  }
  return { count: matches.length, tokens: matches };
}

export function listComponentTokens(project, component) {
  if (!component || !component.trim())
    throw new Error("--component is required");
  const needle = component.trim().toLowerCase();
  const matches = project.tokens
    .filter(
      (token) =>
        token.layer === "component" && token.path[0]?.toLowerCase() === needle
    )
    .map((token) => tokenRow(project, token));
  return { component: needle, count: matches.length, tokens: matches };
}

const TOKEN_TYPES = [
  "color",
  "number",
  "string",
  "boolean",
  "duration",
  "cubicBezier",
];
const NUMBER_UNITS = ["px", "rem", "ratio", "fontWeight", "scalar"];

function checkLiteral(type, unit, value) {
  if (type === "string") return typeof value === "string";
  if (type === "boolean") return typeof value === "boolean";
  if (type === "number" || type === "duration") {
    if (typeof value !== "number" || !Number.isFinite(value)) return false;
    if (type === "duration") return value >= 0;
    if (unit === "ratio") return value >= 0 && value <= 1;
    if (unit === "fontWeight") return value >= 1 && value <= 1000;
    return true;
  }
  if (type === "cubicBezier")
    return (
      Array.isArray(value) &&
      value.length === 4 &&
      value.every(Number.isFinite) &&
      value[0] >= 0 &&
      value[0] <= 1 &&
      value[2] >= 0 &&
      value[2] <= 1
    );
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    [value.r, value.g, value.b, value.a].every(
      (channel) => Number.isFinite(channel) && channel >= 0 && channel <= 1
    )
  );
}

/**
 * Draft component-level TokenProject entries following the ALD taxonomy
 * [component, category, variant, slot-state] in the componentToken collection.
 * spec: { component, tokens: [{ path, type, unit?, alias? | value?, description? }] }
 */
export function draftComponentTokens(project, spec) {
  const issues = [];
  const warnings = [];
  const fail = (message) => issues.push(message);
  if (!spec || typeof spec !== "object" || Array.isArray(spec))
    throw new Error("draft spec must be a JSON object");
  const component = spec.component;
  if (typeof component !== "string" || !/^[a-z][a-z0-9-]*$/.test(component))
    fail(
      `component must be a kebab-case slug, got: ${JSON.stringify(component)}`
    );
  if (!Array.isArray(spec.tokens) || spec.tokens.length === 0)
    fail("spec.tokens must be a non-empty array");
  const collection = collectionByName(project, "componentToken");
  if (!collection) fail("Base project has no componentToken collection");
  if (issues.length)
    throw new Error(`Invalid draft spec:\n- ${issues.join("\n- ")}`);

  const existingPaths = new Set(
    project.tokens
      .filter((token) => token.collectionId === collection.id)
      .map((token) => token.path.join("/"))
  );
  const existingCssNames = new Set([
    ...project.tokens.map((token) => tokenCssName(token)),
    ...(project.cssCompatibility ?? []).map((alias) => alias.name),
  ]);
  const draftedPaths = new Set();
  const draftedCssNames = new Set();
  const tokens = [];

  for (const [index, entry] of spec.tokens.entries()) {
    const label = `tokens[${index}]`;
    const rawPath =
      typeof entry?.path === "string" ? entry.path.split("/") : entry?.path;
    if (
      !Array.isArray(rawPath) ||
      rawPath.length !== 4 ||
      rawPath.some(
        (part) => typeof part !== "string" || !part.trim() || part.includes("/")
      )
    ) {
      fail(
        `${label}: path must be [component, category, variant, slot-state] (4 non-empty parts)`
      );
      continue;
    }
    if (rawPath[0] !== component)
      fail(`${label}: path[0] must equal spec.component ("${component}")`);
    const pathKey = rawPath.join("/");
    if (existingPaths.has(pathKey))
      fail(`${label}: token already exists in Base: ${pathKey}`);
    if (draftedPaths.has(pathKey))
      fail(`${label}: duplicate path within draft: ${pathKey}`);
    draftedPaths.add(pathKey);
    const type = entry.type;
    if (!TOKEN_TYPES.includes(type))
      fail(`${label}: invalid type ${JSON.stringify(type)}`);
    const unit = entry.unit;
    if (type === "number" && !NUMBER_UNITS.includes(unit ?? ""))
      fail(
        `${label}: number tokens require a unit (${NUMBER_UNITS.join(", ")})`
      );
    if (type !== "number" && unit !== undefined)
      fail(`${label}: only number tokens may declare a unit`);
    const cssName = tokenCssName({ path: rawPath, cssName: entry.cssName });
    if (!/^--[a-z][a-z0-9-]*$/.test(cssName))
      fail(`${label}: invalid CSS name ${cssName}`);
    if (existingCssNames.has(cssName) || draftedCssNames.has(cssName))
      fail(`${label}: CSS name collision: ${cssName}`);
    draftedCssNames.add(cssName);

    const hasAlias = entry.alias !== undefined;
    const hasValue = entry.value !== undefined;
    if (hasAlias === hasValue) {
      fail(`${label}: provide exactly one of alias or value`);
      continue;
    }
    if (entry.alpha !== undefined) {
      if (type !== "color" || !hasAlias) {
        fail(`${label}: alpha is only supported on color alias tokens`);
        continue;
      }
      if (
        typeof entry.alpha !== "number" ||
        !Number.isFinite(entry.alpha) ||
        entry.alpha < 0 ||
        entry.alpha > 1
      ) {
        fail(`${label}: alpha must be a finite number between 0 and 1`);
        continue;
      }
    }
    let value;
    if (hasAlias) {
      let target;
      try {
        target = findToken(project, entry.alias);
      } catch (error) {
        fail(`${label}: ${error.message}`);
        continue;
      }
      if (!target) {
        fail(
          `${label}: unbound-alias-target — no Base token matches "${entry.alias}"`
        );
        continue;
      }
      if (target.type !== type || target.unit !== unit)
        fail(
          `${label}: alias target ${target.path.join("/")} is ${target.type}` +
            `${target.unit ? `/${target.unit}` : ""}, incompatible with ${type}` +
            `${unit ? `/${unit}` : ""}`
        );
      value =
        entry.alpha !== undefined && entry.alpha < 1
          ? {
              kind: "colorWithAlpha",
              color: { kind: "alias", targetId: target.id },
              alpha: { kind: "literal", value: entry.alpha },
            }
          : { kind: "alias", targetId: target.id };
    } else {
      if (!checkLiteral(type, unit, entry.value)) {
        fail(
          `${label}: literal does not match type ${type}${unit ? `/${unit}` : ""}`
        );
        continue;
      }
      value = { kind: "literal", value: entry.value };
      if (type === "color") {
        for (const token of project.tokens) {
          if (token.type !== "color" || token.layer === "component") continue;
          const existing = defaultValue(project, token);
          if (
            existing?.kind === "literal" &&
            literalsNearlyEqual(existing.value, entry.value)
          ) {
            warnings.push(
              `${pathKey}: literal matches ${token.path.join("/")} within ` +
                `${FLOAT_EPSILON} — prefer an alias`
            );
            break;
          }
        }
      }
    }
    tokens.push({
      id: `token_${randomUUID()}`,
      collectionId: collection.id,
      path: rawPath,
      layer: "component",
      type,
      ...(unit === undefined ? {} : { unit }),
      ...(entry.cssName === undefined ? {} : { cssName: entry.cssName }),
      ...(entry.description === undefined
        ? {}
        : { description: entry.description }),
      valuesByMode: Object.fromEntries(
        collection.modes.map((mode) => [mode.id, value])
      ),
    });
  }
  if (issues.length)
    throw new Error(`Invalid draft spec:\n- ${issues.join("\n- ")}`);
  return { collectionId: collection.id, tokens, warnings };
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

const USAGE = `token-helper — offline Base token lookup and component-token drafting

Usage: node token-helper.mjs <command> [options]

Commands:
  summary                             Project/collection/layer overview
  search --query <q> [--collection <name>]
                                      Search tokens by path, CSS name, description
  list-component --component <name>   List component-layer tokens for one component
  draft --spec <json-file|->          Validate and generate componentToken entries
                                      (spec: {component, tokens:[{path,type,unit?,alias?|value?}]})

Options:
  --project <path>   TokenProject JSON (default: Base ald.project.json, read-only)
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
      project: { type: "string" },
      query: { type: "string" },
      collection: { type: "string" },
      component: { type: "string" },
      spec: { type: "string" },
    },
    strict: true,
    allowPositionals: false,
  });
  const project = await loadProject(values.project ?? DEFAULT_PROJECT_PATH);
  let result;
  switch (command) {
    case "summary":
      result = summarizeProject(project);
      break;
    case "search":
      result = searchTokens(project, {
        query: values.query,
        collection: values.collection,
      });
      break;
    case "list-component":
      result = listComponentTokens(project, values.component);
      break;
    case "draft": {
      if (!values.spec) throw new Error("--spec is required");
      const text =
        values.spec === "-"
          ? await readStdin()
          : await readFile(values.spec, "utf8");
      result = draftComponentTokens(project, JSON.parse(text));
      break;
    }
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
