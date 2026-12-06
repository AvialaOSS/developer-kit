import { canonicalJson, sha256ContentHasher } from "./content-hash";
import {
  importThemeBuilderSnapshot,
  type CollectionImportRule,
  type SourceBinding,
  type ThemeBuilderSnapshot,
  type ThemeBuilderValue,
} from "./snapshot-adapter";
import type { ContentHasher } from "./project-theme";
import {
  parseProjectDraft,
  validateProject,
  type NumberUnit,
  type ProjectToken,
  type TokenProject,
  type TokenValue,
} from "./project";
import {
  renameProjectToken,
  setProjectTokenValues,
  type ProjectTokenValueEdit,
} from "./project-edit";
import {
  assessProjectCompatibility,
  type ProjectCompatibilityReport,
} from "./project-compatibility";

export interface FigmaSourceDocument {
  schemaVersion: 1;
  projectId: string;
  source: string;
  bindings: SourceBinding[];
}
export type FigmaSourceKind = "token" | "collection" | "mode";
export type FigmaLedgerField = "presence" | "name" | "value";
export interface FigmaSourceProvenance {
  fileId: string;
  captureFingerprint: string;
  proposalId: string;
}
export type FigmaLedgerEntry =
  | { state: "present"; by: FigmaSourceProvenance; value?: unknown }
  | { state: "deleted"; by: FigmaSourceProvenance };
export interface FigmaSourceLedger {
  schemaVersion: 1;
  projectId: string;
  source: string;
  revision: number;
  entries: Record<string, FigmaLedgerEntry>;
}
export interface RawSourceCapture {
  fileId: string;
  capturedAt: string;
  snapshot: unknown;
}
export interface FigmaProposalImportConfig {
  rules: Record<string, CollectionImportRule>;
  numericUnits?: Record<string, NumberUnit>;
  remPixels?: number;
}

/** Stable identity of one confirmable source field. */
export function figmaLedgerKey(
  source: string,
  kind: FigmaSourceKind,
  externalId: string,
  field: FigmaLedgerField,
  modeExternalId?: string
): string {
  return JSON.stringify([
    source,
    kind,
    externalId,
    field,
    modeExternalId ?? null,
  ]);
}

export type FigmaProposalStatus =
  | "incoming"
  | "equivalent"
  | "conflict"
  | "unset"
  | "unsupported"
  | "blocked"
  | "read-only";
export interface FigmaProposalItem {
  key: string;
  kind:
    "bound-name" | "bound-value" | "bound-presence" | "metadata" | "structure";
  status: FigmaProposalStatus;
  tokenId?: string;
  collectionExternalId: string;
  externalId: string;
  modeExternalId?: string;
  field: "name" | "value" | "presence" | "metadata" | "structure";
  confirmed?: unknown;
  local?: unknown;
  remote?: unknown;
  reasons: string[];
}
export interface FigmaProposalReport {
  proposalId: string;
  projectId: string;
  source: string;
  fileId: string;
  captureFingerprint: string;
  projectContentHash: string;
  bindingsFingerprint: string;
  ledgerFingerprint: string;
  ledgerRevision: number;
  importConfigFingerprint: string;
  draftRevision: number;
  items: FigmaProposalItem[];
  summary: Record<FigmaProposalStatus, number>;
}
export interface PreparedFigmaProposal {
  readonly report: FigmaProposalReport;
}

export interface AcceptFigmaProposalAuthoritative {
  project: TokenProject;
  sourceDoc: FigmaSourceDocument;
  ledger: FigmaSourceLedger;
  importConfig: FigmaProposalImportConfig;
  /** Optional re-supplied capture; the preparation capture is used when omitted. */
  capture?: RawSourceCapture;
}
export interface AcceptFigmaProposalChoices {
  acceptKeys: readonly string[];
  conflicts?: Record<string, "local" | "incoming">;
}
export interface AcceptFigmaProposalResult {
  project: TokenProject;
  ledger: FigmaSourceLedger;
  applied: string[];
  retained: string[];
  unapplied: string[];
  compatibility: ProjectCompatibilityReport;
}

interface CaptureMode {
  internalId: string;
  sourceId: string;
  externalId: string;
  name: string;
}
interface CaptureCollection {
  internalId: string;
  externalId: string;
  name: string;
  defaultModeSourceId: string;
  modes: CaptureMode[];
  modesByInternal: Map<string, CaptureMode>;
  modesByExternal: Map<string, CaptureMode>;
  metadata?: Record<string, unknown>;
  readOnly: boolean;
}
interface CaptureVariable {
  internalId: string;
  externalId: string;
  name: string;
  type: string;
  collection: CaptureCollection;
  values: { mode: CaptureMode; value: ThemeBuilderValue }[];
  metadata?: Record<string, unknown>;
  external: boolean;
}
interface CaptureModel {
  fileId: string;
  snapshot: Record<string, unknown>;
  collections: CaptureCollection[];
  variables: CaptureVariable[];
  collectionByExternal: Map<string, CaptureCollection>;
  variableByInternal: Map<string, CaptureVariable>;
  variableByExternal: Map<string, CaptureVariable>;
}
interface BindingIndex {
  all: SourceBinding[];
  active: SourceBinding[];
  tokens: Map<string, SourceBinding>;
  collections: Map<string, SourceBinding>;
  modes: Map<string, SourceBinding>;
}
interface LedgerView {
  entries: Record<string, FigmaLedgerEntry>;
  revision: number;
}
interface Overrides {
  names: Map<string, string>;
  values: Map<string, Map<string, ThemeBuilderValue>>;
}
interface ConversionContext {
  projectId: string;
  source: string;
  bindings: SourceBinding[];
  rules: Record<string, CollectionImportRule>;
  numericUnits: Record<string, NumberUnit>;
  remPixels?: number;
}
type ConversionResult = { tokens: Map<string, ProjectToken> } | Error;

interface InternalItemState {
  kind: FigmaProposalItem["kind"];
  status: FigmaProposalStatus;
  field: FigmaProposalItem["field"];
  tokenId?: string;
  externalId: string;
  modeExternalId?: string;
  present: boolean;
  remoteName?: string;
  rawRemoteValue?: ThemeBuilderValue;
  convertedRemoteValue?: TokenValue;
  modeEngineId?: string;
}
interface ProposalInternalState {
  proposalId: string;
  projectId: string;
  source: string;
  fileId: string;
  captureFingerprint: string;
  projectContentHash: string;
  bindingsFingerprint: string;
  ledgerFingerprint: string;
  importConfigFingerprint: string;
  ledgerRevision: number;
  draftRevision: number;
  hash: ContentHasher;
  capture: RawSourceCapture;
  items: Map<string, InternalItemState>;
}

const SNAPSHOT_FORMAT = "themebuilder-figma-snapshot";
const VARIABLE_TYPES = new Set([
  "COLOR",
  "FLOAT",
  "STRING",
  "BOOLEAN",
  "EASING",
  "TIMING",
]);

const preparedProposals = new WeakSet<PreparedFigmaProposal>();
const trustedReports = new WeakSet<FigmaProposalReport>();
const proposalStates = new WeakMap<
  PreparedFigmaProposal,
  ProposalInternalState
>();

const compare = (left: string, right: string): number =>
  left < right ? -1 : left > right ? 1 : 0;

