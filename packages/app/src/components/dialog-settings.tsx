import { Component } from "solid-js"
import { createMediaQuery } from "@solid-primitives/media"
import { Dialog } from "@opencode-ai/ui/dialog"
import { Tabs } from "@opencode-ai/ui/tabs"
import { Icon } from "@opencode-ai/ui/icon"
import { useLanguage } from "@/context/language"
import { usePlatform } from "@/context/platform"
import { SettingsGeneral } from "./settings-general"
import { SettingsKeybinds } from "./settings-keybinds"
import { SettingsProviders } from "./settings-providers"
import { SettingsModels } from "./settings-models"

export const DialogSettings: Component = () => {
  const language = useLanguage()
  const platform = usePlatform()
  const desktop = createMediaQuery("(min-width: 640px)")

  return (
    <Dialog size="x-large" transition>
      <Tabs
        orientation={desktop() ? "vertical" : "horizontal"}
        variant="settings"
        defaultValue="general"
        class="flex-1 min-h-0 !h-auto settings-dialog"
      >
        <Tabs.List>
          <Tabs.SectionTitle>{language.t("settings.section.desktop")}</Tabs.SectionTitle>
          <Tabs.Trigger value="general">
            <Icon name="sliders" />
            {language.t("settings.tab.general")}
          </Tabs.Trigger>
          <Tabs.Trigger value="shortcuts">
            <Icon name="keyboard" />
            {language.t("settings.tab.shortcuts")}
          </Tabs.Trigger>

          <Tabs.SectionTitle>{language.t("settings.section.server")}</Tabs.SectionTitle>
          <Tabs.Trigger value="providers">
            <Icon name="providers" />
            {language.t("settings.providers.title")}
          </Tabs.Trigger>
          <Tabs.Trigger value="models">
            <Icon name="models" />
            {language.t("settings.models.title")}
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="general" class="no-scrollbar">
          <SettingsGeneral />
        </Tabs.Content>
        <Tabs.Content value="shortcuts" class="no-scrollbar">
          <SettingsKeybinds />
        </Tabs.Content>
        <Tabs.Content value="providers" class="no-scrollbar">
          <SettingsProviders />
        </Tabs.Content>
        <Tabs.Content value="models" class="no-scrollbar">
          <SettingsModels />
        </Tabs.Content>
      </Tabs>
      <div class="px-3 py-3 border-t border-border-weak-base bg-surface-raised-stronger-non-alpha text-12-medium text-text-weak text-center sm:text-left">
        {language.t("app.name.desktop")} v{platform.version}
      </div>
    </Dialog>
  )
}
