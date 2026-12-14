#!/usr/bin/env node
// ALD Design System alignment client for the ThemeCat Companion (Base workspace).
// Routes and field names mirror packages/companion/src/server.mjs and
// workspace-git-actions.mjs exactly.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import {
  loadProject,
  resolveDefaultProjectPath,
  summarizeProject,
} from "./token-helper.mjs";

export const DEFAULT_BASE_URL = "http://127.0.0.1:4318";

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

/** feat/ald-<slug> from any designer-facing component name. */
export function sanitizeBranchName(name) {
  const slug = String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/^feat\/ald-/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) throw new Error("branch name is empty after sanitization");
  return `feat/ald-${slug}`;
}

/** Three-file (Color + Token + Components) assistant health, per f09b8024 & three-file-assistant. */
export function analyzeAssistants(
  { files = [], bindings = {} },
  themes = [],
  workspaces = []
) {
  const issues = [];
  const validTargetIds = new Set([
    ...themes.map((theme) => theme.id),
    ...workspaces.map((workspace) => workspace.id),
  ]);
  const byRole = {};
  for (const file of files) {
    const role = file.boundRole;
    if (role) (byRole[role] ??= []).push(file);
    if (file.initialized && file.boundThemeId == null)
      issues.push({
        code: "unbound-theme",
        fileId: file.id,
        message: `Assistant ${file.name ?? file.id} is initialized but bound to no theme/workspace`,
      });
    if (
      file.boundThemeId != null &&
      validTargetIds.size > 0 &&
      !validTargetIds.has(file.boundThemeId)
    )
      issues.push({
        code: "stale-bound-theme",
        fileId: file.id,
        message: `boundThemeId ${file.boundThemeId} no longer exists — rebind via /sync/assistants/select`,
      });
    if (
      file.rebindReport &&
      JSON.stringify(file.rebindReport).includes("unbound-alias-target")
    )
      issues.push({
        code: "unbound-alias-target",
        fileId: file.id,
        message: `Rebind report for ${file.name ?? file.id} contains blocked unbound-alias-target entries`,
      });
  }
  for (const [role, holders] of Object.entries(byRole)) {
    if (holders.length > 1)
      issues.push({
        code: "duplicate-role-binding",
        role,
        message: `Role "${role}" is held by ${holders.length} files: ${holders
          .map((file) => file.id)
          .join(", ")}`,
      });
  }
  const color = byRole.color?.[0];
  const token = byRole.token?.[0];
  const component = byRole.component?.[0];
  if (color && component) {
    if (component.linkedColorFileId && component.linkedColorFileId !== color.id)
      issues.push({
        code: "dual-file-link-mismatch",
        message: `Components file links color file ${component.linkedColorFileId}, but the bound Color assistant is ${color.id}`,
      });
    if (
      color.linkedComponentFileId &&
      color.linkedComponentFileId !== component.id
    )
      issues.push({
        code: "dual-file-link-mismatch",
        message: `Color file links components file ${color.linkedComponentFileId}, but the bound Components assistant is ${component.id}`,
      });
  }
  if (
    token &&
    color &&
    token.linkedColorFileId &&
    token.linkedColorFileId !== color.id
  ) {
    issues.push({
      code: "dual-file-link-mismatch",
      message: `Token file links color file ${token.linkedColorFileId}, but the bound Color assistant is ${color.id}`,
    });
  }
  if (
    token &&
    component &&
    token.linkedComponentFileId &&
    token.linkedComponentFileId !== component.id
  ) {
    issues.push({
      code: "dual-file-link-mismatch",
      message: `Token file links components file ${token.linkedComponentFileId}, but the bound Components assistant is ${component.id}`,
    });
  }
  if (!color)
    issues.push({
      code: "missing-color-assistant",
      message:
        "No Color assistant is currently connected — Color writeback is unavailable",
    });
  if (!component)
    issues.push({
      code: "missing-component-assistant",
      message:
        "No Components assistant is currently connected — component-token/layer writeback via plugin is unavailable until connected",
    });
  const collectionOwners = new Map();
  for (const file of files) {
    for (const [name, key] of Object.entries(file.collectionKeys ?? {})) {
      const normalized = name.trim().toLowerCase();
      const owner = collectionOwners.get(normalized);
      if (owner && owner.key !== key)
        issues.push({
          code: "duplicate-remote-collection",
          message: `Collection "${name}" appears with different keys (${owner.key} vs ${key}) — collapse duplicates before aliasing`,
        });
      else collectionOwners.set(normalized, { key, fileId: file.id });
    }
  }
  return { files, bindings, issues };
}