const sameJson = (left: unknown, right: unknown): boolean =>
  canonicalJson(left) === canonicalJson(right);

function objectValue(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error(message);
  return value as Record<string, unknown>;
}

function arrayAt(value: unknown, message: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(message);
  return value;
}

function requiredText(value: unknown, message: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(message);
  return value;
}

function defineKey<T>(target: Record<string, T>, key: string, value: T): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

/** Copies external JSON without the `__proto__` setter; own keys survive. */
function cloneJson<T>(value: T): T {
  if (Array.isArray(value))
    return value.map((item) => cloneJson(item)) as unknown as T;
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    const source = value as Record<string, unknown>;
    for (const key of Object.keys(source))
      defineKey(result, key, cloneJson(source[key]));
    return result as unknown as T;
  }
  return value;
}

function assertJsonSafe(
  value: unknown,
  path: string,
  label: string,
  seen = new Set<object>()
): void {
  if (value === null) return;
  const type = typeof value;
  if (type === "string" || type === "boolean") return;
  if (type === "number") {
    if (!Number.isFinite(value))
      throw new Error(`${label}: non-finite number at ${path}`);
    return;
  }
  if (type !== "object") throw new Error(`${label}: non-JSON value at ${path}`);
  const object = value as object;
  if (seen.has(object)) throw new Error(`${label}: cyclic value at ${path}`);
  seen.add(object);
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries())
      assertJsonSafe(item, `${path}[${index}]`, label, seen);
  } else {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null)
      throw new Error(`${label}: unsupported object at ${path}`);
    for (const key of Object.keys(value as object))
      assertJsonSafe(
        (value as Record<string, unknown>)[key],
        `${path}.${key}`,
        label,
        seen
      );
  }
  seen.delete(object);
}

function readValue(
  value: unknown,
  path: string,
  label: string,
  depth = 0,
  allowComposed = true
): ThemeBuilderValue {
  const node = objectValue(value, `${label}: invalid value at ${path}`);
  if (node.kind === "literal") {
    if (!Object.hasOwn(node, "value"))
      throw new Error(`${label}: literal value is required at ${path}`);
    return { kind: "literal", value: cloneJson(node.value) };
  }
  if (node.kind === "alias") {
    return {
      kind: "alias",
      target: requiredText(
        node.target,
        `${label}: alias target is required at ${path}`
      ),
    };
  }
  if (node.kind === "composed" && allowComposed && depth < 8)
    return {
      kind: "composed",
      color: readValue(node.color, `${path}.color`, label, depth + 1, false),
      opacity: readValue(
        node.opacity,
        `${path}.opacity`,
        label,
        depth + 1,
        false
      ),
    };
  throw new Error(`${label}: unsupported value at ${path}`);
}

function readBinding(value: unknown, source: string): SourceBinding {
  const node = objectValue(
    value,
    "Invalid source document: binding must be an object"
  );
  const kind = requiredText(
    node.kind,
    "Invalid source document: binding kind is required"
  );
  if (kind !== "token" && kind !== "collection" && kind !== "mode")
    throw new Error(
      `Invalid source document: unsupported binding kind: ${kind}`
    );
  const externalId = requiredText(
    node.externalId,
    "Invalid source document: binding external ID is required"
  );
  const engineId = requiredText(
    node.engineId,
    "Invalid source document: binding Engine ID is required"
  );
  if (node.source !== source) throw new Error("Source binding source mismatch");
  if (Object.hasOwn(node, "retired") && typeof node.retired !== "boolean")
    throw new Error("Invalid source document: invalid retired flag");
  if (Object.hasOwn(node, "readOnly") && typeof node.readOnly !== "boolean")
    throw new Error("Invalid source document: invalid readOnly flag");
  return {
    source,
    kind,
    externalId,
    engineId,
    ...(node.retired === true ? { retired: true } : {}),
    ...(node.readOnly === true ? { readOnly: true } : {}),
  };
}

function readSourceDocument(
  sourceDoc: FigmaSourceDocument,
  project: TokenProject
): BindingIndex {
  const doc = objectValue(sourceDoc, "Invalid source document");
  if (doc.schemaVersion !== 1)
    throw new Error("Invalid source document: unsupported schema version");
  const projectId = requiredText(
    doc.projectId,
    "Invalid source document: project ID is required"
  );
  if (projectId !== project.id)
    throw new Error("Source document project mismatch");
  const source = requiredText(
    doc.source,
    "Invalid source document: source is required"
  );
  const all = arrayAt(
    doc.bindings,
    "Invalid source document: bindings must be an array"
  ).map((item) => readBinding(item, source));
  const active = all.filter((binding) => !binding.retired);
  const sourceKeys = new Set<string>();
  const engineKeys = new Set<string>();
  for (const binding of active) {
    const sourceKey = JSON.stringify([binding.kind, binding.externalId]);
    const engineKey = JSON.stringify([binding.kind, binding.engineId]);
    if (sourceKeys.has(sourceKey) || engineKeys.has(engineKey))
      throw new Error("Duplicate active source binding");
    sourceKeys.add(sourceKey);
    engineKeys.add(engineKey);
  }
  const tokens = new Map<string, SourceBinding>();
  const collections = new Map<string, SourceBinding>();
  const modes = new Map<string, SourceBinding>();
  for (const binding of active) {
    const target =
      binding.kind === "token"
        ? tokens
        : binding.kind === "collection"
          ? collections
          : modes;
    target.set(binding.externalId, binding);
  }
  const engineTokens = new Set(project.tokens.map((token) => token.id));
  for (const binding of tokens.values())
    if (!engineTokens.has(binding.engineId))
      throw new Error(`Bound Engine token is missing: ${binding.engineId}`);
  const engineCollections = new Map(
    project.collections.map(
      (collection) => [collection.id, collection] as const
    )
  );
  for (const binding of collections.values())
    if (!engineCollections.has(binding.engineId))
      throw new Error(
        `Bound Engine collection is missing: ${binding.engineId}`
      );
  for (const binding of modes.values()) {
    const parsed = parseModeExternalId(binding.externalId);
    const collectionBinding = parsed
      ? collections.get(parsed.collection)
      : undefined;
    if (!collectionBinding) continue;
    const collection = engineCollections.get(collectionBinding.engineId);
    if (!collection?.modes.some((mode) => mode.id === binding.engineId))
      throw new Error(`Bound Engine mode is missing: ${binding.engineId}`);
  }
  return { all, active, tokens, collections, modes };
}

function readLedgerKey(key: string, source: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(key);
  } catch {
    throw new Error(
      "Invalid Figma source ledger: entry key must be a Figma ledger key"
    );
  }
  if (!Array.isArray(parsed) || parsed.length !== 5)
    throw new Error(
      "Invalid Figma source ledger: entry key must be a Figma ledger key"
    );
  const [entrySource, kind, externalId, field, modeExternalId] = parsed;
  if (entrySource !== source)
    throw new Error("Invalid Figma source ledger: entry key source mismatch");
  if (kind !== "token" && kind !== "collection" && kind !== "mode")
    throw new Error("Invalid Figma source ledger: entry key kind is invalid");
  if (field !== "presence" && field !== "name" && field !== "value")
    throw new Error("Invalid Figma source ledger: entry key field is invalid");
  if (typeof externalId !== "string" || !externalId)
    throw new Error("Invalid Figma source ledger: entry key id is required");
  if (field === "value") {
    if (typeof modeExternalId !== "string")
      throw new Error(
        "Invalid Figma source ledger: entry key mode is required"
      );
  } else if (modeExternalId !== null)
    throw new Error("Invalid Figma source ledger: entry key mode must be null");
}

