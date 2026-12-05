import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { UploadList, UploadListItem } from "./upload";

describe("UploadList", () => {
  it("defaults to the plain variant", () => {
    const html = renderToStaticMarkup(
      <UploadList>
        <UploadListItem fileName="a.pdf" />
      </UploadList>
    );
    expect(html).toContain("aviala-upload-list");
    expect(html).toContain('data-variant="default"');
  });

  it("renders the grouped variant", () => {
    const html = renderToStaticMarkup(<UploadList variant="grouped" />);
    expect(html).toContain('data-variant="grouped"');
  });
});

describe("UploadListItem", () => {
  it("renders file name, description and status", () => {
    const html = renderToStaticMarkup(
      <UploadListItem
        fileName="a.pdf"
        description="1.2 MB"
        status="success"
      />
    );
    expect(html).toContain("aviala-upload-list-item");
    expect(html).toContain('data-status="success"');
    expect(html).toContain("a.pdf");
    expect(html).toContain("1.2 MB");
    expect(html).toContain("aviala-upload-list-item__title");
    expect(html).toContain("aviala-upload-list-item__description");
  });

  it("accepts meta as a description alias", () => {
    const html = renderToStaticMarkup(
      <UploadListItem fileName="a.pdf" meta="2 MB" />
    );
    expect(html).toContain("2 MB");
    expect(html).toContain("aviala-upload-list-item__description");
  });

  it("prefers description over meta", () => {
    const html = renderToStaticMarkup(
      <UploadListItem fileName="a.pdf" description="1 MB" meta="2 MB" />
    );
    expect(html).toContain("1 MB");
    expect(html).not.toContain("2 MB");
  });

  it("shows the progress bar only while uploading", () => {
    const uploading = renderToStaticMarkup(
      <UploadListItem status="uploading" fileName="a.pdf" progress={45} />
    );
    expect(uploading).toContain("aviala-upload-list-item__progress");
    expect(uploading).toContain('data-status="uploading"');

    const success = renderToStaticMarkup(
      <UploadListItem status="success" fileName="a.pdf" progress={45} />
    );
    expect(success).not.toContain("aviala-upload-list-item__progress");
  });

  it("renders callback-driven action buttons with locale labels", () => {
    const html = renderToStaticMarkup(
      <UploadListItem
        status="error"
        fileName="a.pdf"
        onRetry={() => {}}
        onRemove={() => {}}
      />
    );
    expect(html).toContain("aviala-upload-list-item__actions");
    expect(html).toContain('aria-label="重试"');
    expect(html).toContain('aria-label="删除"');
  });

  it("renders preview only for success items", () => {
    const success = renderToStaticMarkup(
      <UploadListItem status="success" fileName="a.pdf" onPreview={() => {}} />
    );
    expect(success).toContain('aria-label="预览"');

    const uploading = renderToStaticMarkup(
      <UploadListItem
        status="uploading"
        fileName="a.pdf"
        onPreview={() => {}}
      />
    );
    expect(uploading).not.toContain('aria-label="预览"');
  });

  it("renders custom actions instead of the default buttons", () => {
    const html = renderToStaticMarkup(
      <UploadListItem
        fileName="a.pdf"
        actions={<button type="button">custom</button>}
        onRemove={() => {}}
      />
    );
    expect(html).toContain("custom");
    expect(html).not.toContain('aria-label="删除"');
  });

  it("omits the actions row when nothing is provided", () => {
    const html = renderToStaticMarkup(<UploadListItem fileName="a.pdf" />);
    expect(html).not.toContain("aviala-upload-list-item__actions");
  });
});