import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Cascader,
  CascaderColumn,
  CascaderContent,
  CascaderItem,
  CascaderMenu,
  CascaderTrigger,
  type CascaderAppearance,
} from "./cascader";

function renderTrigger(appearance: CascaderAppearance) {
  return renderToStaticMarkup(
    <Cascader>
      <CascaderTrigger appearance={appearance} />
    </Cascader>
  );
}

describe("Cascader server rendering", () => {
  it("maps trigger appearance onto modifier classes", () => {
    expect(renderTrigger("default")).not.toMatch(
      /aviala-cascader-trigger--(outline|no-background)/
    );
    expect(renderTrigger("outline")).toContain(
      "aviala-cascader-trigger--outline"
    );
    expect(renderTrigger("no-background")).toContain(
      "aviala-cascader-trigger--no-background"
    );
  });

  it("renders dangerous, people and more-function items", () => {
    const html = renderToStaticMarkup(
      <Cascader defaultOpen>
        <CascaderTrigger />
        <CascaderContent portalled={false}>
          <CascaderMenu>
            <CascaderColumn>
              <CascaderItem value="delete" variant="dangerous">
                Delete
              </CascaderItem>
              <CascaderItem value="alex" layout="people" subtitle="Design lead">
                Alex Chen
              </CascaderItem>
              <CascaderItem
                value="more"
                showMoreFunction
                moreAction={<span>More</span>}
              >
                Settings
              </CascaderItem>
            </CascaderColumn>
          </CascaderMenu>
        </CascaderContent>
      </Cascader>
    );
    expect(html).toContain('data-variant="dangerous"');
    expect(html).toContain('data-layout="people"');
    expect(html).toContain("aviala-cascader-item__avatar");
    expect(html).toContain("aviala-cascader-item__subtitle");
    expect(html).toContain("Design lead");
    expect(html).toContain("aviala-cascader-item__more");
    expect(html).toContain('data-focus-ring="none"');
  });
});