function readLedgerEntry(value: unknown, source: string): void {
  const entry = objectValue(
    value,
    "Invalid Figma source ledger: entry must be an object"
  );
  if (entry.state !== "present" && entry.state !== "deleted")
    throw new Error("Invalid Figma source ledger: invalid entry state");
  const by = objectValue(
    entry.by,
    "Invalid Figma source ledger: entry provenance is required"
  );
  for (const field of ["fileId", "captureFingerprint", "proposalId"])
    requiredText(
      by[field],
      `Invalid Figma source ledger: provenance ${field} is required`
    );
  if (by.fileId !== source)
    throw new Error("Invalid Figma source ledger: provenance file mismatch");
  if (
    typeof by.captureFingerprint !== "string" ||
    !/^[a-f0-9]{64}$/.test(by.captureFingerprint)
  )
    throw new Error(
      "Invalid Figma source ledger: provenance fingerprint must be a SHA-256 digest"
    );
}

function readLedger(
  ledger: FigmaSourceLedger,
  sourceDoc: FigmaSourceDocument
): LedgerView {
  const doc = objectValue(ledger, "Invalid Figma source ledger");
  if (doc.schemaVersion !== 1)
    throw new Error("Invalid Figma source ledger: unsupported schema version");
  if (doc.projectId !== sourceDoc.projectId || doc.source !== sourceDoc.source)
    throw new Error("Invalid Figma source ledger: identity mismatch");
  const revision = doc.revision;
  if (
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  )
    throw new Error(
      "Invalid Figma source ledger: revision must be a nonnegative integer"
    );
  const entries = objectValue(
    doc.entries,
    "Invalid Figma source ledger: entries must be an object"
  );
  for (const key of Object.keys(entries)) {
    readLedgerKey(key, sourceDoc.source);
    readLedgerEntry(entries[key], sourceDoc.source);
  }
  return {
    entries: cloneJson(entries) as Record<string, FigmaLedgerEntry>,
    revision,
  };
}

function readCapture(capture: RawSourceCapture, source: string): CaptureModel {
  const raw = objectValue(capture, "Invalid capture");
  const fileId = requiredText(
    raw.fileId,
    "Invalid capture: file ID is required"
  );
  requiredText(raw.capturedAt, "Invalid capture: capturedAt is required");
  if (fileId !== source)
    throw new Error(
      "Invalid capture: capture file does not match source document"
    );
  const snapshotInput = raw.snapshot;
  assertJsonSafe(snapshotInput, "snapshot", "Invalid capture");
  const snapshot = cloneJson(
    objectValue(snapshotInput, "Invalid capture: snapshot must be an object")
  );
  if (snapshot.format !== SNAPSHOT_FORMAT)
    throw new Error("Invalid capture: unsupported snapshot format");
  if (snapshot.version !== 1)
    throw new Error("Invalid capture: unsupported snapshot version");
  if (snapshot.file !== fileId)
    throw new Error("Invalid capture: snapshot file mismatch");
  const data = objectValue(
    snapshot.data,
    "Invalid capture: snapshot data must be an object"
  );

  const collections: CaptureCollection[] = [];
  const collectionInternal = new Set<string>();
  const collectionExternal = new Set<string>();
  for (const [index, item] of arrayAt(
    data.collections,
    "Invalid capture: collections must be an array"
  ).entries()) {
    const path = `snapshot.data.collections[${index}]`;
    const node = objectValue(
      item,
      `Invalid capture: expected object at ${path}`
    );
    const internalId = requiredText(
      node.id,
      `Invalid capture: collection ID is required at ${path}`
    );
    if (collectionInternal.has(internalId))
      throw new Error(
        `Invalid capture: duplicate collection identity: ${internalId}`
      );
    collectionInternal.add(internalId);
    const name = requiredText(
      node.name,
      `Invalid capture: collection name is required at ${path}`
    );
    const collectionSource = objectValue(
      node.source,
      `Invalid capture: collection source is required at ${path}`
    );
    const collectionFile = requiredText(
      collectionSource.file,
      `Invalid capture: collection source file is required at ${path}`
    );
    if (collectionFile !== fileId)
      throw new Error("Invalid capture: collection source file mismatch");
    const externalId = requiredText(
      collectionSource.id,
      `Invalid capture: collection source ID is required at ${path}`
    );
    if (collectionExternal.has(externalId))
      throw new Error(
        `Invalid capture: duplicate collection identity: ${externalId}`
      );
    collectionExternal.add(externalId);
    const modeList = arrayAt(
      node.modes,
      `Invalid capture: collection modes are required at ${path}`
    );
    if (!modeList.length)
      throw new Error(`Invalid capture: collection has no modes at ${path}`);
    const modes: CaptureMode[] = [];
    const modeInternal = new Set<string>();
    const modeSource = new Set<string>();
    for (const [modeIndex, modeItem] of modeList.entries()) {
      const modePath = `${path}.modes[${modeIndex}]`;
      const modeNode = objectValue(
        modeItem,
        `Invalid capture: expected object at ${modePath}`
      );
      const modeId = requiredText(
        modeNode.id,
        `Invalid capture: mode ID is required at ${modePath}`
      );
      if (modeInternal.has(modeId))
        throw new Error(`Invalid capture: duplicate mode identity in ${name}`);
      modeInternal.add(modeId);
      const modeName = requiredText(
        modeNode.name,
        `Invalid capture: mode name is required at ${modePath}`
      );
      const sourceId = requiredText(
        modeNode.sourceId,
        `Invalid capture: mode source ID is required at ${modePath}`
      );
      if (modeSource.has(sourceId))
        throw new Error(`Invalid capture: duplicate mode identity in ${name}`);
      modeSource.add(sourceId);
      modes.push({
        internalId: modeId,
        sourceId,
        externalId: JSON.stringify([externalId, sourceId]),
        name: modeName,
      });
    }
    const defaultModeId = requiredText(
      node.defaultModeId,
      `Invalid capture: default mode is required at ${path}`
    );
    const modesByInternal = new Map(
      modes.map((mode) => [mode.internalId, mode] as const)
    );
    const defaultMode = modesByInternal.get(defaultModeId);
    if (!defaultMode)
      throw new Error(`Invalid capture: default mode is missing at ${path}`);
    let metadata: Record<string, unknown> | undefined;
    if (Object.hasOwn(node, "metadata"))
      metadata = objectValue(
        node.metadata,
        `Invalid capture: invalid metadata at ${path}`
      );
    collections.push({
      internalId,
      externalId,
      name,
      defaultModeSourceId: defaultMode.sourceId,
      modes,
      modesByInternal,
      modesByExternal: new Map(
        modes.map((mode) => [mode.externalId, mode] as const)
      ),
      ...(metadata === undefined ? {} : { metadata }),
      readOnly: metadata?.remote === true || metadata?.isExtension === true,
    });
  }

  const variables: CaptureVariable[] = [];
  const variableInternal = new Set<string>();
  const variableExternal = new Set<string>();
  for (const [index, item] of arrayAt(
    data.variables,
    "Invalid capture: variables must be an array"
  ).entries()) {
    const path = `snapshot.data.variables[${index}]`;
    const node = objectValue(
      item,
      `Invalid capture: expected object at ${path}`
    );
    const internalId = requiredText(
      node.id,
      `Invalid capture: variable ID is required at ${path}`
    );
    if (variableInternal.has(internalId))
      throw new Error(
        `Invalid capture: duplicate variable identity: ${internalId}`
      );
    variableInternal.add(internalId);
    const name = requiredText(
      node.name,
      `Invalid capture: variable name is required at ${path}`
    );
    const type = requiredText(
      node.type,
      `Invalid capture: variable type is required at ${path}`
    );
    if (!VARIABLE_TYPES.has(type))
      throw new Error(
        `Invalid capture: unsupported variable type ${type} at ${path}`
      );
    const collectionId = requiredText(
      node.collectionId,
      `Invalid capture: variable collection is required at ${path}`
    );
    const collection = collections.find(
      (candidate) => candidate.internalId === collectionId
    );
    if (!collection)
      throw new Error(
        `Invalid capture: missing collection for variable ${name}`
      );
    const variableSource = objectValue(
      node.source,
      `Invalid capture: variable source is required at ${path}`
    );
    const variableFile = requiredText(
      variableSource.file,
      `Invalid capture: variable source file is required at ${path}`
    );
    if (variableFile !== fileId)
      throw new Error("Invalid capture: variable source file mismatch");
    const externalId = requiredText(
      variableSource.id,
      `Invalid capture: variable source ID is required at ${path}`
    );
    if (variableExternal.has(externalId))
      throw new Error(
        `Invalid capture: duplicate variable identity: ${externalId}`
      );
    variableExternal.add(externalId);
    if (Object.hasOwn(node, "external") && typeof node.external !== "boolean")
      throw new Error(`Invalid capture: invalid external flag at ${path}`);
    let metadata: Record<string, unknown> | undefined;
    if (Object.hasOwn(node, "metadata"))
      metadata = objectValue(
        node.metadata,
        `Invalid capture: invalid metadata at ${path}`
      );
    const valuesNode = objectValue(
      node.values,
      `Invalid capture: variable values are required at ${path}`
    );
    const values = Object.entries(valuesNode).map(([modeId, rawValue]) => {
      const mode = collection.modesByInternal.get(modeId);
      if (!mode)
        throw new Error(
          `Invalid capture: unknown mode ${modeId} for variable ${name}`
        );
      return {
        mode,
        value: readValue(
          rawValue,
          `${path}.values.${modeId}`,
          "Invalid capture"
        ),
      };
    });
    variables.push({
      internalId,
      externalId,
      name,
      type,
      collection,
      values,
      ...(metadata === undefined ? {} : { metadata }),
      external: node.external === true,
    });
  }

  return {
    fileId,
    snapshot,
    collections,
    variables,
    collectionByExternal: new Map(
      collections.map((collection) => [collection.externalId, collection])
    ),
    variableByInternal: new Map(
      variables.map((variable) => [variable.internalId, variable])
    ),
    variableByExternal: new Map(
      variables.map((variable) => [variable.externalId, variable])
    ),
  };
}

