import {
  tokenCssName,
  validateProject,
  type ProjectDiagnostic,
  type TokenProject,
} from "./project";
import {
  affectedProjectTokens,
  diffProjects,
  type ProjectChange,
  type ProjectTokenImpact,
} from "./project-diff";

export type CompatibilitySeverity = "breaking" | "additive" | "behavioral";
export type CompatibilityBump = "none" | "patch" | "minor" | "major";

export interface ProjectCompatibilityIssue {
  key: string;
  code: string;
  severity: CompatibilitySeverity;
  tokenId?: string;
  collectionId?: string;
  modeId?: string;
  cssName?: string;
  message: string;
}

export interface ProjectCompatibilityReport {
  projectId: string;
  changes: ProjectChange[];
  issues: ProjectCompatibilityIssue[];
  requiredBump: CompatibilityBump;
  diagnostics: ProjectDiagnostic[];
  publishable: boolean;
  impact: ProjectTokenImpact;
}

interface IssueIdentity {
  tokenId?: string;
  collectionId?: string;
  modeId?: string;
  cssName?: string;
}

const compare = (left: string, right: string): number =>
  left < right ? -1 : left > right ? 1 : 0;

const sorted = (values: Iterable<string>): string[] =>
  [...values].sort(compare);

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const stringField = (value: unknown, field: string): string | undefined => {
  const item = record(value)?.[field];
  return typeof item === "string" ? item : undefined;
};

const show = (value: unknown): string =>
  typeof value === "string"
    ? value
    : Array.isArray(value)
      ? value.join("/")
      : (JSON.stringify(value) ?? "undefined");

const publicNameTargets = (project: TokenProject): Map<string, Set<string>> => {
  const names = new Map<string, Set<string>>();
  const add = (name: string, targetId: string): void => {
    const targets = names.get(name) ?? new Set<string>();
    targets.add(targetId);
    names.set(name, targets);
  };
  for (const token of project.tokens) add(tokenCssName(token), token.id);
  for (const alias of project.cssCompatibility) add(alias.name, alias.targetId);
  return names;
};

const namesByTarget = (
  names: Map<string, Set<string>>
): Map<string, Set<string>> => {
  const targets = new Map<string, Set<string>>();
  for (const [name, ids] of names)
    for (const id of ids) {
      const list = targets.get(id) ?? new Set<string>();
      list.add(name);
      targets.set(id, list);
    }
  return targets;
};

const aliasTarget = (value: unknown): string | undefined =>
  typeof value === "string" ? value : stringField(value, "targetId");

