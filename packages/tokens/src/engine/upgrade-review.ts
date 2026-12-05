import type {
  NumberUnit,
  ProjectToken,
  TokenProject,
  TokenType,
  TokenValue,
} from "./project";
import {
  validateThemeOverlay,
  type ProjectRelease,
  type ThemeOverlay,
  type ThemeUpgradeDecisions,
} from "./project-theme";

export type UpgradeConflictKind =
  | "token-missing"
  | "token-incompatible"
  | "alias-missing"
  | "alias-incompatible"
  | "mode-missing";

export interface UpgradeConflict {
  kind: UpgradeConflictKind;
  /** Token that must be replaced, or the missing/incompatible alias target. */
  tokenId: string;
  /** Present only for `mode-missing`; the override mode that disappeared. */
  modeId?: string;
  /** Retained overrides that depend on this token. */
  affectedOverrides: { tokenId: string; modeId: string }[];
  message: string;
}

export interface UpgradeCandidate {
  tokenId: string;
  path: string;
  type: TokenType;
  unit?: NumberUnit;
}

export interface UpgradeReview {
  conflicts: UpgradeConflict[];
  /** Compatible replacement targets keyed by conflicted token ID. */
  candidates: Record<string, UpgradeCandidate[]>;
  unresolved: UpgradeConflict[];
  complete: boolean;
  issues: string[];
}

