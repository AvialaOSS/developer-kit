import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "./popover";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalHeaderText,
  ModalTrigger,
} from "./modal";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeaderText,
  DrawerTrigger,
} from "./drawer";

describe("Tooltip SSR", () => {
  it("renders the Spiral surface, caret and open state state attributes", () => {
    const html = renderToStaticMarkup(
      <Tooltip defaultOpen>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Save changes</TooltipContent>
      </Tooltip>
    );

    expect(html).toContain("aviala-tooltip-content");
    expect(html).toContain("aviala-tooltip-content__surface");
    expect(html).toContain("aviala-tooltip-content__arrow");
    expect(html).toContain('data-state="delayed-open"');
    expect(html).toContain("Save changes");
  });

  it("supports asChild without adding a wrapper around the trigger", () => {
    const html = renderToStaticMarkup(
      <Tooltip defaultOpen>
        <TooltipTrigger asChild>
          <button id="tooltip-anchor">Save</button>
        </TooltipTrigger>
        <TooltipContent>Save changes</TooltipContent>
      </Tooltip>
    );

    expect(html.match(/id="tooltip-anchor"/g)).toHaveLength(1);
    expect(html).not.toMatch(/<button[^>]*>\s*<button/);
  });
});

describe("Popover SSR", () => {
  it("renders the panel with the open data state and appearance", () => {
    const html = renderToStaticMarkup(
      <Popover defaultOpen>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent showArrow>Panel body</PopoverContent>
      </Popover>
    );

    expect(html).toContain("aviala-popover-content");
    expect(html).toContain("aviala-popover-content__surface");
    expect(html).toContain("aviala-popover-content__arrow");
    expect(html).toContain('data-appearance="default"');
    expect(html).toContain('data-state="open"');
    expect(html).toContain("Panel body");
  });

  it("renders PopoverAnchor asChild onto a single element", () => {
    const html = renderToStaticMarkup(
      <Popover defaultOpen>
        <PopoverAnchor asChild>
          <span id="custom-anchor">Anchor</span>
        </PopoverAnchor>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Panel body</PopoverContent>
      </Popover>
    );

    expect(html.match(/id="custom-anchor"/g)).toHaveLength(1);
    expect(html).not.toContain('<div id="custom-anchor"');
  });

  it("keeps the closed data state for keepMounted content", () => {
    const html = renderToStaticMarkup(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent keepMounted>Panel body</PopoverContent>
      </Popover>
    );

    expect(html).toContain('data-state="closed"');
    expect(html).toContain('hidden=""');
  });
});

describe("Modal SSR", () => {
  it("renders overlay, panel and typography with open state attributes", () => {
    const html = renderToStaticMarkup(
      <Modal defaultOpen>
        <ModalTrigger>Open</ModalTrigger>
        <ModalContent>
          <ModalHeaderText
            title="Delete draft"
            description="This cannot be undone."
          />
          <ModalBody>Body copy</ModalBody>
        </ModalContent>
      </Modal>
    );

    expect(html).toContain("aviala-modal-overlay");
    expect(html).toContain("aviala-modal-content");
    expect(html).toContain("aviala-modal-content__surface");
    expect(html).toContain("aviala-modal__title");
    expect(html).toContain("aviala-typography--text");
    expect(html).toContain("aviala-modal__description");
    expect(html).toContain("Delete draft");
    expect(html).toContain("Body copy");
    expect(
      (html.match(/data-state="open"/g) ?? []).length
    ).toBeGreaterThanOrEqual(2);
  });

  it("keeps a closed panel mounted with the closed data state", () => {
    const html = renderToStaticMarkup(
      <Modal>
        <ModalTrigger>Open</ModalTrigger>
        <ModalContent keepMounted>Body copy</ModalContent>
      </Modal>
    );

    expect(html).toContain("aviala-modal-content");
    expect(html).toContain('data-state="closed"');
  });
});

describe("Drawer SSR", () => {
  it("renders the positioned panel, overlay and typography", () => {
    const html = renderToStaticMarkup(
      <Drawer defaultOpen>
        <DrawerTrigger>Open</DrawerTrigger>
        <DrawerContent position="left">
          <DrawerHeaderText title="Filters" description="Narrow the results." />
          <DrawerBody>Body copy</DrawerBody>
        </DrawerContent>
      </Drawer>
    );

    expect(html).toContain("aviala-drawer-overlay");
    expect(html).toContain("aviala-drawer-content");
    expect(html).toContain("aviala-drawer-content--position-left");
    expect(html).toContain('data-position="left"');
    expect(html).toContain("aviala-drawer-content__surface");
    expect(html).toContain("aviala-drawer__title");
    expect(html).toContain("aviala-drawer__description");
    expect(html).toContain("Filters");
    expect(html).toContain("Body copy");
    expect(
      (html.match(/data-state="open"/g) ?? []).length
    ).toBeGreaterThanOrEqual(2);
  });

  it("keeps a closed panel mounted with the closed data state", () => {
    const html = renderToStaticMarkup(
      <Drawer>
        <DrawerTrigger>Open</DrawerTrigger>
        <DrawerContent position="bottom" keepMounted>
          Body copy
        </DrawerContent>
      </Drawer>
    );

    expect(html).toContain("aviala-drawer-content--position-bottom");
    expect(html).toContain('data-state="closed"');
  });
});