/** Read-only release gate: structure changes, diagnostics, bump advice and alias impact. */
export function assessProjectCompatibility(
  before: TokenProject,
  after: TokenProject
): ProjectCompatibilityReport {
  for (const project of [before, after])
    if (project.schemaVersion !== 1)
      throw new Error("Unsupported project schema version");
  const changes = diffProjects(before, after);
  const diagnostics = validateProject(after)
    .map((diagnostic) => ({
      code: diagnostic.code,
      message: diagnostic.message,
      ...(diagnostic.tokenId === undefined
        ? {}
        : { tokenId: diagnostic.tokenId }),
      ...(diagnostic.path === undefined ? {} : { path: diagnostic.path }),
      ...(diagnostic.modeId === undefined ? {} : { modeId: diagnostic.modeId }),
    }))
    .sort((left, right) =>
      compare(JSON.stringify(left), JSON.stringify(right))
    );
  const beforeNames = publicNameTargets(before);
  const afterNames = publicNameTargets(after);
  const beforeTokens = new Set(before.tokens.map((token) => token.id));
  const afterTokens = new Set(after.tokens.map((token) => token.id));

  const issues = new Map<string, ProjectCompatibilityIssue>();
  const addIssue = (
    code: string,
    severity: CompatibilitySeverity,
    message: string,
    identity: IssueIdentity = {}
  ): void => {
    const issue: ProjectCompatibilityIssue = {
      key: JSON.stringify([
        code,
        identity.tokenId ?? "",
        identity.collectionId ?? "",
        identity.modeId ?? "",
        identity.cssName ?? "",
      ]),
      code,
      severity,
      ...(identity.tokenId === undefined ? {} : { tokenId: identity.tokenId }),
      ...(identity.collectionId === undefined
        ? {}
        : { collectionId: identity.collectionId }),
      ...(identity.modeId === undefined ? {} : { modeId: identity.modeId }),
      ...(identity.cssName === undefined ? {} : { cssName: identity.cssName }),
      message,
    };
    issues.set(issue.key, issue);
  };

  for (const change of changes) {
    if (change.entity === "token") {
      if (change.status === "added" && change.field === "")
        addIssue(
          "token-added",
          "additive",
          `Active token added: ${change.entityId}`,
          { tokenId: change.entityId }
        );
      else if (change.status === "removed" && change.field === "")
        addIssue(
          "token-removed",
          "breaking",
          `Active token removed: ${change.entityId}; the stable identity disappears even when CSS names redirect`,
          { tokenId: change.entityId }
        );
      else if (change.field === "collectionId")
        addIssue(
          "token-collection-changed",
          "breaking",
          `Token ${change.entityId} moved from collection ${show(change.before)} to ${show(change.after)}`,
          { tokenId: change.entityId }
        );
      else if (change.field === "type")
        addIssue(
          "token-type-changed",
          "breaking",
          `Token ${change.entityId} type changed from ${show(change.before)} to ${show(change.after)}`,
          { tokenId: change.entityId }
        );
      else if (change.field === "unit")
        addIssue(
          "token-unit-changed",
          "breaking",
          `Token ${change.entityId} unit changed from ${show(change.before)} to ${show(change.after)}`,
          { tokenId: change.entityId }
        );
      else if (change.field === "layer")
        addIssue(
          "token-layer-changed",
          "behavioral",
          `Token ${change.entityId} layer changed from ${show(change.before)} to ${show(change.after)}`,
          { tokenId: change.entityId }
        );
      else if (change.field === "path")
        addIssue(
          "token-path-changed",
          "behavioral",
          `Token ${change.entityId} path changed from ${show(change.before)} to ${show(change.after)}`,
          { tokenId: change.entityId }
        );
      else if (change.field === "cssName")
        addIssue(
          "token-css-name-changed",
          "behavioral",
          `Token ${change.entityId} CSS name changed from ${show(change.before)} to ${show(change.after)}`,
          { tokenId: change.entityId }
        );
      else if (change.field === "valuesByMode")
        addIssue(
          "token-value-changed",
          "behavioral",
          `Token ${change.entityId} value changed for mode ${show(change.modeId)}`,
          { tokenId: change.entityId, modeId: change.modeId }
        );
    } else if (change.entity === "collection") {
      if (change.status === "added" && change.field === "")
        addIssue(
          "collection-added",
          "additive",
          `Collection added: ${change.entityId}`,
          { collectionId: change.entityId }
        );
      else if (change.status === "removed" && change.field === "")
        addIssue(
          "collection-removed",
          "breaking",
          `Collection removed: ${change.entityId}`,
          { collectionId: change.entityId }
        );
      else if (change.field === "axis")
        addIssue(
          "collection-axis-changed",
          "breaking",
          `Collection ${change.entityId} axis changed from ${show(change.before)} to ${show(change.after)}`,
          { collectionId: change.entityId }
        );
      else if (change.field === "name")
        addIssue(
          "collection-name-changed",
          "behavioral",
          `Collection ${change.entityId} name changed from ${show(change.before)} to ${show(change.after)}`,
          { collectionId: change.entityId }
        );
      else if (change.field === "defaultModeId")
        addIssue(
          "collection-default-mode-changed",
          "behavioral",
          `Collection ${change.entityId} default mode changed from ${show(change.before)} to ${show(change.after)}`,
          { collectionId: change.entityId }
        );
      else if (change.field === "modes" && change.status === "added")
        addIssue(
          "mode-added",
          "additive",
          `Mode ${show(stringField(change.after, "name"))} (${show(change.modeId)}) added to collection ${change.entityId}`,
          { collectionId: change.entityId, modeId: change.modeId }
        );
      else if (change.field === "modes" && change.status === "removed")
        addIssue(
          "mode-removed",
          "breaking",
          `Mode ${show(stringField(change.before, "name"))} (${show(change.modeId)}) removed from collection ${change.entityId}`,
          { collectionId: change.entityId, modeId: change.modeId }
        );
      else if (change.field === "modes" && change.status === "changed")
        addIssue(
          "mode-renamed",
          "breaking",
          `Mode ${show(change.modeId)} renamed from ${show(stringField(change.before, "name"))} to ${show(stringField(change.after, "name"))} in collection ${change.entityId}`,
          { collectionId: change.entityId, modeId: change.modeId }
        );
    } else if (
      change.entity === "cssCompatibility" &&
      change.status === "added"
    ) {
      const name = change.entityId;
      if (!beforeNames.has(name)) {
        const target = stringField(change.after, "targetId");
        addIssue(
          "css-compat-added",
          "additive",
          `Compatibility name ${name} added for token ${show(target)}`,
          {
            cssName: name,
            ...(target === undefined ? {} : { tokenId: target }),
          }
        );
      }
    }
    // Tombstones only record retirement; token removal carries the breaking issue.
  }

  const beforeNamesById = namesByTarget(beforeNames);
  for (const id of sorted(
    [...beforeTokens].filter((id) => afterTokens.has(id))
  ))
    for (const name of sorted(beforeNamesById.get(id) ?? []))
      if (!afterNames.get(name)?.has(id))
        addIssue(
          "css-name-removed",
          "breaking",
          `Public CSS name ${name} no longer resolves to token ${id}`,
          { tokenId: id, cssName: name }
        );

  const candidates = new Set<string>();
  for (const change of changes) {
    if (change.entity === "token" || change.entity === "tombstone")
      candidates.add(change.entityId);
    else if (change.entity === "collection") {
      for (const project of [before, after])
        for (const token of project.tokens)
          if (token.collectionId === change.entityId) candidates.add(token.id);
    } else {
      const previous = aliasTarget(change.before);
      const current = aliasTarget(change.after);
      if (previous !== undefined) candidates.add(previous);
      if (current !== undefined) candidates.add(current);
    }
  }

  const beforeImpact = affectedProjectTokens(before, [...candidates]);
  const afterImpact = affectedProjectTokens(after, [...candidates]);
  const directTokenIds = sorted(
    new Set([...beforeImpact.directTokenIds, ...afterImpact.directTokenIds])
  );
  const direct = new Set(directTokenIds);
  const dependentTokenIds = sorted(
    new Set(
      [
        ...beforeImpact.dependentTokenIds,
        ...afterImpact.dependentTokenIds,
      ].filter((id) => !direct.has(id))
    )
  );
  const componentTokenIds = sorted(
    new Set([
      ...beforeImpact.componentTokenIds,
      ...afterImpact.componentTokenIds,
    ])
  );

  const severityBump: Record<CompatibilitySeverity, CompatibilityBump> = {
    breaking: "major",
    additive: "minor",
    behavioral: "patch",
  };
  const bumpRank: Record<CompatibilityBump, number> = {
    none: 0,
    patch: 1,
    minor: 2,
    major: 3,
  };
  let requiredBump: CompatibilityBump = "none";
  for (const issue of issues.values()) {
    const candidate = severityBump[issue.severity];
    if (bumpRank[candidate] > bumpRank[requiredBump]) requiredBump = candidate;
  }

  return {
    projectId: after.id,
    changes,
    issues: [...issues.values()].sort((left, right) =>
      compare(left.key, right.key)
    ),
    requiredBump,
    diagnostics,
    publishable: diagnostics.length === 0,
    impact: { directTokenIds, dependentTokenIds, componentTokenIds },
  };
}
