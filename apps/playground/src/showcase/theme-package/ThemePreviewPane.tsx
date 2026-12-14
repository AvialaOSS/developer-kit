import {
  Badge,
  Button,
  Checkbox,
  Input,
  Label,
  Link,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Progress,
  RadioGroup,
  RadioInput,
  SegmentatorGroup,
  SegmentatorItem,
  Slider,
  Switch,
  ThemeProvider,
  useTheme,
  type DefinedTheme,
} from "@aviala-design/spiral";
import { avialaProjectCssOptions } from "@aviala-design/tokens/project";
import { useEffect, useId, useMemo, useState } from "react";
import type { RampPair } from "./brand-theme";

export type PreviewSettings = {
  density: "default" | "mobile-friendly";
  effects: boolean;
};

function PreviewControls({
  mode,
  density,
  effects,
}: PreviewSettings & { mode: "light" | "dark" }) {
  const { setMode, setDensity, setEffects } = useTheme();
  useEffect(() => {
    setMode(mode);
    setDensity(density);
    setEffects(effects);
  }, [mode, density, effects, setMode, setDensity, setEffects]);
  return null;
}

function ComponentPreview() {
  const id = useId();
  return (
    <div className="brand-preview__gallery">
      <section className="studio-stack">
        <h3>操作与状态</h3>
        <div className="studio-row">
          <Button type="button" mode="primary">
            主要操作
          </Button>
          <Button type="button" mode="secondary">
            次要操作
          </Button>
          <Button type="button" mode="outline">
            描边
          </Button>
          <Button type="button" disabled>
            禁用
          </Button>
        </div>
        <div className="studio-row">
          <Badge style="theme">品牌标签</Badge>
          <Badge style="success">成功</Badge>
          <Badge style="warning">警告</Badge>
          <Badge style="fail">错误</Badge>
          <Link href="#theme-export">查看主题包</Link>
        </div>
      </section>
      <section className="studio-stack">
        <h3>输入与选择</h3>
        <div className="studio-field">
          <Label htmlFor={`${id}-project`}>项目名称</Label>
          <Input
            id={`${id}-project`}
            name={`${id}-project`}
            placeholder="输入文字，检查焦点效果"
          />
        </div>
        <div className="studio-row">
          <Checkbox id={`${id}-check`} defaultChecked />
          <Label htmlFor={`${id}-check`}>接收更新</Label>
          <Switch id={`${id}-switch`} defaultChecked />
          <Label htmlFor={`${id}-switch`}>自动保存</Label>
        </div>
        <RadioGroup
          defaultValue="standard"
          aria-label="预览套餐"
          direction="horizontal"
        >
          <RadioInput value="standard" title="标准版" />
          <RadioInput value="team" title="团队版" />
        </RadioGroup>
        <SegmentatorGroup defaultValue="overview" equalWidth>
          <SegmentatorItem value="overview">概览</SegmentatorItem>
          <SegmentatorItem value="details">详情</SegmentatorItem>
          <SegmentatorItem value="activity">动态</SegmentatorItem>
        </SegmentatorGroup>
      </section>
      <section className="studio-stack">
        <h3>进度与浮层</h3>
        <Slider
          defaultValue={[42]}
          showValueTooltip
          aria-label="预览进度滑块"
        />
        <Progress value={64} />
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" mode="default">
              打开浮层
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <div className="studio-stack">
              <p>浮层跟随当前预览主题，而不是外层 Studio。</p>
              <Button type="button" mode="primary">
                主题内操作
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </section>
    </div>
  );
}

function Ramp({ label, colors }: { label: string; colors: string[] }) {
  return (
    <div className="brand-ramp">
      <p className="brand-ramp__label">{label}</p>
      <ol className="brand-ramp__steps">
        {colors.map((color, index) => (
          <li key={index} title={`primary-${index + 1} · ${color}`}>
            <span className="brand-ramp__color" style={{ background: color }} />
            <span className="brand-ramp__number">{index + 1}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ThemePreviewPane({
  theme,
  mode,
  settings,
  ramps,
  baseRamps,
  showBase,
}: {
  theme: DefinedTheme;
  mode: "light" | "dark";
  settings: PreviewSettings;
  ramps: RampPair;
  baseRamps: RampPair;
  showBase: boolean;
}) {
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const cssOptions = useMemo(
    () => avialaProjectCssOptions(theme.base.project),
    [theme.base.project]
  );
  return (
    <div ref={setTarget} className="brand-preview" data-preview-mode={mode}>
      {target && (
        <ThemeProvider
          theme={theme}
          projectTarget={target}
          projectCssOptions={cssOptions}
          storageKey={`spiral-brand-preview:${mode}`}
          defaultMode={mode}
          defaultDensity={settings.density}
          defaultEffects={settings.effects}
        >
          <PreviewControls mode={mode} {...settings} />
          <header className="brand-preview__head">
            <div>
              <p className="studio-kicker">
                {mode === "light" ? "Light" : "Dark"}
              </p>
              <h2>{mode === "light" ? "浅色" : "深色"}预览</h2>
            </div>
            <Badge style={showBase ? "normal" : "theme"}>
              {showBase ? "ALD 原稿" : "业务品牌"}
            </Badge>
          </header>
          <div className="brand-preview__ramps">
            <Ramp label="业务品牌 · 12 阶" colors={ramps[mode]} />
            <Ramp label="ALD 原稿 · 手调基线" colors={baseRamps[mode]} />
          </div>
          <ComponentPreview />
        </ThemeProvider>
      )}
    </div>
  );
}