function toBuilderValue(
  value: ThemeBuilderValue,
  model: CaptureModel
): ThemeBuilderValue {
  if (value.kind === "literal")
    return { kind: "literal", value: cloneJson(value.value) };
  if (value.kind === "alias") {
    const target = model.variableByInternal.get(value.target);
    return { kind: "alias", target: target?.externalId ?? value.target };
  }
  return {
    kind: "composed",
    color: toBuilderValue(value.color, model),
    opacity: toBuilderValue(value.opacity, model),
  };
}

function buildProjection(
  model: CaptureModel,
  collections: CaptureCollection[],
  variables: CaptureVariable[],
  overrides: Overrides
): ThemeBuilderSnapshot {
  return {
    collections: collections.map((collection) => ({
      id: collection.externalId,
      name: collection.name,
      // Projected mode IDs are Figma source IDs so the adapter's
      // [collection, mode] identity matches the contract external ID.
      defaultModeId: collection.defaultModeSourceId,
      modes: collection.modes.map((mode) => ({
        id: mode.sourceId,
        name: mode.name,
      })),
      ...(collection.metadata === undefined
        ? {}
        : { metadata: cloneJson(collection.metadata) }),
    })),
    variables: variables.map((variable) => {
      const values: Record<string, ThemeBuilderValue> = {};
      const overridden = overrides.values.get(variable.externalId);
      for (const { mode, value } of variable.values)
        defineKey(
          values,
          mode.sourceId,
          toBuilderValue(overridden?.get(mode.externalId) ?? value, model)
        );
      return {
        id: variable.externalId,
        name: overrides.names.get(variable.externalId) ?? variable.name,
        type: variable.type,
        collectionId: variable.collection.externalId,
        values,
        ...(variable.external ? { external: true } : {}),
      };
    }),
  };
}

function aliasTargets(value: ThemeBuilderValue): string[] {
  if (value.kind === "alias") return [value.target];
  if (value.kind === "composed")
    return [...aliasTargets(value.color), ...aliasTargets(value.opacity)];
  return [];
}

function subsetProjection(
  model: CaptureModel,
  target: CaptureVariable,
  overrides: Overrides
): ThemeBuilderSnapshot {
  const variables: CaptureVariable[] = [];
  const seen = new Set<string>();
  const visit = (variable: CaptureVariable): void => {
    if (seen.has(variable.externalId)) return;
    seen.add(variable.externalId);
    variables.push(variable);
    for (const entry of variable.values)
      for (const targetId of aliasTargets(entry.value)) {
        const dependency = model.variableByInternal.get(targetId);
        if (dependency) visit(dependency);
      }
  };
  visit(target);
  const collections: CaptureCollection[] = [];
  const collectionSeen = new Set<string>();
  for (const variable of variables) {
    if (collectionSeen.has(variable.collection.externalId)) continue;
    collectionSeen.add(variable.collection.externalId);
    collections.push(variable.collection);
  }
  return buildProjection(model, collections, variables, overrides);
}

function runImport(
  projection: ThemeBuilderSnapshot,
  context: ConversionContext
): TokenProject {
  let counter = 0;
  const result = importThemeBuilderSnapshot(projection, {
    projectId: context.projectId,
    source: context.source,
    bindings: context.bindings.map((binding) => ({ ...binding })),
    createId: (kind) => `figma-unbound:${kind}:${counter++}`,
    rules: context.rules,
    numericUnits: context.numericUnits,
    ...(context.remPixels === undefined
      ? {}
      : { remPixels: context.remPixels }),
    requireExplicitNumericUnits: true,
  });
  return result.project;
}

