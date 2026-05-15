import { create } from "zustand";
import { onPluginMessage, sendToPlugin } from "@plugin/messaging";

type SettingsStore = {
  scope: "selection" | "page";
  enabledChecks: string[];
  includeHidden: boolean;
  includeLocked: boolean;
  loaded: boolean;

  setScope: (scope: "selection" | "page") => void;
  toggleCheck: (check: string) => void;
  setIncludeHidden: (value: boolean) => void;
  setIncludeLocked: (value: boolean) => void;
  saveSettings: () => void;
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  scope: "selection",
  enabledChecks: ["color"],
  includeHidden: false,
  includeLocked: false,
  loaded: false,

  setScope: (scope) => {
    set({ scope });
    get().saveSettings();
  },

  toggleCheck: (check) => {
    const current = get().enabledChecks;
    if (current.includes(check)) {
      set({ enabledChecks: current.filter((c) => c !== check) });
    } else {
      set({ enabledChecks: [...current, check] });
    }
    get().saveSettings();
  },

  setIncludeHidden: (value) => {
    set({ includeHidden: value });
    get().saveSettings();
  },

  setIncludeLocked: (value) => {
    set({ includeLocked: value });
    get().saveSettings();
  },

  saveSettings: () => {
    const { scope, enabledChecks, includeHidden, includeLocked } = get();
    sendToPlugin({
      type: "SAVE_SETTINGS",
      settings: {
        defaultScope: scope,
        enabledChecks,
        includeHiddenLayers: includeHidden,
        includeLockedLayers: includeLocked,
      },
    });
  },
}));

onPluginMessage((msg) => {
  if (msg.type === "SETTINGS_LOADED") {
    const s = msg.settings as any;
    useSettingsStore.setState({
      scope: s.defaultScope || "selection",
      enabledChecks: s.enabledChecks || ["color"],
      includeHidden: s.includeHiddenLayers || false,
      includeLocked: s.includeLockedLayers || false,
      loaded: true,
    });
  }
});
