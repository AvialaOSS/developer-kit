import {
  DirectionArrowRight,
  GeneralSetting,
  iconCatalog,
} from "@aviala-design/icons";
import {
  Button,
  Fieldset,
  Input,
  Link,
  List,
  ListItem,
  Select,
  SelectContent,
  SelectItem,
  SelectItemGroup,
  SelectTrigger,
} from "@aviala-design/spiral";
import { FormField } from "@aviala-design/spiral/form";
import { useId } from "react";
import { SectionHeader } from "../SectionHeader";
import { ShowcaseCard } from "../ShowcaseCard";

const SEMANTIC_TOKENS = [
  "--primary",
  "--secondary",
  "--accent",
  "--destructive",
  "--muted",
  "--background",
  "--foreground",
  "--border",
] as const;

export function ListsTokensSection() {
  const id = useId();

  return (
    <div>
      <SectionHeader
        kicker="Structure & foundation"
        title="Lists & Tokens"
        description="Rows for settings, composed form groups, and the semantic variables every component resolves through."
        meta="4 showcases"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ShowcaseCard
          title="List"
          description="Select, action and switch rows with shaped leading icons."
          tag="UI SDK"
          align="start"
        >
          <List title="Workspace settings" className="w-full max-w-md">
            <ListItem
              itemType="select"
              leading="shaped"
              title="Display mode"
              subtitle="Choose how content appears"
              select={
                <Select defaultValue="comfortable">
                  <SelectTrigger
                    size="regular"
                    placeholder="Display mode"
                    leftIcon={
                      <GeneralSetting width={13} height={13} aria-hidden />
                    }
                    className="w-full"
                  />
                  <SelectContent portalled={false}>
                    <SelectItemGroup>
                      <SelectItem value="comfortable">Comfortable</SelectItem>
                      <SelectItem value="compact">Compact</SelectItem>
                    </SelectItemGroup>
                  </SelectContent>
                </Select>
              }
            />
            <ListItem
              itemType="action"
              leading="default"
              title="Manage account"
              subtitle="Profile and security"
            />
            <ListItem
              itemType="switch"
              leading="none"
              title="Notifications"
              subtitle="Enable push alerts"
              switchProps={{ defaultChecked: true }}
            />
          </List>
        </ShowcaseCard>

        <ShowcaseCard
          title="System composition"
          description="Fieldset, FormField and actions in one group."
          tag="Composed"
          align="start"
        >
          <Fieldset
            title="Account settings"
            description="A token-driven form section."
            className="w-full max-w-md"
          >
            <div className="flex flex-col gap-4">
              <FormField label="Display name" htmlFor={`${id}-name`}>
                <Input id={`${id}-name`} defaultValue="Aviala User" />
              </FormField>
              <div className="flex flex-wrap gap-2">
                <Button mode="primary">Save</Button>
                <Button mode="default">Cancel</Button>
              </div>
            </div>
          </Fieldset>
        </ShowcaseCard>

        <ShowcaseCard
          title="Color palette"
          description="The semantic variables behind every surface."
          tag="Tokens"
        >
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
            {SEMANTIC_TOKENS.map((token) => (
              <div
                key={token}
                className="overflow-hidden rounded-lg border border-border bg-card"
              >
                <div
                  className="h-10 border-b border-border/60"
                  style={{ background: `var(${token})` }}
                />
                <p className="truncate px-2 py-1.5 font-mono text-[10px] text-muted-foreground">
                  {token}
                </p>
              </div>
            ))}
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Icon gallery"
          description="Browse and sync the generated Aviala icon set."
          tag="Icons"
        >
          <div className="flex w-full flex-col items-start gap-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {iconCatalog.length} generated icons with live thickness and mode
              previews, plus the Figma sync console.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/icons"
                level="text"
                mode="noBackgroundCustom"
                rightIcon={
                  <DirectionArrowRight width={13} height={13} aria-hidden />
                }
              >
                Open icon gallery
              </Link>
              <Link
                href="/icon-sync"
                level="text"
                mode="noBackgroundCustom"
                rightIcon={
                  <DirectionArrowRight width={13} height={13} aria-hidden />
                }
              >
                Open sync console
              </Link>
            </div>
          </div>
        </ShowcaseCard>
      </div>
    </div>
  );
}