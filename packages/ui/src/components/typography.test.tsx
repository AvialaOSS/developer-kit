import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Typography, typographyVariants } from "./typography";

describe("Typography levels", () => {
  it("maps the footnote level to its variant class", () => {
    expect(typographyVariants({ level: "footnote" })).toContain(
      "aviala-typography--footnote"
    );
  });

  it("renders footnote with the level class and default text content", () => {
    const html = renderToStaticMarkup(
      <Typography level="footnote">Note</Typography>
    );
    expect(html).toContain("aviala-typography--footnote");
    expect(html).toContain('data-content="text"');
    expect(html).toContain("Note");
  });

  it("keeps the existing levels intact", () => {
    expect(typographyVariants({ level: "title" })).toContain(
      "aviala-typography--title"
    );
    expect(typographyVariants({ level: "caption" })).toContain(
      "aviala-typography--caption"
    );
    expect(typographyVariants({})).toContain("aviala-typography--text");
  });

  it("supports the white tone on footnote", () => {
    const html = renderToStaticMarkup(
      <Typography level="footnote" tone="white">
        Note
      </Typography>
    );
    expect(html).toContain('data-tone="white"');
  });
});
