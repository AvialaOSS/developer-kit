import type { TokenProject, TokenValue } from "./project";

export type ProjectChangeEntity =
  "token" | "collection" | "cssCompatibility" | "tombstone";
export type ProjectChangeStatus = "added" | "removed" | "changed";

export interface ProjectChange {
  /** JSON-encoded path; stable across entity array ordering. */
  key: string;
  entity: ProjectChangeEntity;
  entityId: string;
  /** Empty when the whole entity was added or removed. */
  field: string;
  status: ProjectChangeStatus;
  before?: unknown;
  after?: unknown;
  tokenId?: string;
  modeId?: string;
}

export interface ProjectTokenImpact {
  directTokenIds: string[];
  dependentTokenIds: string[];
  componentTokenIds: string[];
}

function canonical(value: unknown): string {
  if (value === undefined) return "undefined";
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

const equal = (left: unknown, right: unknown): boolean =>
  canonical(left) === canonical(right);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const sorted = (values: Iterable<string>): string[] =>
  [...values].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
const sortedUnion = (
  left: Iterable<string>,
  right: Iterable<string>
): string[] => sorted(new Set([...left, ...right]));

const entityKey: Record<ProjectChangeEntity, string> = {
  token: "tokens",
  collection: "collections",
  cssCompatibility: "cssCompatibility",
  tombstone: "tombstones",
};

interface ChangeFields {
  before?: unknown;
  after?: unknown;
  tokenId?: string;
  modeId?: string;
}

/** Field-level structural diff by stable identity; array order is not a change. */
export function diffProjects(
  before: TokenProject,
  after: TokenProject
): ProjectChange[] {
  if (before.id !== after.id)
    throw new Error("Cannot diff different project identities");
  const changes: ProjectChange[] = [];
  const add = (
    entity: ProjectChangeEntity,
    entityId: string,
    field: string,
    status: ProjectChangeStatus,
    values: ChangeFields = {}
  ): void => {
    const key = JSON.stringify([
      entityKey[entity],
      entityId,
      ...(field ? [field] : []),
      ...(values.modeId === undefined ? [] : [values.modeId]),
    ]);
    changes.push({
      key,
      entity,
      entityId,
      field,
      status,
      ...(values.before === undefined ? {} : { before: clone(values.before) }),
      ...(values.after === undefined ? {} : { after: clone(values.after) }),
      ...(values.tokenId === undefined ? {} : { tokenId: values.tokenId }),
      ...(values.modeId === undefined ? {} : { modeId: values.modeId }),
    });
  };
  const compareFields = <T extends object>(
    entity: ProjectChangeEntity,
    entityId: string,
    previous: T,
    current: T,
    fields: readonly (keyof T & string)[],
    values: ChangeFields = {}
  ): void => {
    for (const field of fields) {
      const left = previous[field] as unknown;
      const right = current[field] as unknown;
      if (equal(left, right)) continue;
      add(entity, entityId, field, "changed", {
        ...values,
        ...(left === undefined ? {} : { before: left }),
        ...(right === undefined ? {} : { after: right }),
      });
    }
  };

  const beforeTokens = new Map(before.tokens.map((token) => [token.id, token]));
  const afterTokens = new Map(after.tokens.map((token) => [token.id, token]));
  for (const id of sortedUnion(beforeTokens.keys(), afterTokens.keys())) {
    const previous = beforeTokens.get(id);
    const current = afterTokens.get(id);
    if (!previous) {
      if (current)
        add("token", id, "", "added", { after: current, tokenId: id });
      continue;
    }
    if (!current) {
      add("token", id, "", "removed", { before: previous, tokenId: id });
      continue;
    }
    compareFields(
      "token",
      id,
      previous,
      current,
      ["collectionId", "path", "layer", "type", "unit", "cssName"],
      { tokenId: id }
    );
    for (const modeId of sortedUnion(
      Object.keys(previous.valuesByMode),
      Object.keys(current.valuesByMode)
    )) {
      const left = Object.hasOwn(previous.valuesByMode, modeId)
        ? previous.valuesByMode[modeId]
        : undefined;
      const right = Object.hasOwn(current.valuesByMode, modeId)
        ? current.valuesByMode[modeId]
        : undefined;
      if (left === undefined) {
        if (right !== undefined)
          add("token", id, "valuesByMode", "added", {
            after: right,
            tokenId: id,
            modeId,
          });
      } else if (right === undefined)
        add("token", id, "valuesByMode", "removed", {
          before: left,
          tokenId: id,
          modeId,
        });
      else if (!equal(left, right))
        add("token", id, "valuesByMode", "changed", {
          before: left,
          after: right,
          tokenId: id,
          modeId,
        });
    }
  }

  const beforeCollections = new Map(
    before.collections.map((collection) => [collection.id, collection])
  );
  const afterCollections = new Map(
    after.collections.map((collection) => [collection.id, collection])
  );
  for (const id of sortedUnion(
    beforeCollections.keys(),
    afterCollections.keys()
  )) {
    const previous = beforeCollections.get(id);
    const current = afterCollections.get(id);
    if (!previous) {
      if (current) add("collection", id, "", "added", { after: current });
      continue;
    }
    if (!current) {
      add("collection", id, "", "removed", { before: previous });
      continue;
    }
    compareFields("collection", id, previous, current, [
      "name",
      "axis",
      "defaultModeId",
    ]);
    const beforeModes = new Map(previous.modes.map((mode) => [mode.id, mode]));
    const afterModes = new Map(current.modes.map((mode) => [mode.id, mode]));
    for (const modeId of sortedUnion(beforeModes.keys(), afterModes.keys())) {
      const left = beforeModes.get(modeId);
      const right = afterModes.get(modeId);
      if (!left) {
        if (right)
          add("collection", id, "modes", "added", { after: right, modeId });
        continue;
      }
      if (!right) {
        add("collection", id, "modes", "removed", { before: left, modeId });
        continue;
      }
      if (!equal(left, right))
        add("collection", id, "modes", "changed", {
          before: left,
          after: right,
          modeId,
        });
    }
  }

  const beforeAliases = new Map(
    before.cssCompatibility.map((alias) => [alias.name, alias])
  );
  const afterAliases = new Map(
    after.cssCompatibility.map((alias) => [alias.name, alias])
  );
  for (const name of sortedUnion(beforeAliases.keys(), afterAliases.keys())) {
    const previous = beforeAliases.get(name);
    const current = afterAliases.get(name);
    if (!previous) {
      if (current)
        add("cssCompatibility", name, "", "added", { after: current });
      continue;
    }
    if (!current) {
      add("cssCompatibility", name, "", "removed", { before: previous });
      continue;
    }
    compareFields("cssCompatibility", name, previous, current, ["targetId"]);
  }

  const beforeTombstones = new Map(
    (before.tombstones ?? []).map((tombstone) => [tombstone.id, tombstone])
  );
  const afterTombstones = new Map(
    (after.tombstones ?? []).map((tombstone) => [tombstone.id, tombstone])
  );
  for (const id of sortedUnion(
    beforeTombstones.keys(),
    afterTombstones.keys()
  )) {
    const previous = beforeTombstones.get(id);
    const current = afterTombstones.get(id);
    if (!previous) {
      if (current) add("tombstone", id, "", "added", { after: current });
      continue;
    }
    if (!current) {
      add("tombstone", id, "", "removed", { before: previous });
      continue;
    }
    compareFields("tombstone", id, previous, current, [
      "collectionId",
      "path",
      "type",
      "unit",
      "cssNames",
      "deletedInRevision",
    ]);
  }

  return changes.sort((left, right) =>
    left.key < right.key ? -1 : left.key > right.key ? 1 : 0
  );
}

function collectAliasTargets(value: TokenValue, targets: Set<string>): void {
  if (!value || typeof value !== "object") return;
  if (value.kind === "alias") targets.add(value.targetId);
  else if (value.kind === "colorWithAlpha") {
    collectAliasTargets(value.color, targets);
    collectAliasTargets(value.alpha, targets);
  }
}

/** Reverse alias impact across modes; unknown IDs are ignored, deleted tokens use the prior project. */
export function affectedProjectTokens(
  project: TokenProject,
  changedTokenIds: readonly string[]
): ProjectTokenImpact {
  const tokens = new Map(project.tokens.map((token) => [token.id, token]));
  const direct = new Set(changedTokenIds.filter((id) => tokens.has(id)));
  const dependents = new Map<string, Set<string>>();
  for (const token of project.tokens)
    for (const value of Object.values(token.valuesByMode)) {
      const targets = new Set<string>();
      collectAliasTargets(value, targets);
      for (const target of targets) {
        let set = dependents.get(target);
        if (!set) dependents.set(target, (set = new Set()));
        set.add(token.id);
      }
    }
  const reached = new Set(direct);
  const queue = [...direct];
  const dependent = new Set<string>();
  for (let index = 0; index < queue.length; index++) {
    for (const id of dependents.get(queue[index]!) ?? []) {
      if (reached.has(id)) continue;
      reached.add(id);
      dependent.add(id);
      queue.push(id);
    }
  }
  const affected = [...direct, ...dependent];
  return {
    directTokenIds: sorted(direct),
    dependentTokenIds: sorted(dependent),
    componentTokenIds: sorted(
      affected.filter((id) => tokens.get(id)?.layer === "component")
    ),
  };
}