function indexTokens(project: TokenProject): Map<string, ProjectToken> {
  return new Map(project.tokens.map((token) => [token.id, token] as const));
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

function createConverter(
  model: CaptureModel,
  context: ConversionContext,
  overrides: Overrides
): { resolve: (variable: CaptureVariable) => ConversionResult } {
  let attempted = false;
  let full: ConversionResult = new Error("Conversion not attempted");
  const perToken = new Map<string, ConversionResult>();
  const attemptFull = (): ConversionResult => {
    try {
      return {
        tokens: indexTokens(
          runImport(
            buildProjection(
              model,
              model.collections,
              model.variables,
              overrides
            ),
            context
          )
        ),
      };
    } catch (error) {
      return toError(error);
    }
  };
  return {
    resolve(variable) {
      if (!attempted) {
        attempted = true;
        full = attemptFull();
      }
      if (!(full instanceof Error)) return full;
      const cached = perToken.get(variable.externalId);
      if (cached) return cached;
      let result: ConversionResult;
      try {
        result = {
          tokens: indexTokens(
            runImport(subsetProjection(model, variable, overrides), context)
          ),
        };
      } catch (error) {
        result = toError(error);
      }
      perToken.set(variable.externalId, result);
      return result;
    },
  };
}

/** Reads one local FLOAT unit per bound token; explicit config wins later. */
function mergedNumericUnits(
  project: TokenProject,
  bindings: BindingIndex,
  config: FigmaProposalImportConfig
): Record<string, NumberUnit> {
  const units: Record<string, NumberUnit> = {};
  const tokens = new Map(
    project.tokens.map((token) => [token.id, token] as const)
  );
  for (const binding of bindings.tokens.values()) {
    const token = tokens.get(binding.engineId);
    if (token?.type === "number" && token.unit)
      defineKey(units, binding.externalId, token.unit);
  }
  if (config.numericUnits !== undefined) {
    const configured = objectValue(
      config.numericUnits,
      "Invalid import configuration: numericUnits must be an object"
    );
    for (const key of Object.keys(configured))
      defineKey(units, key, configured[key] as NumberUnit);
  }
  return units;
}

function entryFor(
  entries: Record<string, FigmaLedgerEntry>,
  key: string
): FigmaLedgerEntry | undefined {
  return Object.hasOwn(entries, key) ? entries[key] : undefined;
}

function buildOverrides(
  model: CaptureModel,
  ledger: LedgerView,
  bindings: BindingIndex,
  source: string
): Overrides {
  const names = new Map<string, string>();
  const values = new Map<string, Map<string, ThemeBuilderValue>>();
  for (const binding of bindings.tokens.values()) {
    const variable = model.variableByExternal.get(binding.externalId);
    if (!variable) continue;
    const nameEntry = entryFor(
      ledger.entries,
      figmaLedgerKey(source, "token", binding.externalId, "name")
    );
    const nameValue =
      nameEntry?.state === "present" ? nameEntry.value : undefined;
    if (nameEntry?.state === "present") {
      if (typeof nameValue !== "string")
        throw new Error(
          "Invalid Figma source ledger: name entry must be a string"
        );
      names.set(binding.externalId, nameValue);
    }
    const modeValues = new Map<string, ThemeBuilderValue>();
    for (const { mode } of variable.values) {
      const valueEntry = entryFor(
        ledger.entries,
        figmaLedgerKey(
          source,
          "token",
          binding.externalId,
          "value",
          mode.externalId
        )
      );
      if (valueEntry?.state !== "present") continue;
      modeValues.set(
        mode.externalId,
        readValue(
          valueEntry.value,
          `entries.${binding.externalId}.value`,
          "Invalid Figma source ledger"
        )
      );
    }
    if (modeValues.size) values.set(binding.externalId, modeValues);
  }
  return { names, values };
}

function classify(
  hasConfirmed: boolean,
  confirmed: unknown,
  local: unknown,
  remote: unknown
): FigmaProposalStatus | null {
  if (!hasConfirmed) return "unset";
  const confirmedText = canonicalJson(confirmed);
  const localText = canonicalJson(local);
  const remoteText = canonicalJson(remote);
  if (remoteText === confirmedText && localText === confirmedText)
    return "equivalent";
  // A local-only edit is private work, never a source proposal.
  if (remoteText === confirmedText) return null;
  if (localText === confirmedText) return "incoming";
  if (remoteText === localText) return "equivalent";
  return "conflict";
}

function unboundAlias(
  value: ThemeBuilderValue,
  model: CaptureModel,
  bindings: BindingIndex
): boolean {
  if (value.kind === "alias") {
    const target = model.variableByInternal.get(value.target);
    const binding = target ? bindings.tokens.get(target.externalId) : undefined;
    if (!binding || !target) return true;
    // A bound external/read-only Team Library variable (e.g. Color library
    // imported into Components) is still a valid alias target: the remote
    // target itself stays read-only while local variables referencing it diff
    // and accept normally.
    return false;
  }
  if (value.kind === "composed")
    return (
      unboundAlias(value.color, model, bindings) ||
      unboundAlias(value.opacity, model, bindings)
    );
  return false;
}

function parseModeExternalId(
  value: string
): { collection: string; mode: string } | undefined {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      typeof parsed[0] === "string" &&
      typeof parsed[1] === "string"
    )
      return { collection: parsed[0], mode: parsed[1] };
  } catch {
    // A non-JSON mode binding is reported as a structure proposal.
  }
  return undefined;
}

function collectionFromLedgerValues(
  entries: Record<string, FigmaLedgerEntry>,
  source: string,
  externalId: string
): string {
  for (const key of Object.keys(entries).sort(compare)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(key);
    } catch {
      continue;
    }
    if (
      Array.isArray(parsed) &&
      parsed.length === 5 &&
      parsed[0] === source &&
      parsed[1] === "token" &&
      parsed[2] === externalId &&
      parsed[3] === "value" &&
      typeof parsed[4] === "string"
    ) {
      const mode = parseModeExternalId(parsed[4]);
      if (mode) return mode.collection;
    }
  }
  return "";
}

