import { create } from "zustand";
import type { ScanResult, ScanScope } from "@plugin/types/scan";
import type { Issue } from "@plugin/types/issue";
import type { Recommendation } from "@plugin/types/recommendation";
import type { FixPreviewData, FixResult } from "@plugin/types/fix";
import { sendToPlugin, onPluginMessage } from "@plugin/messaging";

export type Screen =
  | "setup"
  | "progress"
  | "results"
  | "fixPreview"
  | "report";

export type GroupBy = "severity" | "type" | "component";

type ScanStore = {
  screen: Screen;
  scanResult: ScanResult | null;
  scanProgress: { scanned: number; found: number; currentCategory: string };
  isScanning: boolean;
  error: string | null;

  selectedIssueId: string | null;
  selectedIssueIds: Set<string>;
  groupBy: GroupBy;
  filterSeverity: string | null;
  filterType: string | null;
  searchQuery: string;

  fixPreview: FixPreviewData | null;
  fixResult: FixResult | null;

  setScreen: (screen: Screen) => void;
  startScan: (scope: "selection" | "page", options: { enabledChecks: string[]; includeHidden: boolean; includeLocked: boolean }) => void;
  cancelScan: () => void;
  selectIssue: (id: string | null) => void;
  toggleIssueSelection: (id: string) => void;
  selectAllVisible: (ids: string[]) => void;
  clearSelection: () => void;
  setGroupBy: (groupBy: GroupBy) => void;
  setFilterSeverity: (severity: string | null) => void;
  setFilterType: (type: string | null) => void;
  setSearchQuery: (query: string) => void;
  planFixes: () => void;
  applyFixes: (fixIds: string[]) => void;
  locateNode: (nodeId: string) => void;
  ignoreIssues: (issueIds: string[], scope: "layer" | "value" | "type") => void;
  resetToSetup: () => void;

  getIssue: (id: string) => Issue | undefined;
  getRecommendationsForIssue: (issueId: string) => Recommendation[];
  getFilteredIssues: () => Issue[];
};

export const useScanStore = create<ScanStore>((set, get) => ({
  screen: "setup",
  scanResult: null,
  scanProgress: { scanned: 0, found: 0, currentCategory: "" },
  isScanning: false,
  error: null,

  selectedIssueId: null,
  selectedIssueIds: new Set(),
  groupBy: "severity",
  filterSeverity: null,
  filterType: null,
  searchQuery: "",

  fixPreview: null,
  fixResult: null,

  setScreen: (screen) => set({ screen }),

  startScan: (scope, options) => {
    set({
      screen: "progress",
      isScanning: true,
      error: null,
      scanResult: null,
      scanProgress: { scanned: 0, found: 0, currentCategory: "" },
      selectedIssueId: null,
      selectedIssueIds: new Set(),
    });
    sendToPlugin({
      type: "START_SCAN",
      scope,
      options: {
        enabledChecks: options.enabledChecks as any,
        includeHidden: options.includeHidden,
        includeLocked: options.includeLocked,
      },
    });
  },

  cancelScan: () => {
    sendToPlugin({ type: "CANCEL_SCAN" });
    set({ screen: "setup", isScanning: false });
  },

  selectIssue: (id) => set({ selectedIssueId: id }),

  toggleIssueSelection: (id) => {
    const current = new Set(get().selectedIssueIds);
    if (current.has(id)) current.delete(id);
    else current.add(id);
    set({ selectedIssueIds: current });
  },

  selectAllVisible: (ids) => set({ selectedIssueIds: new Set(ids) }),

  clearSelection: () => set({ selectedIssueIds: new Set() }),

  setGroupBy: (groupBy) => set({ groupBy }),
  setFilterSeverity: (severity) => set({ filterSeverity: severity }),
  setFilterType: (type) => set({ filterType: type }),
  setSearchQuery: (query) => set({ searchQuery: query }),

  planFixes: () => {
    const { selectedIssueIds, scanResult } = get();
    if (!scanResult || selectedIssueIds.size === 0) return;

    const recommendationMap: Record<string, string> = {};
    for (const issueId of selectedIssueIds) {
      const issue = scanResult.issues.find((i) => i.id === issueId);
      if (issue && issue.recommendationIds.length > 0) {
        const topRec = scanResult.recommendations.find(
          (r) => r.id === issue.recommendationIds[0]
        );
        if (topRec) {
          recommendationMap[issueId] = topRec.id;
        }
      }
    }

    sendToPlugin({
      type: "PLAN_FIXES",
      issueIds: [...selectedIssueIds],
      recommendationMap,
    });
  },

  applyFixes: (fixIds) => {
    sendToPlugin({ type: "APPLY_FIXES", fixIds });
  },

  locateNode: (nodeId) => {
    sendToPlugin({ type: "LOCATE_NODE", nodeId });
  },

  ignoreIssues: (issueIds, scope) => {
    sendToPlugin({ type: "IGNORE_ISSUES", issueIds, scope });
    const result = get().scanResult;
    if (result) {
      const updated = {
        ...result,
        issues: result.issues.map((i) =>
          issueIds.includes(i.id) ? { ...i, status: "ignored" as const } : i
        ),
      };
      set({ scanResult: updated, selectedIssueId: null });
    }
  },

  resetToSetup: () =>
    set({
      screen: "setup",
      scanResult: null,
      error: null,
      selectedIssueId: null,
      selectedIssueIds: new Set(),
      fixPreview: null,
      fixResult: null,
    }),

  getIssue: (id) => get().scanResult?.issues.find((i) => i.id === id),

  getRecommendationsForIssue: (issueId) => {
    const result = get().scanResult;
    if (!result) return [];
    const issue = result.issues.find((i) => i.id === issueId);
    if (!issue) return [];
    return result.recommendations.filter((r) =>
      issue.recommendationIds.includes(r.id)
    );
  },

  getFilteredIssues: () => {
    const { scanResult, filterSeverity, filterType, searchQuery } = get();
    if (!scanResult) return [];

    let issues = scanResult.issues.filter((i) => i.status === "open");

    if (filterSeverity) {
      issues = issues.filter((i) => i.severity === filterSeverity);
    }
    if (filterType) {
      issues = issues.filter((i) => i.type === filterType);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      issues = issues.filter((i) => i.nodeName.toLowerCase().includes(q));
    }

    return issues;
  },
}));

onPluginMessage((msg) => {
  const { setState } = useScanStore;

  switch (msg.type) {
    case "SCAN_PROGRESS":
      setState({
        scanProgress: {
          scanned: msg.scanned,
          found: msg.found,
          currentCategory: msg.currentCategory,
        },
      });
      break;

    case "SCAN_COMPLETE":
      setState({
        scanResult: msg.result,
        isScanning: false,
        screen: "results",
      });
      break;

    case "SCAN_FAILED":
      setState({
        error: msg.error.message,
        isScanning: false,
        screen: "setup",
      });
      break;

    case "FIX_PLAN_READY":
      setState({
        fixPreview: msg.preview,
        screen: "fixPreview",
      });
      break;

    case "FIX_COMPLETE":
      setState({
        fixResult: msg.result,
        screen: "report",
      });
      break;
  }
});