/** Component-token aliases whose target no longer exists in the Base project. */
export function auditProjectAliases(project) {
  const ids = new Set(project.tokens.map((token) => token.id));
  const issues = [];
  for (const token of project.tokens) {
    for (const [modeId, value] of Object.entries(token.valuesByMode)) {
      if (value?.kind === "alias" && !ids.has(value.targetId))
        issues.push({
          code: "unbound-alias-target",
          tokenId: token.id,
          path: token.path.join("/"),
          modeId,
          message: `Alias target ${value.targetId} does not exist`,
        });
    }
  }
  return issues;
}

function ledgerSummary(ledger) {
  const entries = Object.entries(ledger?.entries ?? {});
  const issues = [];
  for (const [key, entry] of entries) {
    if (entry?.ignoreLedger === true)
      issues.push({
        code: "stale-ledger-entry",
        key,
        message: `Ledger entry "${key}" was written with ignoreLedger — re-prepare the capture to refresh it`,
      });
    if (JSON.stringify(entry ?? {}).includes("unbound-alias-target"))
      issues.push({
        code: "unbound-alias-target",
        key,
        message: `Ledger entry "${key}" is blocked on an unbound alias target`,
      });
  }
  return {
    revision: ledger?.revision ?? null,
    source: ledger?.source ?? null,
    entryCount: entries.length,
    issues,
  };
}

function workspaceSummary(doc) {
  return {
    id: doc.id,
    name: doc.name,
    root: doc.root,
    revision: doc.revision,
    sourceRevision: doc.sourceRevision,
    currentSourceRevision: doc.currentSourceRevision,
    sourceChanged: doc.sourceChanged,
    hasChanges: doc.hasChanges,
    diagnostics: doc.diagnostics ?? [],
  };
}

export async function inspect({ workspace, baseUrl, projectPath } = {}) {
  const health = await companionRequest("/health", { baseUrl });
  const themes = await companionRequest("/themes", { baseUrl });
  const workspaces = await companionRequest("/workspaces", { baseUrl });
  const assistants = analyzeAssistants(
    await companionRequest("/sync/assistants", { baseUrl }),
    themes,
    workspaces
  );
  const issues = [...assistants.issues];
  let workspaceDoc;
  let git;
  let ledger;
  const id =
    workspace ?? (workspaces.length === 1 ? workspaces[0].id : undefined);
  if (id) {
    const doc = await companionRequest(
      `/workspaces/${encodeURIComponent(id)}`,
      { baseUrl }
    );
    workspaceDoc = workspaceSummary(doc);
    if (doc.sourceChanged)
      issues.push({
        code: "source-changed",
        message:
          "Workspace source drifted from the draft baseline — resolve before preparing Git actions",
      });
    git = await companionRequest(
      `/workspaces/${encodeURIComponent(id)}/git/status`,
      { baseUrl }
    );
    if (git.branch === "main" && git.dirty)
      issues.push({
        code: "main-branch-dirty",
        message:
          "Base worktree is dirty on main — use protect-branch before exporting",
      });
    ledger = ledgerSummary(
      (
        await companionRequest(
          `/workspaces/${encodeURIComponent(id)}/figma/ledger`,
          { baseUrl }
        )
      ).ledger
    );
    issues.push(...ledger.issues);
  }
  let project;
  try {
    let resolvedProjectPath = projectPath;
    if (!resolvedProjectPath) {
      const candidate = resolveDefaultProjectPath();
      if (existsSync(candidate)) {
        resolvedProjectPath = candidate;
      } else if (workspaceDoc?.root) {
        resolvedProjectPath = join(
          workspaceDoc.root,
          "packages",
          "tokens",
          "source",
          "theme-engine",
          "ald.project.json"
        );
      } else {
        resolvedProjectPath = candidate;
      }
    }
    const loaded = await loadProject(resolvedProjectPath);
    project = summarizeProject(loaded);
    issues.push(...auditProjectAliases(loaded));
  } catch (error) {
    issues.push({
      code: "project-unreadable",
      message: `Could not read the Base project: ${error.message}`,
    });
  }
  return {
    health,
    workspaces,
    workspace: workspaceDoc ?? null,
    git: git ?? null,
    assistants: { files: assistants.files, bindings: assistants.bindings },
    ledger: ledger ?? null,
    project: project ?? null,
    issues,
  };
}

