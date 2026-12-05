import { SymbolInformationCircle } from "@aviala-design/icons";
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeaderText,
  DrawerTrigger,
  HoverPopover,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeaderText,
  ModalTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@aviala-design/spiral";
import { ModelManagementModalDemo } from "../../ModelManagementModalDemo";
import { SectionHeader } from "../SectionHeader";
import { ShowcaseCard } from "../ShowcaseCard";

const SIDES = ["top", "right", "bottom", "left"] as const;
const DRAWER_SIDES = ["right", "left", "bottom"] as const;

export function OverlaysSection() {
  return (
    <div>
      <SectionHeader
        kicker="Layered surfaces"
        title="Overlays"
        description="Hints, panels and surfaces that float above the page — each with one shared pointer, shadow and motion language."
        meta="6 showcases"
      />

      <div className="studio-grid">
        <ShowcaseCard
          title="Tooltip"
          description="Four placements on the inverted caption surface."
          tag="Overlay"
        >
          <div className="studio-row studio-row--center">
            {SIDES.map((side) => (
              <Tooltip key={side}>
                <TooltipTrigger asChild>
                  <Button mode="second" size="small">
                    {side}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side={side}>
                  Tooltip on {side}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Popover"
          description="Three appearances: neutral, primary and tooltip skin."
          tag="Overlay"
        >
          <div className="studio-row studio-row--center">
            <Popover>
              <PopoverTrigger asChild>
                <Button mode="default">Neutral</Button>
              </PopoverTrigger>
              <PopoverContent showArrow className="studio-popover-sm">
                Rich content panel with the same surface as the Select menu.
              </PopoverContent>
            </Popover>
            <Popover>
              <PopoverTrigger asChild>
                <Button mode="default">Primary</Button>
              </PopoverTrigger>
              <PopoverContent appearance="primary" showArrow>
                Primary surface with foreground-on-primary text.
              </PopoverContent>
            </Popover>
            <Popover>
              <PopoverTrigger asChild>
                <Button mode="default">Tooltip</Button>
              </PopoverTrigger>
              <PopoverContent appearance="tooltip" showArrow>
                Tooltip skin, popover interaction.
              </PopoverContent>
            </Popover>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Hover popover"
          description="Hover intent on desktop, tap on touch."
          tag="Interactive"
        >
          <HoverPopover
            content={
              <div className="studio-hover-preview">
                <p className="studio-hover-preview__copy">
                  Rich preview with interactive content.
                </p>
                <div className="studio-hover-preview__actions">
                  <Button mode="primary" size="small">
                    Action
                  </Button>
                  <Button mode="second" size="small">
                    Cancel
                  </Button>
                </div>
              </div>
            }
          >
            <Button mode="default">Hover me</Button>
          </HoverPopover>
        </ShowcaseCard>

        <ShowcaseCard
          title="Drawer"
          description="Right, left and bottom sheets with composed footers."
          tag="Overlay"
        >
          <div className="studio-row studio-row--center">
            {DRAWER_SIDES.map((position) => (
              <Drawer key={position}>
                <DrawerTrigger asChild>
                  <Button mode="default" className="studio-capitalize">
                    {position}
                  </Button>
                </DrawerTrigger>
                <DrawerContent position={position}>
                  <DrawerHeaderText
                    showIcon
                    icon={
                      <SymbolInformationCircle
                        thickness="Regular"
                        mode="fill"
                        aria-hidden
                      />
                    }
                    title={`${position} drawer`}
                    description="Supporting caption in the header."
                  />
                  <DrawerBody
                    layout="text"
                    title="Section title"
                    description="Body copy for the drawer."
                  />
                  <DrawerFooter>
                    <Button mode="second">Cancel</Button>
                    <Button mode="primary">Confirm</Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
            ))}
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Modal"
          description="A focused dialog with composed header, body and footer."
          tag="Overlay"
        >
          <Modal>
            <ModalTrigger asChild>
              <Button mode="default">Open modal</Button>
            </ModalTrigger>
            <ModalContent>
              <ModalHeaderText
                showIcon
                icon={
                  <SymbolInformationCircle
                    thickness="Regular"
                    mode="fill"
                    aria-hidden
                  />
                }
                title="Confirm changes"
                description="This action updates the shared workspace."
              />
              <ModalBody
                layout="text"
                title="Before you continue"
                description="Composed headers, body slots and footers share the same modal tokens."
              />
              <ModalFooter>
                <Button mode="second">Cancel</Button>
                <Button mode="primary">Confirm</Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
        </ShowcaseCard>

        <ShowcaseCard
          title="Model management"
          description="Navigation, cards and cascaders composed inside a large modal."
          tag="Composed"
          align="start"
        >
          <div className="studio-picker-stack">
            <ModelManagementModalDemo />
            <p className="studio-overlay-note">
              A product-scale shell that keeps Modal, Navigation, Card and
              Cascader on the same theme.
            </p>
          </div>
        </ShowcaseCard>
      </div>
    </div>
  );
}