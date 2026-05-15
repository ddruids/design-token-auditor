import { handleMessage, loadInitialSettings } from "./controller";

figma.showUI(__html__, { width: 400, height: 600, themeColors: true });

figma.ui.onmessage = (msg) => {
  handleMessage(msg).catch((err) => {
    figma.ui.postMessage({
      type: "SCAN_FAILED",
      error: { message: String(err), code: "UNKNOWN" },
    });
  });
};

loadInitialSettings().catch(() => {});
