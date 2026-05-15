import type { Issue } from "./issue";
import type { Recommendation } from "./recommendation";

export type CheckCategory =
  | "color"
  | "typography"
  | "spacing"
  | "radius"
  | "effects"
  | "overrides";

export type ScanScope = {
  scopeType: "selection" | "current-page";
  rootNodeIds: string[];
  pageId: string;
  pageName: string;
  startedAt: number;
};

export type ScanOptions = {
  enabledChecks: CheckCategory[];
  includeHidden: boolean;
  includeLocked: boolean;
};

export type SkippedNode = {
  nodeId: string;
  nodeName: string;
  reason: string;
};

export type ComponentUsageSummary = {
  componentId: string;
  componentName: string;
  scannedInstances: number;
  affectedInstances: number;
  affectedOverrides: number;
  affectedDefinitions: number;
};

export type ScanSummary = {
  nodesScanned: number;
  nodesSkipped: number;
  issuesFound: number;
  fixableIssues: number;
  criticalIssues: number;
  durationMs: number;
};

export type ScanResult = {
  scanId: string;
  scope: ScanScope;
  summary: ScanSummary;
  issues: Issue[];
  recommendations: Recommendation[];
  componentUsage: ComponentUsageSummary[];
  skippedNodes: SkippedNode[];
};