function buildItems(input: {
  model: CaptureModel;
  project: TokenProject;
  bindings: BindingIndex;
  ledger: LedgerView;
  remote: ReturnType<typeof createConverter>;
  confirmed: ReturnType<typeof createConverter>;
  source: string;
}): FigmaProposalItem[] {
  const { model, project, bindings, ledger, remote, confirmed, source } = input;
  const items = new Map<string, FigmaProposalItem>();
  const push = (item: FigmaProposalItem): void => {
    items.set(item.key, item);
  };
  const projectTokens = new Map(
    project.tokens.map((token) => [token.id, token] as const)
  );

  for (const binding of bindings.tokens.values()) {
    const externalId = binding.externalId;
    const tokenId = binding.engineId;
    const variable = model.variableByExternal.get(externalId);
    const collectionExternalId =
      variable?.collection.externalId ??
      collectionFromLedgerValues(ledger.entries, source, externalId);

    if (
      binding.readOnly === true ||
      variable?.external === true ||
      variable?.collection.readOnly === true
    ) {
      push({
        key: JSON.stringify([source, "read-only", externalId]),
        kind: "bound-value",
        status: "read-only",
        tokenId,
        collectionExternalId,
        externalId,
        field: "value",
        reasons: ["read-only-source"],
      });
      continue;
    }

    const presenceKey = figmaLedgerKey(source, "token", externalId, "presence");
    const presenceEntry = entryFor(ledger.entries, presenceKey);
    if (variable) {
      if (presenceEntry?.state === "deleted")
        push({
          key: presenceKey,
          kind: "bound-presence",
          status: "incoming",
          tokenId,
          collectionExternalId,
          externalId,
          field: "presence",
          reasons: ["presence-restored"],
        });
      else if (!presenceEntry)
        push({
          key: presenceKey,
          kind: "bound-presence",
          status: "unset",
          tokenId,
          collectionExternalId,
          externalId,
          field: "presence",
          reasons: [],
        });
    } else if (presenceEntry?.state === "present")
      push({
        key: presenceKey,
        kind: "bound-presence",
        status: "incoming",
        tokenId,
        collectionExternalId,
        externalId,
        field: "presence",
        reasons: ["structure-not-applied-in-slice"],
      });
    if (!variable) continue;

    if (variable.metadata && Object.keys(variable.metadata).length)
      push({
        key: JSON.stringify([source, "metadata", "token", externalId]),
        kind: "metadata",
        status: "unsupported",
        tokenId,
        collectionExternalId,
        externalId,
        field: "metadata",
        remote: cloneJson(variable.metadata),
        reasons: ["metadata-not-confirmed"],
      });

    const localToken = projectTokens.get(tokenId);
    if (!localToken) continue;
    const localName = localToken.path.join("/");
    const nameKey = figmaLedgerKey(source, "token", externalId, "name");
    const nameEntry = entryFor(ledger.entries, nameKey);
    const hasName = nameEntry?.state === "present";
    const nameValue = hasName ? nameEntry.value : undefined;
    if (hasName && typeof nameValue !== "string")
      throw new Error(
        "Invalid Figma source ledger: name entry must be a string"
      );
    const nameStatus = classify(hasName, nameValue, localName, variable.name);
    if (nameStatus !== null)
      push({
        key: nameKey,
        kind: "bound-name",
        status: nameStatus,
        tokenId,
        collectionExternalId,
        externalId,
        field: "name",
        ...(hasName ? { confirmed: nameValue } : {}),
        local: localName,
        remote: variable.name,
        reasons: [],
      });

    const remoteResult = remote.resolve(variable);
    const confirmedResult = confirmed.resolve(variable);
    const remoteToken =
      remoteResult instanceof Error
        ? undefined
        : remoteResult.tokens.get(tokenId);
    const confirmedToken =
      confirmedResult instanceof Error
        ? undefined
        : confirmedResult.tokens.get(tokenId);

    for (const { mode, value } of variable.values) {
      const valueKey = figmaLedgerKey(
        source,
        "token",
        externalId,
        "value",
        mode.externalId
      );
      const item: FigmaProposalItem = {
        key: valueKey,
        kind: "bound-value",
        status: "incoming",
        tokenId,
        collectionExternalId,
        externalId,
        modeExternalId: mode.externalId,
        field: "value",
        reasons: [],
      };
      const modeBinding = bindings.modes.get(mode.externalId);
      const localValue = modeBinding
        ? localToken.valuesByMode[modeBinding.engineId]
        : undefined;
      if (unboundAlias(value, model, bindings)) {
        item.status = "blocked";
        item.reasons = ["unbound-alias-target"];
        item.local =
          localValue === undefined ? undefined : cloneJson(localValue);
      } else if (remoteResult instanceof Error) {
        item.status = "blocked";
        item.reasons = [remoteResult.message];
      } else if (!modeBinding) {
        item.status = "blocked";
        item.reasons = ["unbound-mode"];
      } else if (localValue === undefined) {
        item.status = "blocked";
        item.reasons = ["local-value-missing"];
      } else {
        const remoteValue = remoteToken?.valuesByMode[modeBinding.engineId];
        if (remoteValue === undefined) {
          item.status = "blocked";
          item.reasons = ["remote-value-missing"];
        } else {
          const valueEntry = entryFor(ledger.entries, valueKey);
          if (valueEntry?.state === "present") {
            const confirmedValue =
              confirmedToken?.valuesByMode[modeBinding.engineId];
            if (
              confirmedResult instanceof Error ||
              confirmedValue === undefined
            ) {
              item.status = "blocked";
              item.reasons = ["confirmed-value-unavailable"];
              item.local = cloneJson(localValue);
              item.remote = cloneJson(remoteValue);
            } else {
              const status = classify(
                true,
                confirmedValue,
                localValue,
                remoteValue
              );
              if (status === null) continue;
              item.status = status;
              item.confirmed = cloneJson(confirmedValue);
              item.local = cloneJson(localValue);
              item.remote = cloneJson(remoteValue);
            }
          } else {
            item.status = "unset";
            item.local = cloneJson(localValue);
            item.remote = cloneJson(remoteValue);
          }
        }
      }
      push(item);
    }
  }

  for (const binding of bindings.collections.values()) {
    const collection = model.collectionByExternal.get(binding.externalId);
    if (!collection)
      push({
        key: JSON.stringify([
          source,
          "structure",
          "collection",
          binding.externalId,
        ]),
        kind: "structure",
        status: "incoming",
        collectionExternalId: binding.externalId,
        externalId: binding.externalId,
        field: "structure",
        reasons: ["structure-not-applied-in-slice", "collection-missing"],
      });
    else if (collection.metadata && Object.keys(collection.metadata).length)
      push({
        key: JSON.stringify([
          source,
          "metadata",
          "collection",
          binding.externalId,
        ]),
        kind: "metadata",
        status: "unsupported",
        collectionExternalId: binding.externalId,
        externalId: binding.externalId,
        field: "metadata",
        remote: cloneJson(collection.metadata),
        reasons: ["metadata-not-confirmed"],
      });
  }

  for (const binding of bindings.modes.values()) {
    const parsed = parseModeExternalId(binding.externalId);
    const collection = parsed
      ? model.collectionByExternal.get(parsed.collection)
      : undefined;
    if (collection?.modesByExternal.has(binding.externalId)) continue;
    push({
      key: JSON.stringify([source, "structure", "mode", binding.externalId]),
      kind: "structure",
      status: "incoming",
      collectionExternalId: parsed?.collection ?? "",
      externalId: binding.externalId,
      field: "structure",
      reasons: ["structure-not-applied-in-slice", "mode-missing"],
    });
  }

  return [...items.values()].sort((left, right) =>
    compare(left.key, right.key)
  );
}

function buildItemStates(
  model: CaptureModel,
  bindings: BindingIndex,
  remote: ReturnType<typeof createConverter>,
  items: readonly FigmaProposalItem[]
): Map<string, InternalItemState> {
  const states = new Map<string, InternalItemState>();
  for (const item of items) {
    const variable = model.variableByExternal.get(item.externalId);
    const state: InternalItemState = {
      kind: item.kind,
      status: item.status,
      field: item.field,
      ...(item.tokenId === undefined ? {} : { tokenId: item.tokenId }),
      externalId: item.externalId,
      ...(item.modeExternalId === undefined
        ? {}
        : { modeExternalId: item.modeExternalId }),
      present: variable !== undefined,
    };
    if (item.kind === "bound-name" && variable)
      state.remoteName = variable.name;
    if (item.kind === "bound-value" && variable && item.modeExternalId) {
      const entry = variable.values.find(
        (candidate) => candidate.mode.externalId === item.modeExternalId
      );
      if (entry) state.rawRemoteValue = cloneJson(entry.value);
      const modeBinding = bindings.modes.get(item.modeExternalId);
      if (modeBinding) {
        state.modeEngineId = modeBinding.engineId;
        const conversion = remote.resolve(variable);
        if (!(conversion instanceof Error) && item.tokenId) {
          const converted = conversion.tokens.get(item.tokenId)?.valuesByMode[
            modeBinding.engineId
          ];
          if (converted !== undefined)
            state.convertedRemoteValue = cloneJson(converted);
        }
      }
    }
    states.set(item.key, state);
  }
  return states;
}

