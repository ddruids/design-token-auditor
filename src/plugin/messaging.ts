import type { ScanOptions, ScanScope, ScanResult } from "./types/scan";
import type { FixResult, FixPreviewData } from "./types/fix";

// UI → Plugin messages
export type UiToPluginMessage =
  | { type: "START_SCAN"; scope: "selection" | "page"; options: ScanOptions }
  | { type: "CANCEL_SCAN" }
  | { type: "APPLY_FIXES"; fixIds: string[] }
  | { type: "PLAN_FIXES"; issueIds: string[]; recommendationMap: Record<string, string> }
  | { type: "IGNORE_ISSUES"; issueIds: string[]; scope: "layer" | "value" | "type" }
  | { type: "LOCATE_NODE"; nodeId: string }
  | { type: "SAVE_SETTINGS"; settings: Record<string, unknown> };

// Plugin → UI messages
export type PluginToUiMessage =
  | { type: "PLUGIN_READY" }
  | { type: "SCAN_STARTED"; scope: ScanScope }
  | { type: "SCAN_PROGRESS"; scanned: number; found: number; currentCategory: string }
  | { type: "SCAN_COMPLETE"; result: ScanResult }
  | { type: "SCAN_FAILED"; error: { message: string; code: string } }
  | { type: "FIX_PLAN_READY"; preview: FixPreviewData }
  | { type: "FIX_COMPLETE"; result: FixResult }
  | { type: "NODE_LOCATED"; nodeId: string }
  | { type: "SETTINGS_LOADED"; settings: Record<string, unknown> };

// Plugin-side: send message to UI
export function sendToUI(msg: PluginToUiMessage): void {
  figma.ui.postMessage(msg);
}

// UI-side: send message to plugin
export function sendToPlugin(msg: UiToPluginMessage): void {
  parent.postMessage({ pluginMessage: msg }, "*");
}

// UI-side: listen for plugin messages
export function onPluginMessage(
  handler: (msg: PluginToUiMessage) => void
): () => void {
  const listener = (event: MessageEvent) => {
    if (event.data?.pluginMessage) {
      handler(event.data.pluginMessage as PluginToUiMessage);
    }
  };
  window.addEventListener("message", listener);
  return () => window.removeEventListener("message", listener);
}