async function readWorkspace(id, baseUrl) {
  if (!id) throw new Error("--workspace is required");
  return companionRequest(`/workspaces/${encodeURIComponent(id)}`, { baseUrl });
}

function assertNoSourceDrift(doc) {
  if (doc.sourceChanged)
    throw new Error(
      "source-changed: the workspace source drifted from the draft baseline. " +
        "Reload and resolve the drift before writing or committing."
    );
}

export async function applyDraft({
  workspace,
  file,
  authoringFile,
  expectedRevision,
  proposalId,
  acceptKeys,
  baseUrl,
}) {
  const doc = await readWorkspace(workspace, baseUrl);
  const revision = expectedRevision ?? doc.revision;
  if (proposalId) {
    if (!Array.isArray(acceptKeys) || acceptKeys.length === 0)
      throw new Error("--accept-keys is required when accepting a proposal");
    return companionRequest(
      `/workspaces/${encodeURIComponent(workspace)}/figma/proposals/${encodeURIComponent(proposalId)}/accept`,
      {
        method: "POST",
        body: { acceptKeys, expectedRevision: revision },
        baseUrl,
      }
    );
  }
  if (!file) throw new Error("--file is required");
  assertNoSourceDrift(doc);
  const project = JSON.parse(await readFile(file, "utf8"));
  const body = { project, expectedRevision: revision };
  if (authoringFile !== undefined)
    body.authoring = JSON.parse(await readFile(authoringFile, "utf8"));
  return companionRequest(
    `/workspaces/${encodeURIComponent(workspace)}/draft`,
    { method: "PUT", body, baseUrl }
  );
}

export async function protectBranch({ workspace, branch, baseUrl }) {
  if (!workspace) throw new Error("--workspace is required");
  if (!branch) throw new Error("--branch is required");
  const git = await companionRequest(
    `/workspaces/${encodeURIComponent(workspace)}/git/status`,
    { baseUrl }
  );
  if (git.branch && git.branch !== "main" && !git.detached)
    return { status: "already-protected", branch: git.branch };
  const branchName = sanitizeBranchName(branch);
  const doc = await readWorkspace(workspace, baseUrl);
  assertNoSourceDrift(doc);
  const plan = await companionRequest(
    `/workspaces/${encodeURIComponent(workspace)}/git/prepare-branch`,
    {
      method: "POST",
      body: {
        branchName,
        expectedRevision: doc.revision,
        expectedSourceRevision: doc.currentSourceRevision,
      },
      baseUrl,
    }
  );
  const result = await companionRequest(
    `/workspaces/${encodeURIComponent(workspace)}/git/execute-branch`,
    { method: "POST", body: { planId: plan.planId, confirm: true }, baseUrl }
  );
  return { status: result.status, branchName, result };
}