interface NormalizedDecisions {
  tokenReplacements: Record<string, string>;
  modeReplacements: Record<string, string>;
  dropOverrides: { tokenId: string; modeId: string }[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function mapping(value: unknown, path: string): Record<string, string> {
  if (value === undefined) return {};
  if (!isRecord(value)) throw new Error(`Invalid object at ${path}`);
  const result: Record<string, string> = {};
  for (const [key, target] of Object.entries(value)) {
    if (!key.trim() || typeof target !== "string" || !target.trim())
      throw new Error(`Invalid string at ${path}.${key}`);
    result[key] = target;
  }
  return result;
}
function normalizeDecisions(input: ThemeUpgradeDecisions): NormalizedDecisions {
  if (!isRecord(input)) throw new Error("Invalid decisions object");
  for (const key of Object.keys(input))
    if (
      !["tokenReplacements", "modeReplacements", "dropOverrides"].includes(key)
    )
      throw new Error(`Unknown field: decisions.${key}`);
  const dropOverrides: { tokenId: string; modeId: string }[] = [];
  if (input.dropOverrides !== undefined) {
    if (!Array.isArray(input.dropOverrides))
      throw new Error("Invalid array at decisions.dropOverrides");
    for (const [index, item] of input.dropOverrides.entries()) {
      if (!isRecord(item))
        throw new Error(`Invalid object at decisions.dropOverrides[${index}]`);
      for (const key of Object.keys(item))
        if (!["tokenId", "modeId"].includes(key))
          throw new Error(
            `Unknown field: decisions.dropOverrides[${index}].${key}`
          );
      if (
        typeof item.tokenId !== "string" ||
        !item.tokenId.trim() ||
        typeof item.modeId !== "string" ||
        !item.modeId.trim()
      )
        throw new Error(`Invalid string at decisions.dropOverrides[${index}]`);
      dropOverrides.push({ tokenId: item.tokenId, modeId: item.modeId });
    }
  }
  return {
    tokenReplacements: mapping(
      input.tokenReplacements,
      "decisions.tokenReplacements"
    ),
    modeReplacements: mapping(input.modeReplacements, "decisions.modeReplacements"),
    dropOverrides,
  };
}

/** Replaces only when both the token type and the unit match. */
export function isCompatibleUpgradeCandidate(
  source: Pick<ProjectToken, "type" | "unit">,
  target: Pick<ProjectToken, "type" | "unit">
): boolean {
  return source.type === target.type && source.unit === target.unit;
}

/** Lists target tokens that can safely stand in for a source token. */
export function findUpgradeCandidates(
  source: Pick<ProjectToken, "type" | "unit">,
  target: TokenProject
): UpgradeCandidate[] {
  return target.tokens
    .filter((token) => isCompatibleUpgradeCandidate(source, token))
    .map((token) => ({
      tokenId: token.id,
      path: token.path.join("/"),
      type: token.type,
      ...(token.unit === undefined ? {} : { unit: token.unit }),
    }))
    .sort(
      (left, right) =>
        left.path.localeCompare(right.path) ||
        left.tokenId.localeCompare(right.tokenId)
    );
}

function collectAliasTargets(value: TokenValue, result: Set<string>): void {
  if (!value || typeof value !== "object") return;
  if (value.kind === "alias") result.add(value.targetId);
  if (value.kind === "colorWithAlpha") {
    collectAliasTargets(value.color, result);
    collectAliasTargets(value.alpha, result);
  }
}

function retainedOverrides(
  overlay: ThemeOverlay,
  decisions: NormalizedDecisions
): ThemeOverlay["overrides"] {
  const dropped = new Set(
    decisions.dropOverrides.map((item) => `${item.tokenId}:${item.modeId}`)
  );
  return overlay.overrides.filter(
    (item) => !dropped.has(`${item.tokenId}:${item.modeId}`)
  );
}

/**
 * Derives the structured conflicts and compatible replacements behind `upgradeTheme`.
 * The host renders this review; `upgradeTheme` remains the atomic commit path.
 */
export function reviewThemeUpgrade(
  theme: ThemeOverlay,
  from: ProjectRelease,
  to: ProjectRelease,
  decisions: ThemeUpgradeDecisions = {}
): UpgradeReview {
  const issues: string[] = [];
  let overlay: ThemeOverlay;
  let normalized: NormalizedDecisions;
  try {
    overlay = validateThemeOverlay(JSON.parse(JSON.stringify(theme)));
    normalized = normalizeDecisions(decisions);
  } catch (error) {
    return {
      conflicts: [],
      candidates: {},
      unresolved: [],
      complete: false,
      issues: [error instanceof Error ? error.message : String(error)],
    };
  }
  if (from.projectId !== to.projectId)
    issues.push("Cannot upgrade to a different base project");
  if (from.version === to.version && from.contentHash !== to.contentHash)
    issues.push(
      "Conflicting immutable release: the same project version has different content"
    );
  const sourceTokens = new Map(
    from.project.tokens.map((token) => [token.id, token])
  );
  const targetTokens = new Map(
    to.project.tokens.map((token) => [token.id, token])
  );
  const targetCollections = new Map(
    to.project.collections.map((collection) => [collection.id, collection])
  );
  const conflicts = new Map<string, UpgradeConflict>();
  const add = (
    kind: UpgradeConflictKind,
    tokenId: string,
    modeId: string | undefined,
    affected: { tokenId: string; modeId: string },
    message: string
  ): void => {
    const key = `${kind}:${tokenId}:${modeId ?? ""}`;
    const existing = conflicts.get(key);
    if (existing) {
      if (
        !existing.affectedOverrides.some(
          (item) =>
            item.tokenId === affected.tokenId && item.modeId === affected.modeId
        )
      )
        existing.affectedOverrides.push(affected);
      return;
    }
    conflicts.set(key, {
      kind,
      tokenId,
      ...(modeId === undefined ? {} : { modeId }),
      affectedOverrides: [affected],
      message,
    });
  };
  for (const override of overlay.overrides) {
    const affected = { tokenId: override.tokenId, modeId: override.modeId };
    const source = sourceTokens.get(override.tokenId);
    const targetId =
      normalized.tokenReplacements[override.tokenId] ?? override.tokenId;
    const target = targetTokens.get(targetId);
    if (!target)
      add(
        "token-missing",
        override.tokenId,
        undefined,
        affected,
        `Missing overridden token: ${override.tokenId}`
      );
    else if (
      source &&
      !isCompatibleUpgradeCandidate(source, target)
    )
      add(
        "token-incompatible",
        override.tokenId,
        undefined,
        affected,
        `Incompatible upgraded token: ${override.tokenId}`
      );
    if (target) {
      const collection = targetCollections.get(target.collectionId);
      const modeId =
        normalized.modeReplacements[override.modeId] ?? override.modeId;
      if (!collection?.modes.some((mode) => mode.id === modeId))
        add(
          "mode-missing",
          override.tokenId,
          override.modeId,
          affected,
          `Missing override mode: ${override.tokenId}/${override.modeId}`
        );
    }
    const aliases = new Set<string>();
    collectAliasTargets(override.value, aliases);
    for (const aliasId of aliases) {
      const sourceAlias = sourceTokens.get(aliasId);
      const targetAliasId =
        normalized.tokenReplacements[aliasId] ?? aliasId;
      const targetAlias = targetTokens.get(targetAliasId);
      if (!targetAlias)
        add(
          "alias-missing",
          aliasId,
          undefined,
          affected,
          `Missing alias target: ${aliasId}`
        );
      else if (
        sourceAlias &&
        !isCompatibleUpgradeCandidate(sourceAlias, targetAlias)
      )
        add(
          "alias-incompatible",
          aliasId,
          undefined,
          affected,
          `Incompatible upgraded token: ${aliasId}`
        );
    }
  }
  const candidates: Record<string, UpgradeCandidate[]> = {};
  for (const conflict of conflicts.values()) {
    const source = sourceTokens.get(conflict.tokenId);
    candidates[conflict.tokenId] = source
      ? findUpgradeCandidates(source, to.project)
      : [];
  }
  const dropped = new Set(
    normalized.dropOverrides.map((item) => `${item.tokenId}:${item.modeId}`)
  );
  const unresolved: UpgradeConflict[] = [];
  for (const conflict of conflicts.values()) {
    const remaining = conflict.affectedOverrides.filter(
      (item) => !dropped.has(`${item.tokenId}:${item.modeId}`)
    );
    if (!remaining.length) continue;
    let resolved: boolean;
    if (conflict.kind === "mode-missing") {
      const replacement =
        normalized.modeReplacements[conflict.modeId ?? ""];
      resolved =
        replacement !== undefined &&
        remaining.every((item) => {
          const targetId =
            normalized.tokenReplacements[item.tokenId] ?? item.tokenId;
          const target = targetTokens.get(targetId);
          const collection = target
            ? targetCollections.get(target.collectionId)
            : undefined;
          return collection?.modes.some((mode) => mode.id === replacement);
        });
    } else {
      const replacement = normalized.tokenReplacements[conflict.tokenId];
      resolved =
        replacement !== undefined &&
        (candidates[conflict.tokenId] ?? []).some(
          (candidate) => candidate.tokenId === replacement
        );
    }
    if (!resolved) unresolved.push(conflict);
  }
  const retained = retainedOverrides(overlay, normalized);
  const referenced = new Set<string>();
  for (const override of retained) {
    referenced.add(override.tokenId);
    const aliases = new Set<string>();
    collectAliasTargets(override.value, aliases);
    for (const aliasId of aliases) referenced.add(aliasId);
  }
  for (const [id, replacement] of Object.entries(
    normalized.tokenReplacements
  )) {
    if (!referenced.has(id)) {
      issues.push(`Unused token replacement: ${id}`);
      continue;
    }
    const source = sourceTokens.get(id);
    const target = targetTokens.get(replacement);
    if (!source || !target || !isCompatibleUpgradeCandidate(source, target))
      issues.push(`Incompatible replacement: ${id} -> ${replacement}`);
  }
  const retainedModes = new Set(retained.map((item) => item.modeId));
  for (const id of Object.keys(normalized.modeReplacements))
    if (!retainedModes.has(id))
      issues.push(`Unused mode replacement: ${id}`);
  const overrideKeys = new Set(
    overlay.overrides.map((item) => `${item.tokenId}:${item.modeId}`)
  );
  const seenDrops = new Set<string>();
  for (const item of normalized.dropOverrides) {
    const key = `${item.tokenId}:${item.modeId}`;
    if (!overrideKeys.has(key) || seenDrops.has(key))
      issues.push(`Unknown or duplicate dropped override: ${item.tokenId}/${item.modeId}`);
    seenDrops.add(key);
  }
  return {
    conflicts: [...conflicts.values()],
    candidates,
    unresolved,
    complete: unresolved.length === 0 && issues.length === 0,
    issues,
  };
}
