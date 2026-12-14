import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  checkClassCssSync,
  checkDocContracts,
  checkFormBundleIsolation,
  checkHardcodedColors,
  checkInlineSvgExemptions,
  checkSkillsSync,
} from "./check-hygiene.mjs";

async function writeFixture(root, files) {
  for (const [rel, content] of Object.entries(files)) {
    const full = join(root, rel);
    await mkdir(join(full, ".."), { recursive: true });
    await writeFile(full, content, "utf8");
  }
}

test("checkClassCssSync flags ghost classes outside the baseline", async () => {
  const root = await mkdtemp(join(tmpdir(), "hygiene-css-"));
  await writeFixture(root, {
    "packages/ui/src/a.tsx":
      '<div className="aviala-btn aviala-ghost aviala-design" />',
    "packages/tokens/src/a.css": ".aviala-btn { color: red; }",
  });
  const res = checkClassCssSync(root);
  assert.equal(res.ok, false);
  assert.deepEqual(res.ghostClasses, ["aviala-ghost"]);
});

test("checkHardcodedColors flags hex/rgb outside stories and exempt slider", async () => {
  const root = await mkdtemp(join(tmpdir(), "hygiene-color-"));
  await writeFixture(root, {
    "packages/ui/src/components/bad.tsx":
      'export const Bad = () => <div style={{ color: "#ff0000" }} />;',
    "packages/ui/src/components/bad.stories.tsx":
      'export const Demo = () => <div style={{ color: "#ff0000" }} />;',
    "packages/ui/src/components/color-picker/color-picker-slider.tsx":
      'export const Ok = () => <div style={{ color: "rgb(0,0,0)" }} />;',
  });
  const res = checkHardcodedColors(root);
  assert.equal(res.ok, false);
  assert.equal(res.hits.length, 1);
  assert.equal(res.hits[0].file, "packages/ui/src/components/bad.tsx");
});

test("checkInlineSvgExemptions rejects unapproved inline <svg>", async () => {
  const root = await mkdtemp(join(tmpdir(), "hygiene-svg-"));
  await writeFixture(root, {
    "packages/ui/src/components/loading.tsx": "export const L = () => <svg />;",
    "packages/ui/src/components/rogue.tsx": "export const R = () => <svg />;",
  });
  const res = checkInlineSvgExemptions(root);
  assert.equal(res.ok, false);
  assert.deepEqual(res.unexpected, ["packages/ui/src/components/rogue.tsx"]);
});

test("checkFormBundleIsolation catches react-hook-form in main dist", async () => {
  const root = await mkdtemp(join(tmpdir(), "hygiene-form-"));
  await writeFixture(root, {
    "packages/ui/dist/index.js": 'import "react-hook-form";',
    "packages/ui/dist/index.cjs": "module.exports = {};",
  });
  const res = checkFormBundleIsolation(root, { requireDist: true });
  assert.equal(res.ok, false);
  assert.deepEqual(res.leaks, ["packages/ui/dist/index.js"]);
});

test("checkSkillsSync detects missing mirror redirectors", async () => {
  const root = await mkdtemp(join(tmpdir(), "hygiene-skills-"));
  await writeFixture(root, {
    "skills/demo/SKILL.md": "---\nname: demo\n---\n",
    ".cursor/skills/demo/SKILL.md": "---\nname: demo\n---\n",
  });
  const res = checkSkillsSync(root);
  assert.equal(res.ok, false);
  assert.ok(res.issues.some((i) => i.includes(".claude/skills/demo")));
});

test("checkDocContracts catches stale React >=18 claims", async () => {
  const root = await mkdtemp(join(tmpdir(), "hygiene-docs-"));
  await writeFixture(root, {
    "packages/ui/package.json": JSON.stringify({
      peerDependencies: { react: ">=19" },
    }),
    "AGENTS.md": "Requires React >=18",
    "CONSUMER.md": "React >=19",
    "README.md": "React >=19",
    "packages/ui/README.md": "React >=19",
  });
  const res = checkDocContracts(root);
  assert.equal(res.ok, false);
  assert.ok(res.issues.some((i) => i.includes("AGENTS.md")));
});
