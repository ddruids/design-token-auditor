export type UserSettings = {
  defaultScope: "selection" | "page";
  enabledChecks: string[];
  includeHiddenLayers: boolean;
  includeLockedLayers: boolean;
  confidenceThreshold: "high" | "medium" | "low";
};

const DEFAULT_SETTINGS: UserSettings = {
  defaultScope: "selection",
  enabledChecks: ["color"],
  includeHiddenLayers: false,
  includeLockedLayers: false,
  confidenceThreshold: "medium",
};

export async function loadSettings(): Promise<UserSettings> {
  try {
    const stored = await figma.clientStorage.getAsync("settings");
    if (stored) return { ...DEFAULT_SETTINGS, ...stored };
  } catch {}
  return DEFAULT_SETTINGS;
}

export async function saveSettings(
  settings: Partial<UserSettings>
): Promise<void> {
  const current = await loadSettings();
  await figma.clientStorage.setAsync("settings", { ...current, ...settings });
}