async function digest(hash: ContentHasher, value: unknown): Promise<string> {
  const result = await hash(canonicalJson(value));
  if (typeof result !== "string" || !/^[a-f0-9]{64}$/.test(result))
    throw new Error("ContentHasher must return a lowercase SHA-256 digest");
  return result;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const key of Object.keys(value))
      deepFreeze((value as Record<string, unknown>)[key]);
    Object.freeze(value);
  }
  return value;
}

export async function prepareFigmaProposal(input: {
  project: TokenProject;
  sourceDoc: FigmaSourceDocument;
  ledger: FigmaSourceLedger;
  capture: RawSourceCapture;
  importConfig: FigmaProposalImportConfig;
  hash?: ContentHasher;
}): Promise<PreparedFigmaProposal> {
  const hash = input.hash ?? sha256ContentHasher;
  const bindings = readSourceDocument(input.sourceDoc, input.project);
  const ledger = readLedger(input.ledger, input.sourceDoc);
  const model = readCapture(input.capture, input.sourceDoc.source);

  const captureFingerprint = await digest(hash, {
    fileId: model.fileId,
    snapshot: model.snapshot,
  });
  const bindingsCopy = cloneJson(bindings.all);
  const bindingsFingerprint = await digest(
    hash,
    bindingsCopy.sort((left, right) =>
      compare(canonicalJson(left), canonicalJson(right))
    )
  );
  const projectContentHash = await digest(hash, input.project);
  const ledgerFingerprint = await digest(hash, {
    projectId: input.sourceDoc.projectId,
    source: input.sourceDoc.source,
    revision: ledger.revision,
    entries: ledger.entries,
  });
  const importConfigFingerprint = await digest(
    hash,
    cloneJson(input.importConfig)
  );

  if (
    input.importConfig.remPixels !== undefined &&
    (!Number.isFinite(input.importConfig.remPixels) ||
      input.importConfig.remPixels <= 0)
  )
    throw new Error("Invalid import configuration: remPixels must be positive");
  const rules = cloneJson(
    objectValue(
      input.importConfig.rules,
      "Invalid import configuration: rules must be an object"
    )
  ) as Record<string, CollectionImportRule>;
  const context: ConversionContext = {
    projectId: input.sourceDoc.projectId,
    source: input.sourceDoc.source,
    bindings: bindings.all,
    rules,
    numericUnits: mergedNumericUnits(
      input.project,
      bindings,
      input.importConfig
    ),
    ...(input.importConfig.remPixels === undefined
      ? {}
      : { remPixels: input.importConfig.remPixels }),
  };

  const remote = createConverter(model, context, {
    names: new Map(),
    values: new Map(),
  });
  const confirmed = createConverter(
    model,
    context,
    buildOverrides(model, ledger, bindings, input.sourceDoc.source)
  );
  const items = buildItems({
    model,
    project: input.project,
    bindings,
    ledger,
    remote,
    confirmed,
    source: input.sourceDoc.source,
  });
  const itemStates = buildItemStates(model, bindings, remote, items);

  const summary: Record<FigmaProposalStatus, number> = {
    incoming: 0,
    equivalent: 0,
    conflict: 0,
    unset: 0,
    unsupported: 0,
    blocked: 0,
    "read-only": 0,
  };
  for (const item of items) summary[item.status] += 1;

  // Ledger state stays out of the proposal ID so re-accepting an equivalent
  // field writes identical provenance instead of advancing the ledger again.
  const proposalId = await digest(hash, {
    schemaVersion: 1,
    projectId: input.sourceDoc.projectId,
    source: input.sourceDoc.source,
    fileId: model.fileId,
    captureFingerprint,
    projectContentHash,
    bindingsFingerprint,
    importConfigFingerprint,
    draftRevision: input.project.draftRevision,
  });

  const report: FigmaProposalReport = {
    proposalId,
    projectId: input.sourceDoc.projectId,
    source: input.sourceDoc.source,
    fileId: model.fileId,
    captureFingerprint,
    projectContentHash,
    bindingsFingerprint,
    ledgerFingerprint,
    ledgerRevision: ledger.revision,
    importConfigFingerprint,
    draftRevision: input.project.draftRevision,
    items,
    summary,
  };
  deepFreeze(report);
  const prepared = deepFreeze({ report });
  preparedProposals.add(prepared);
  trustedReports.add(report);
  proposalStates.set(prepared, {
    proposalId,
    projectId: input.sourceDoc.projectId,
    source: input.sourceDoc.source,
    fileId: model.fileId,
    captureFingerprint,
    projectContentHash,
    bindingsFingerprint,
    ledgerFingerprint,
    importConfigFingerprint,
    ledgerRevision: ledger.revision,
    draftRevision: input.project.draftRevision,
    hash,
    capture: {
      fileId: model.fileId,
      capturedAt: input.capture.capturedAt,
      snapshot: model.snapshot,
    },
    items: itemStates,
  });
  return prepared;
}

