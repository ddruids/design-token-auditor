import type { UiToPluginMessage } from "./messaging";
import { sendToUI } from "./messaging";
import { storeScanResult } from "./fixes/fixPlanner";
import { storeFixActions } from "./fixes/fixExecutor";
import { loadSettings, saveSettings } from "./storage/clientStorage";
import { addFileIgnoredFingerprint } from "./storage/pluginData";

let scanCancelled = false;
let lastScanIssues: Map<string, string> = new Map();

export function cancelScan(): void {
  scanCancelled = true;
}

export function isScanCancelled(): boolean {
  return scanCancelled;
}

export async function handleMessage(msg: UiToPluginMessage): Promise<void> {
  switch (msg.type) {
    case "START_SCAN": {
      scanCancelled = false;
      const { runScan } = await import("./scan/scanRunner");
      try {
        const result = await runScan(msg.scope, msg.options);
        if (!scanCancelled) {
          storeScanResult(result);
          lastScanIssues = new Map(
            result.issues.map((i) => [i.id, i.fingerprint])
          );
          sendToUI({ type: "SCAN_COMPLETE", result });
        }
      } catch (err) {
        sendToUI({
          type: "SCAN_FAILED",
          error: {
            message: err instanceof Error ? err.message : String(err),
            code: "SCAN_ERROR",
          },
        });
      }
      break;
    }

    case "CANCEL_SCAN": {
      scanCancelled = true;
      break;
    }

    case "LOCATE_NODE": {
      const node = await figma.getNodeByIdAsync(msg.nodeId);
      if (node && "type" in node && node.type !== "DOCUMENT" && node.type !== "PAGE") {
        const sceneNode = node as SceneNode;
        figma.viewport.scrollAndZoomIntoView([sceneNode]);
        figma.currentPage.selection = [sceneNode];
        sendToUI({ type: "NODE_LOCATED", nodeId: msg.nodeId });
      }
      break;
    }

    case "PLAN_FIXES": {
      const { planFixes } = await import("./fixes/fixPlanner");
      const { generateFixPreview } = await import("./fixes/fixPreview");
      const plan = planFixes(msg.issueIds, msg.recommendationMap);
      storeFixActions(plan.actions);
      const preview = await generateFixPreview(plan);
      sendToUI({ type: "FIX_PLAN_READY", preview });
      break;
    }

    case "APPLY_FIXES": {
      const { executeFixes } = await import("./fixes/fixExecutor");
      const result = await executeFixes(msg.fixIds);
      sendToUI({ type: "FIX_COMPLETE", result });
      break;
    }

    case "IGNORE_ISSUES": {
      for (const issueId of msg.issueIds) {
        const fp = lastScanIssues.get(issueId);
        if (fp) {
          addFileIgnoredFingerprint(fp);
        }
      }
      break;
    }

    case "SAVE_SETTINGS": {
      await saveSettings(msg.settings as any);
      break;
    }
  }
}

export async function loadInitialSettings(): Promise<void> {
  const settings = await loadSettings();
  sendToUI({
    type: "SETTINGS_LOADED",
    settings: settings as unknown as Record<string, unknown>,
  });
}
