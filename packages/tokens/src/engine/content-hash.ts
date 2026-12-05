import type { ContentHasher } from "./project-theme";

/**
 * Stable JSON encoding used for release and materialization hashes.
 * Keys are sorted so equivalent objects always produce the same digest.
 */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

function hex(buffer: ArrayBuffer): string {
  let value = "";
  for (const byte of new Uint8Array(buffer))
    value += byte.toString(16).padStart(2, "0");
  return value;
}

/**
 * SHA-256 of the UTF-8 canonical JSON string, shared by browser and Node hosts.
 * `globalThis.crypto.subtle` is the only path used when available; hosts without
 * WebCrypto fall back to a lazily imported `node:crypto` implementation.
 */
export const sha256ContentHasher: ContentHasher = async (canonical) => {
  const encoded = new TextEncoder().encode(canonical);
  if (globalThis.crypto?.subtle)
    return hex(await globalThis.crypto.subtle.digest("SHA-256", encoded));
  const nodeCryptoSpecifier = "node:crypto";
  const { createHash } = (await import(
    /* @vite-ignore */
    nodeCryptoSpecifier
  )) as typeof import("node:crypto");
  return createHash("sha256").update(encoded).digest("hex");
};