export async function exportAndCommit({ workspace, message, paths, baseUrl }) {
  if (!message) throw new Error("--message is required");
  let doc = await readWorkspace(workspace, baseUrl);
  assertNoSourceDrift(doc);
  if (!doc.hasChanges) return { status: "nothing-to-commit" };
  const exported = await companionRequest(
    `/workspaces/${encodeURIComponent(workspace)}/export`,
    {
      method: "POST",
      body: {
        expectedRevision: doc.revision,
        expectedSourceRevision: doc.currentSourceRevision,
        confirm: true,
      },
      baseUrl,
    }
  );
  doc = await readWorkspace(workspace, baseUrl);
  const plan = await companionRequest(
    `/workspaces/${encodeURIComponent(workspace)}/git/prepare-commit`,
    {
      method: "POST",
      body: {
        message,
        ...(paths === undefined ? {} : { paths }),
        expectedRevision: doc.revision,
        expectedSourceRevision: doc.currentSourceRevision,
      },
      baseUrl,
    }
  );
  const commit = await companionRequest(
    `/workspaces/${encodeURIComponent(workspace)}/git/execute-commit`,
    { method: "POST", body: { planId: plan.planId, confirm: true }, baseUrl }
  );
  return { export: exported, commit };
}

export async function writeFigma({ fileId, file, baseUrl }) {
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

const USAGE = `ald-align — ALD Base workspace alignment via the ThemeCat Companion

Usage: node ald-align.mjs <command> [options]

Commands:
  inspect [--workspace <id>] [--project <path>]
      Companion health, workspaces, dual-file assistant bindings, Git status,
      Figma ledger, and Base project summary (never dumps the full project)
  apply-draft --workspace <id> --file <project.json> [--authoring <json>]
              [--expected-revision <rev>]
      PUT /workspaces/:id/draft preserving expectedRevision
  apply-draft --workspace <id> --proposal <proposalId> --accept-keys <k1,k2>
              [--expected-revision <rev>]
      Accept a prepared Figma proposal instead
  protect-branch --workspace <id> --branch <name>
      If on main: prepare-branch + execute-branch feat/ald-<slug> (confirm:true)
  export-and-commit --workspace <id> --message <msg> [--paths <p1,p2>]
      POST export, then prepare-commit + execute-commit (confirm:true)
  write-figma --file-id <id> --file <updates.json>
      POST /sync/assistants/write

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
      workspace: { type: "string" },
      branch: { type: "string" },
      message: { type: "string" },
      paths: { type: "string" },
      file: { type: "string" },
      authoring: { type: "string" },
      "file-id": { type: "string" },
      "expected-revision": { type: "string" },
      proposal: { type: "string" },
      "accept-keys": { type: "string" },
      "base-url": { type: "string" },
      project: { type: "string" },
    },
    strict: true,
    allowPositionals: false,
  });
  const baseUrl = values["base-url"];
  let result;
  switch (command) {
    case "inspect":
      result = await inspect({
        workspace: values.workspace,
        baseUrl,
        projectPath: values.project,
      });
      break;
    case "apply-draft":
      result = await applyDraft({
        workspace: values.workspace,
        file: values.file,
        authoringFile: values.authoring,
        expectedRevision: values["expected-revision"],
        proposalId: values.proposal,
        acceptKeys: values["accept-keys"]
          ?.split(",")
          .map((key) => key.trim())
          .filter(Boolean),
        baseUrl,
      });
      break;
    case "protect-branch":
      result = await protectBranch({
        workspace: values.workspace,
        branch: values.branch,
        baseUrl,
      });
      break;
    case "export-and-commit":
      result = await exportAndCommit({
        workspace: values.workspace,
        message: values.message,
        paths: values.paths
          ?.split(",")
          .map((path) => path.trim())
          .filter(Boolean),
        baseUrl,
      });
      break;
    case "write-figma":
      result = await writeFigma({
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
