import {
  Badge,
  Button,
  ColorPicker,
  ColorPickerContent,
  ColorPickerTrigger,
  Input,
  Label,
  Switch,
  defineTheme,
} from "@aviala-design/spiral";
import {
  THEME_ARCHIVE_VERSION,
  materializeTheme,
  verifyProjectRelease,
  sha256ContentHasher,
  type ProjectRelease,
} from "@aviala-design/tokens/project";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
} from "react";
import { SectionHeader } from "../showcase/SectionHeader";
import { StudioHeader } from "../showcase/StudioHeader";
import { loadPreviewBaseRelease } from "../showcase/theme-package/base-preview";
import {
  buildBrandThemePackage,
  isBrandSeed,
  normalizeSeed,
  readBaseBrandRamps,
  generateBrandRamps,
  validatePackageName,
} from "../showcase/theme-package/brand-theme";
import {
  themePackageFiles,
  themePackageTar,
} from "../showcase/theme-package/package-files";
import {
  ThemePreviewPane,
  type PreviewSettings,
} from "../showcase/theme-package/ThemePreviewPane";
import "../showcase/theme-package/brand-theme.css";

const DRAFT_KEY = "spiral:brand-theme-draft:v1";
const DEFAULT_DRAFT = {
  seed: "#FFB300",
  name: "omniweb",
  displayName: "omniWeb",
};
// Candidate colors are authoring inputs, not hardcoded interface colors.
const CANDIDATES = [
  { name: "已选品牌色", seed: "#FFB300" },
  { name: "ALD 同种子", seed: "#FF5532" },
  { name: "蓝色", seed: "#0E63B3" },
  { name: "紫色", seed: "#7B61FF" },
  { name: "绿色", seed: "#00A870" },
];

type Draft = typeof DEFAULT_DRAFT;
type Errors = Partial<Record<"seed" | "name", string>>;

