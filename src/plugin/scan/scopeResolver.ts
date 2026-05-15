import type { ScanScope } from "../types/scan";

export function resolveScope(
  scopeType: "selection" | "page"
): ScanScope {
  const page = figma.currentPage;

  if (scopeType === "selection") {
    const selection = page.selection;
    if (selection.length === 0) {
      throw new Error("No layers selected. Select layers and try again.");
    }
    return {
      scopeType: "selection",
      rootNodeIds: selection.map((n) => n.id),
      pageId: page.id,
      pageName: page.name,
      startedAt: Date.now(),
    };
  }

  const children = page.children;
  if (children.length === 0) {
    throw new Error("Current page is empty.");
  }

  return {
    scopeType: "current-page",
    rootNodeIds: children.map((n) => n.id),
    pageId: page.id,
    pageName: page.name,
    startedAt: Date.now(),
  };
}