export async function acceptFigmaProposal(
  preparation: PreparedFigmaProposal,
  authoritative: AcceptFigmaProposalAuthoritative,
  choices: AcceptFigmaProposalChoices
): Promise<AcceptFigmaProposalResult> {
  const state = proposalStates.get(preparation);
  if (!state || !preparedProposals.has(preparation))
    throw new Error("Untrusted proposal preparation");
  const report = preparation.report;
  if (!trustedReports.has(report) || report.proposalId !== state.proposalId)
    throw new Error("Untrusted proposal preparation");

  const document = objectValue(
    authoritative.sourceDoc,
    "Invalid source document"
  );
  const stale = (field: string): never => {
    throw new Error(`Proposal is stale: ${field}`);
  };
  if (document.projectId !== state.projectId) stale("projectId");
  if (document.source !== state.source) stale("source");
  const bindings = readSourceDocument(
    authoritative.sourceDoc,
    authoritative.project
  );
  const ledger = readLedger(authoritative.ledger, authoritative.sourceDoc);
  const model = readCapture(
    authoritative.capture ?? state.capture,
    authoritative.sourceDoc.source
  );
  if (model.fileId !== state.fileId) stale("fileId");
  if (ledger.revision !== state.ledgerRevision) stale("ledgerRevision");

  const captureFingerprint = await digest(state.hash, {
    fileId: model.fileId,
    snapshot: model.snapshot,
  });
  if (captureFingerprint !== state.captureFingerprint)
    stale("captureFingerprint");
  const projectContentHash = await digest(state.hash, authoritative.project);
  if (projectContentHash !== state.projectContentHash)
    stale("projectContentHash");
  const bindingsCopy = cloneJson(bindings.all);
  const bindingsFingerprint = await digest(
    state.hash,
    bindingsCopy.sort((left, right) =>
      compare(canonicalJson(left), canonicalJson(right))
    )
  );
  if (bindingsFingerprint !== state.bindingsFingerprint)
    stale("bindingsFingerprint");
  const ledgerFingerprint = await digest(state.hash, {
    projectId: document.projectId,
    source: document.source,
    revision: ledger.revision,
    entries: ledger.entries,
  });
  if (ledgerFingerprint !== state.ledgerFingerprint) stale("ledgerFingerprint");
  const importConfigFingerprint = await digest(
    state.hash,
    cloneJson(authoritative.importConfig)
  );
  if (importConfigFingerprint !== state.importConfigFingerprint)
    stale("importConfigFingerprint");

  const itemsByKey = new Map(
    report.items.map((item) => [item.key, item] as const)
  );
  const rawChoices = objectValue(choices, "Invalid accept choices");
  const rawKeys = rawChoices.acceptKeys;
  if (!Array.isArray(rawKeys)) throw new Error("Accept keys must be an array");
  if (!rawKeys.length) throw new Error("Accept keys are required");
  const accepted: string[] = [];
  const seenKeys = new Set<string>();
  for (const key of rawKeys) {
    if (typeof key !== "string" || !key)
      throw new Error("Accept keys must be non-empty strings");
    if (seenKeys.has(key)) throw new Error(`Duplicate accept key: ${key}`);
    seenKeys.add(key);
    const item = itemsByKey.get(key);
    if (!item) throw new Error(`Unknown accept key: ${key}`);
    const itemState = state.items.get(key);
    if (!itemState) throw new Error("Untrusted proposal preparation");
    const acceptable =
      ((item.kind === "bound-name" || item.kind === "bound-value") &&
        (item.status === "incoming" ||
          item.status === "unset" ||
          item.status === "equivalent" ||
          item.status === "conflict")) ||
      (item.kind === "bound-presence" &&
        item.status === "unset" &&
        itemState.present);
    if (!acceptable) throw new Error(`Item cannot be accepted: ${key}`);
    accepted.push(key);
  }
  accepted.sort(compare);

  const decisions = new Map<string, "local" | "incoming">();
  if (rawChoices.conflicts !== undefined) {
    const conflicts = objectValue(
      rawChoices.conflicts,
      "Invalid accept choices: conflicts must be an object"
    );
    for (const key of Object.keys(conflicts)) {
      const item = itemsByKey.get(key);
      if (!item) throw new Error(`Unknown conflict key: ${key}`);
      if (item.status !== "conflict")
        throw new Error(`Conflict decision is not allowed for: ${key}`);
      const decision = conflicts[key];
      if (decision !== "local" && decision !== "incoming")
        throw new Error(`Invalid conflict decision: ${key}`);
      decisions.set(key, decision);
    }
  }
  for (const key of accepted)
    if (itemsByKey.get(key)!.status === "conflict" && !decisions.has(key))
      throw new Error(`Conflict decision required: ${key}`);

  const retained = accepted.filter(
    (key) =>
      itemsByKey.get(key)!.status === "conflict" &&
      decisions.get(key) === "local"
  );
  const retainedSet = new Set(retained);

  let working = authoritative.project;
  for (const key of accepted) {
    if (retainedSet.has(key)) continue;
    const item = itemsByKey.get(key)!;
    const itemState = state.items.get(key)!;
    if (item.kind !== "bound-name" || item.status === "equivalent") continue;
    if (itemState.remoteName === undefined || itemState.tokenId === undefined)
      throw new Error("Untrusted proposal preparation");
    working = renameProjectToken(
      working,
      itemState.tokenId,
      itemState.remoteName.split("/")
    );
  }
  const valueEdits: ProjectTokenValueEdit[] = [];
  for (const key of accepted) {
    if (retainedSet.has(key)) continue;
    const item = itemsByKey.get(key)!;
    const itemState = state.items.get(key)!;
    if (item.kind !== "bound-value" || item.status === "equivalent") continue;
    if (
      itemState.tokenId === undefined ||
      itemState.modeEngineId === undefined ||
      itemState.convertedRemoteValue === undefined
    )
      throw new Error("Untrusted proposal preparation");
    valueEdits.push({
      tokenId: itemState.tokenId,
      modeId: itemState.modeEngineId,
      value: cloneJson(itemState.convertedRemoteValue),
    });
  }
  if (valueEdits.length) working = setProjectTokenValues(working, valueEdits);

  const by: FigmaSourceProvenance = {
    fileId: authoritative.sourceDoc.source,
    captureFingerprint: state.captureFingerprint,
    proposalId: state.proposalId,
  };
  const nextEntries = cloneJson(ledger.entries);
  for (const key of accepted) {
    if (retainedSet.has(key)) continue;
    const item = itemsByKey.get(key)!;
    const itemState = state.items.get(key)!;
    if (item.kind === "bound-name") {
      if (itemState.remoteName === undefined)
        throw new Error("Untrusted proposal preparation");
      defineKey(nextEntries, key, {
        state: "present",
        by: { ...by },
        value: itemState.remoteName,
      } satisfies FigmaLedgerEntry);
    } else if (item.kind === "bound-value") {
      if (itemState.rawRemoteValue === undefined)
        throw new Error("Untrusted proposal preparation");
      defineKey(nextEntries, key, {
        state: "present",
        by: { ...by },
        value: cloneJson(itemState.rawRemoteValue),
      } satisfies FigmaLedgerEntry);
    } else {
      defineKey(nextEntries, key, {
        state: "present",
        by: { ...by },
      } satisfies FigmaLedgerEntry);
    }
  }
  const nextLedger: FigmaSourceLedger = {
    schemaVersion: 1,
    projectId: authoritative.sourceDoc.projectId,
    source: authoritative.sourceDoc.source,
    revision: sameJson(nextEntries, ledger.entries)
      ? ledger.revision
      : ledger.revision + 1,
    entries: nextEntries,
  };

  const nextProject = parseProjectDraft(JSON.stringify(working));
  const diagnostics = validateProject(nextProject);
  if (diagnostics.length)
    throw new Error(
      diagnostics
        .map(
          (diagnostic) =>
            `${diagnostic.code}: ${diagnostic.path ?? nextProject.id}: ${diagnostic.message}`
        )
        .join("\n")
    );
  const compatibility = assessProjectCompatibility(
    authoritative.project,
    nextProject
  );

  const historyTokens = new Map(
    authoritative.project.tokens.map((token) => [token.id, token] as const)
  );
  const nextTokens = new Map(
    nextProject.tokens.map((token) => [token.id, token] as const)
  );
  const projectChanged = (key: string): boolean => {
    const item = itemsByKey.get(key)!;
    const itemState = state.items.get(key)!;
    if (itemState.tokenId === undefined) return false;
    const before = historyTokens.get(itemState.tokenId);
    const after = nextTokens.get(itemState.tokenId);
    if (item.kind === "bound-name") return !sameJson(before?.path, after?.path);
    if (item.kind === "bound-value")
      return !sameJson(
        before?.valuesByMode[itemState.modeEngineId ?? ""],
        after?.valuesByMode[itemState.modeEngineId ?? ""]
      );
    return false;
  };
  const ledgerChanged = (key: string): boolean =>
    !sameJson(entryFor(ledger.entries, key), entryFor(nextEntries, key));

  const applied = accepted.filter(
    (key) =>
      !retainedSet.has(key) && (projectChanged(key) || ledgerChanged(key))
  );
  const unapplied = [
    ...new Set(
      report.items
        .filter(
          (item) =>
            item.kind === "structure" ||
            item.kind === "metadata" ||
            item.status === "blocked" ||
            item.status === "unsupported" ||
            item.status === "read-only"
        )
        .map((item) => item.key)
    ),
  ].sort(compare);

  return {
    project: nextProject,
    ledger: nextLedger,
    applied,
    retained: [...retained].sort(compare),
    unapplied,
    compatibility,
  };
}
