import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { canonicalJson, sha256ContentHasher } from "../dist/project.js";

const nodeHash = (value) =>
  createHash("sha256").update(value, "utf8").digest("hex");

test("canonical JSON sorts object keys and preserves array order", () => {
  assert.equal(
    canonicalJson({ b: 1, a: [true, null] }),
    '{"a":[true,null],"b":1}'
  );
  assert.equal(
    canonicalJson({ z: 1, a: { y: 2, b: [3] } }),
    '{"a":{"b":[3],"y":2},"z":1}'
  );
  assert.equal(canonicalJson("héllo"), '"héllo"');
});

test("SHA-256 content hasher matches node:crypto for UTF-8 input", async () => {
  const samples = [
    "{}",
    "",
    "héllo ✓",
    canonicalJson({ z: 1, a: { y: 2, b: [3] } }),
  ];
  for (const sample of samples) {
    const digest = await sha256ContentHasher(sample);
    assert.match(digest, /^[a-f0-9]{64}$/);
    assert.equal(digest, nodeHash(sample));
  }
  assert.equal(
    await sha256ContentHasher("{}"),
    "44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a"
  );
});
