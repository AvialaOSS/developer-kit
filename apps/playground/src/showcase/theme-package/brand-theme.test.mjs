import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import test from "node:test";
import {
  avialaProjectCssOptions,
  materializeTheme,
  parseThemePackage,
  projectCssVariables,
  verifyProjectRelease,
  sha256ContentHasher,
} from "@aviala-design/tokens/project";
import {
  buildBrandThemePackage,
  createPreviewBaseRelease,
  generateBrandRamps,
  isBrandSeed,
  normalizeSeed,
  validatePackageName,
} from "./brand-theme.ts";
import { themePackageFiles, themePackageTar } from "./package-files.ts";

const release = await createPreviewBaseRelease(
  readFileSync(
    new URL(
      "../../../../../packages/tokens/source/theme-engine/ald.project.json",
      import.meta.url
    ),
    "utf8"
  )
);
const input = (seed = "#0E63B3") => ({
  release,
  seed,
  name: "business-brand",
  displayName: "业务品牌（待定）",
});
const colorHex = (css) =>
  "#" +
  css
    .match(/[\d.]+/g)
    .slice(0, 3)
    .map((value) => Math.round(Number(value)).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

for (const seed of ["#FFB300", "#FF5532", "#0E63B3", "#7B61FF", "#00A870"]) {
  test(`${seed}: exactly 24 primary overrides; all other definitions and aliases preserved`, async () => {
    const theme = buildBrandThemePackage(input(seed));
    assert.deepEqual(parseThemePackage(JSON.stringify(theme)), theme);
    assert.equal(theme.overlay.overrides.length, 24);
    const ids = new Set(
      release.project.tokens
        .filter(
          (token) => token.path[0] === "primary" && token.path.length === 2
        )
        .map((token) => token.id)
    );
    assert.ok(
      theme.overlay.overrides.every((override) => ids.has(override.tokenId))
    );
    const materialized = await materializeTheme(
      theme.overlay,
      release,
      sha256ContentHasher
    );
    const ramps = generateBrandRamps(seed);
    assert.equal(ramps.light[7], seed);
    const options = avialaProjectCssOptions(release.project);
    for (const mode of ["light", "dark"]) {
      const selection = { color: mode === "light" ? "Light" : "Dark" };
      const before = projectCssVariables(release.project, selection, options);
      const after = projectCssVariables(materialized, selection, options);
      for (let step = 1; step <= 12; step++) {
        assert.equal(
          colorHex(after[`--aviala-primary-primary-${step}`]),
          ramps[mode][step - 1]
        );
      }
      for (const [name, value] of Object.entries(before)) {
        if (!/^--aviala-primary-primary-\d+$/.test(name))
          assert.equal(after[name], value, name);
      }
    }
    assert.deepEqual(
      materialized.cssCompatibility,
      release.project.cssCompatibility
    );
    assert.deepEqual(
      materialized.tokens.filter((token) => !ids.has(token.id)),
      release.project.tokens.filter((token) => !ids.has(token.id))
    );
  });
}

test("invalid colors and npm identities are rejected without fallback exports", () => {
  assert.equal(normalizeSeed(" #0e63b3 "), "#0E63B3");
  for (const seed of ["", "red", "#123", "#12345680", "#GG0000"]) {
    assert.equal(isBrandSeed(seed), false);
    assert.throws(
      () => buildBrandThemePackage(input(seed)),
      /Invalid brand seed/
    );
  }
  for (const name of [
    "",
    "Business",
    "../business",
    "-business",
    "business-",
    "a".repeat(215),
  ]) {
    assert.ok(validatePackageName(name));
    assert.throws(() => buildBrandThemePackage({ ...input(), name }));
  }
  assert.equal(validatePackageName("business--brand"), null);
});

test("a base with a missing primary step cannot silently create an incomplete theme", () => {
  const broken = structuredClone(release);
  const index = broken.project.tokens.findIndex(
    (token) => token.path.join("/") === "primary/primary-12"
  );
  broken.project.tokens.splice(index, 1);
  assert.throws(
    () => buildBrandThemePackage({ ...input(), release: broken }),
    /Expected primary-1/
  );
});

test("mismatched and tampered base snapshots fail validation", async () => {
  const theme = buildBrandThemePackage(input());
  assert.throws(
    () => themePackageFiles(theme, { ...release, version: "99.0.0" }),
    /do not match/
  );
  const tampered = structuredClone(release);
  const token = tampered.project.tokens.find(
    (entry) =>
      entry.type === "color" &&
      Object.values(entry.valuesByMode).some(
        (value) => value.kind === "literal"
      )
  );
  const value = Object.values(token.valuesByMode).find(
    (entry) => entry.kind === "literal"
  );
  value.value.r = 0.2345;
  await assert.rejects(
    verifyProjectRelease(tampered, sha256ContentHasher),
    /hash/i
  );
});

test("portable npm archive has correct UTF-8 contents, checksums and package paths", () => {
  const theme = buildBrandThemePackage(input());
  const files = themePackageFiles(theme, release);
  const manifest = JSON.parse(files["package.json"]);
  assert.equal(manifest.private, true);
  assert.equal(manifest.name, "@aviala-bot/business-brand");
  assert.equal(manifest.exports["./base-release.json"], "./base-release.json");
  assert.equal(
    JSON.parse(files["theme.json"]).base.contentHash,
    JSON.parse(files["base-release.json"]).contentHash
  );
  assert.equal("project" in JSON.parse(files["theme.json"]).base, false);
  const tar = gunzipSync(gzipSync(themePackageTar(files)));
  const unpacked = {};
  let offset = 0;
  while (tar[offset]) {
    const header = tar.subarray(offset, offset + 512);
    const text = (start, length) =>
      header
        .subarray(start, start + length)
        .toString("utf8")
        .replace(/\0.*$/s, "")
        .trim();
    const name = text(0, 100);
    const size = Number.parseInt(text(124, 12), 8);
    const expected = Number.parseInt(text(148, 8), 8);
    const checksum = header.reduce(
      (sum, byte, index) => sum + (index >= 148 && index < 156 ? 32 : byte),
      0
    );
    assert.equal(checksum, expected);
    assert.equal(text(257, 6), "ustar");
    assert.match(name, /^package\/[a-z.-]+$/);
    unpacked[name.slice(8)] = tar
      .subarray(offset + 512, offset + 512 + size)
      .toString("utf8");
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  assert.deepEqual(unpacked, files);
  assert.equal(tar.subarray(offset).length, 1024);
  assert.ok(tar.subarray(offset).every((byte) => byte === 0));
  assert.throws(
    () => themePackageTar({ "../escape": "bad" }),
    /Invalid archive/
  );
});

test("the npm entry resolves a DefinedTheme for both import and require", async (t) => {
  const theme = buildBrandThemePackage({
    ...input("#FFB300"),
    name: "omniweb",
    displayName: "omniWeb",
  });
  const files = themePackageFiles(theme, release);
  const manifest = JSON.parse(files["package.json"]);
  assert.equal(manifest.version, "0.2.0");
  assert.equal(manifest.name, "@aviala-bot/omniweb");
  assert.ok(manifest.peerDependencies["@aviala-design/spiral"]);
  assert.match(files["index.d.ts"], /theme: DefinedTheme/);
  // Use the playground's installed peer, just as a consumer would.
  const dir = mkdtempSync(join(import.meta.dirname, ".theme-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files))
    writeFileSync(join(dir, name), text);
  const require = createRequire(join(dir, "consumer.cjs"));
  const esm = await import(pathToFileURL(join(dir, manifest.module)).href);
  for (const value of [esm.default, require(manifest.main)]) {
    assert.ok(Object.isFrozen(value));
    assert.equal(value.id, "omniweb");
    assert.equal(value.name, "omniWeb");
    assert.deepEqual(value.package, theme);
    assert.deepEqual(value.base, release);
  }
});