function readDraft(): Draft {
  try {
    const saved = JSON.parse(
      localStorage.getItem(DRAFT_KEY) ?? "null"
    ) as Partial<Draft> | null;
    // Only migrate the original placeholder, preserving custom draft names.
    if (
      saved?.name === "business-brand" &&
      saved.displayName === "业务品牌（名称待定）" &&
      typeof saved.seed === "string" &&
      saved.seed.toUpperCase() === DEFAULT_DRAFT.seed
    )
      return DEFAULT_DRAFT;
    return {
      seed:
        typeof saved?.seed === "string" && isBrandSeed(saved.seed)
          ? normalizeSeed(saved.seed)
          : DEFAULT_DRAFT.seed,
      name:
        typeof saved?.name === "string" && !validatePackageName(saved.name)
          ? saved.name
          : DEFAULT_DRAFT.name,
      displayName:
        typeof saved?.displayName === "string"
          ? saved.displayName.slice(0, 100)
          : DEFAULT_DRAFT.displayName,
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Allow the browser to start consuming the blob before releasing it.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function ThemePackagePage() {
  const [draft, setDraft] = useState<Draft>(readDraft);
  const [previewSeed, setPreviewSeed] = useState(() => draft.seed);
  const [release, setRelease] = useState<ProjectRelease>();
  const [failure, setFailure] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const [showBase, setShowBase] = useState(false);
  const [settings, setSettings] = useState<PreviewSettings>({
    density: "default",
    effects: true,
  });
  const [localSaved, setLocalSaved] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadPreviewBaseRelease().then(
      (base) => {
        if (!cancelled) setRelease(base);
      },
      (error: unknown) => {
        if (!cancelled) setFailure(String(error));
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isBrandSeed(draft.seed)) return;
    const timer = window.setTimeout(
      () => setPreviewSeed(normalizeSeed(draft.seed)),
      250
    );
    return () => window.clearTimeout(timer);
  }, [draft.seed]);

  useEffect(() => {
    try {
      // Persist valid values only; incomplete typing must not replace the last usable draft.
      const previous = readDraft();
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          seed: isBrandSeed(draft.seed)
            ? normalizeSeed(draft.seed)
            : previous.seed,
          name: validatePackageName(draft.name) ? previous.name : draft.name,
          displayName: draft.displayName,
        })
      );
      setLocalSaved(true);
    } catch {
      setLocalSaved(false);
    }
  }, [draft]);

  const preview = useMemo(() => {
    if (!release) return null;
    const theme = buildBrandThemePackage({
      release,
      seed: previewSeed,
      name: validatePackageName(draft.name) ? DEFAULT_DRAFT.name : draft.name,
      displayName: draft.displayName,
    });
    const baseline = {
      schemaVersion: 1,
      meta: { name: "ald-baseline", displayName: "ALD 原稿" },
      base: theme.base,
      overlay: { id: "ald-baseline", base: theme.base, overrides: [] },
    };
    return {
      theme,
      defined: defineTheme({ package: theme, base: release }),
      baseline: defineTheme({ package: baseline, base: release }),
      ramps: generateBrandRamps(previewSeed),
      baseRamps: readBaseBrandRamps(release.project),
    };
  }, [release, previewSeed, draft.name, draft.displayName]);

  function edit(field: keyof Draft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    setNotice("");
    if (field === "seed" && isBrandSeed(value))
      setErrors((current) => ({ ...current, seed: undefined }));
    if (field === "name" && !validatePackageName(value))
      setErrors((current) => ({ ...current, name: undefined }));
  }

  function validate(): Errors {
    return {
      seed: isBrandSeed(draft.seed)
        ? undefined
        : "请输入不透明的六位 HEX 颜色，例如 #0E63B3。",
      name: validatePackageName(draft.name) ?? undefined,
    };
  }

  function validateOnBlur(
    field: keyof Errors,
    event: FocusEvent<HTMLInputElement>
  ) {
    // Submit validates every field; showing a blur error first would move the
    // submit button between pointer down and up, dropping the click.
    if (event.relatedTarget?.getAttribute("type") === "submit") return;
    setErrors((current) => ({ ...current, [field]: validate()[field] }));
  }

  async function exportPackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (exporting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    const first = nextErrors.seed
      ? "brand-seed"
      : nextErrors.name
        ? "brand-name"
        : null;
    if (first) {
      formRef.current?.querySelector<HTMLInputElement>(`#${first}`)?.focus();
      setNotice("请先修正标记的字段，再导出。");
      return;
    }
    if (!release) {
      setNotice("Base 快照尚未就绪，暂时无法导出。");
      return;
    }
    setExporting(true);
    setNotice("");
    try {
      const seed = normalizeSeed(draft.seed);
      setPreviewSeed(seed);
      const theme = buildBrandThemePackage({
        release,
        seed,
        name: draft.name,
        displayName: draft.displayName,
      });
      // Explicitly verify the supplied snapshot even when materialization is cached.
      await verifyProjectRelease(release, sha256ContentHasher);
      await materializeTheme(theme.overlay, release, sha256ContentHasher);
      const files = themePackageFiles(theme, release);
      if (typeof CompressionStream === "undefined") {
        // No compression dependency: the complete JSON pair remains portable.
        download(
          new Blob([files["theme.json"]!], { type: "application/json" }),
          `${draft.name}.theme.json`
        );
        download(
          new Blob([files["base-release.json"]!], { type: "application/json" }),
          `${draft.name}.base-release.json`
        );
        setNotice(
          "浏览器不支持 gzip；已导出主题与 Base 两个 JSON，可直接用于 defineTheme。"
        );
      } else {
        const tar = themePackageTar(files);
        const stream = new Blob([tar])
          .stream()
          .pipeThrough(new CompressionStream("gzip"));
        const blob = await new Response(stream).blob();
        download(blob, `${draft.name}-${THEME_ARCHIVE_VERSION}.tgz`);
        setNotice(
          `已导出 @aviala-bot/${draft.name}，品牌种子 ${seed}。仅本地草稿，未发布。`
        );
      }
    } catch (error) {
      setNotice(
        `导出失败：${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      setExporting(false);
    }
  }

  const catchingUp =
    isBrandSeed(draft.seed) && normalizeSeed(draft.seed) !== previewSeed;
  return (
    <div className="studio-root brand-studio-root">
      <StudioHeader />
      <main className="brand-page">
        <SectionHeader
          kicker="Theme package · local draft"
          title="先看效果，再定品牌色"
          description="只替换品牌 primary 的 12 阶浅色与深色色阶。中性色、状态色和组件定义沿用 ALD Base；无需 Companion，不写回原稿。"
          meta={<Badge style="normal">24 项覆盖 · 未发布</Badge>}
        />
        <div className="brand-authoring">
          <form
            ref={formRef}
            id="theme-export"
            noValidate
            onSubmit={exportPackage}
            aria-labelledby="brand-form-title"
            className="brand-form"
          >
            <h2 id="brand-form-title">业务主题草稿</h2>
            <div className="studio-field">
              <Label htmlFor="brand-seed">品牌色（必填）</Label>
              <div className="brand-color-input">
                <ColorPicker
                  value={
                    isBrandSeed(draft.seed)
                      ? normalizeSeed(draft.seed)
                      : previewSeed
                  }
                  format="hex"
                  onChange={(value) => {
                    if (isBrandSeed(value)) edit("seed", normalizeSeed(value));
                    else
                      setNotice(
                        "主题种子不支持透明色，请将取色器的透明度设为 100%。"
                      );
                  }}
                >
                  <ColorPickerTrigger aria-label="打开品牌取色器" />
                  <ColorPickerContent
                    showEyedropper={false}
                    showPresets={false}
                  />
                </ColorPicker>
                <Input
                  id="brand-seed"
                  name="seed"
                  value={draft.seed}
                  required
                  pattern="#[0-9a-fA-F]{6}"
                  maxLength={9}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={Boolean(errors.seed)}
                  aria-describedby="brand-seed-help brand-seed-error"
                  onChange={(event) => edit("seed", event.target.value)}
                  onBlur={(event) => validateOnBlur("seed", event)}
                />
              </div>
              <p id="brand-seed-help" className="brand-help">
                六位 HEX，不含透明度。预览稍作延迟以保持取色流畅。
              </p>
              <p
                id="brand-seed-error"
                className="brand-error"
                aria-live="polite"
              >
                {errors.seed}
              </p>
            </div>
            <div
              className="brand-candidates"
              role="group"
              aria-label="候选品牌色"
            >
              {CANDIDATES.map((candidate) => (
                <button
                  key={candidate.seed}
                  type="button"
                  className="brand-candidate"
                  aria-pressed={draft.seed.toUpperCase() === candidate.seed}
                  onClick={() => edit("seed", candidate.seed)}
                >
                  <span
                    className="brand-candidate__dot"
                    style={{ background: candidate.seed }}
                    aria-hidden
                  />
                  {candidate.name}
                </button>
              ))}
            </div>
            <div className="brand-metadata">
              <div className="studio-field">
                <Label htmlFor="brand-name">npm 包后缀（必填）</Label>
                <Input
                  id="brand-name"
                  name="name"
                  value={draft.name}
                  required
                  pattern="[a-z0-9]([a-z0-9\-]*[a-z0-9])?"
                  maxLength={214}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby="brand-name-help brand-name-error"
                  onChange={(event) => edit("name", event.target.value)}
                  onBlur={(event) => validateOnBlur("name", event)}
                />
                <p id="brand-name-help" className="brand-help">
                  小写字母、数字、连字符；@aviala-bot/{draft.name || "…"}
                </p>
                <p
                  id="brand-name-error"
                  className="brand-error"
                  aria-live="polite"
                >
                  {errors.name}
                </p>
              </div>
              <div className="studio-field">
                <Label htmlFor="brand-display-name">展示名称</Label>
                <Input
                  id="brand-display-name"
                  name="displayName"
                  value={draft.displayName}
                  maxLength={100}
                  onChange={(event) => edit("displayName", event.target.value)}
                />
              </div>
            </div>
            <div className="studio-row">
              <Button type="submit" mode="primary" loading={exporting}>
                导出本地 npm 主题包
              </Button>
              <span className="brand-help">
                {localSaved
                  ? "草稿已保存在此浏览器"
                  : "浏览器存储不可用，刷新前请导出"}
              </span>
            </div>
            <p className="brand-help" role="status">
              {notice}
            </p>
          </form>
          <aside className="brand-contract">
            <h2>这份包包含什么</h2>
            <p>
              主题 overlay + 匹配的完整 Base 快照，使用真实的 defineTheme /
              ThemeProvider 管线。导出前重新校验哈希与引用。
            </p>
            <dl>
              <div>
                <dt>覆盖范围</dt>
                <dd>primary-1…12 × Light / Dark</dd>
              </div>
              <div>
                <dt>Base</dt>
                <dd>2.0.0 · 本地预览快照</dd>
              </div>
              <div>
                <dt>发布状态</dt>
                <dd>private: true · 不上传、不发布</dd>
              </div>
              <div>
                <dt>快照哈希</dt>
                <dd className="brand-hash">
                  {release?.contentHash ?? "正在计算…"}
                </dd>
              </div>
            </dl>
            <p>
              同样的 #FF5532 种子也会与 ALD 手调色阶有所不同。浅色第 8
              阶等于种子；深色第 8 阶经过暗色校准。
            </p>
          </aside>
        </div>
        <section
          aria-labelledby="brand-preview-title"
          className="studio-stack--loose studio-stack"
        >
          <div className="brand-preview-toolbar">
            <div>
              <h2 id="brand-preview-title">组件实景对照</h2>
              <p className="brand-help">
                {showBase
                  ? "正在查看 ALD 原稿；上方设置仍用于业务主题导出。"
                  : `当前预览种子 ${previewSeed}${catchingUp ? " · 正在更新…" : ""}`}
              </p>
            </div>
            <div className="brand-preview-settings">
              <fieldset className="brand-density">
                <legend className="studio-sr-only">预览密度</legend>
                <label>
                  <input
                    type="radio"
                    name="density"
                    value="default"
                    checked={settings.density === "default"}
                    onChange={() =>
                      setSettings((current) => ({
                        ...current,
                        density: "default",
                      }))
                    }
                  />
                  默认
                </label>
                <label>
                  <input
                    type="radio"
                    name="density"
                    value="mobile-friendly"
                    checked={settings.density === "mobile-friendly"}
                    onChange={() =>
                      setSettings((current) => ({
                        ...current,
                        density: "mobile-friendly",
                      }))
                    }
                  />
                  触控
                </label>
              </fieldset>
              <Switch
                id="brand-effects"
                checked={settings.effects}
                onCheckedChange={(effects) =>
                  setSettings((current) => ({ ...current, effects }))
                }
              />
              <Label htmlFor="brand-effects">效果</Label>
              <Button
                type="button"
                mode={showBase ? "primary" : "default"}
                aria-pressed={showBase}
                onClick={() => setShowBase((value) => !value)}
              >
                {showBase ? "返回业务主题" : "对照 ALD 原稿"}
              </Button>
            </div>
          </div>
          {failure ? (
            <p className="brand-error" role="alert">
              无法加载 Base：{failure}
            </p>
          ) : preview ? (
            <div className="brand-preview-grid">
              {(["light", "dark"] as const).map((mode) => (
                <ThemePreviewPane
                  key={mode}
                  mode={mode}
                  theme={showBase ? preview.baseline : preview.defined}
                  settings={settings}
                  ramps={preview.ramps}
                  baseRamps={preview.baseRamps}
                  showBase={showBase}
                />
              ))}
            </div>
          ) : (
            <p className="brand-help" role="status">
              正在校验 Base 快照并准备预览…
            </p>
          )}
        </section>
        <details className="brand-consume">
          <summary>在 Vite / React 应用中使用导出的包</summary>
          <p className="brand-help">
            先安装 .tgz；这份快照只用于本地草稿，并不代表
            @aviala-design/base@2.0.0 已正式发布。更换 Base
            时需要主题升级流程，不能直接替换哈希。
          </p>
          <pre>
            <code>{`import theme from "@aviala-bot/${preview?.theme.meta.name ?? DEFAULT_DRAFT.name}";
import { ThemeProvider } from "@aviala-design/spiral";
import "@aviala-design/spiral/styles.css";

<ThemeProvider theme={theme}>
  <App />
</ThemeProvider>`}</code>
          </pre>
        </details>
      </main>
    </div>
  );
}
