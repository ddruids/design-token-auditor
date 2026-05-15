export type IssueType =
  | "raw-color"
  | "raw-typography"
  | "raw-spacing"
  | "raw-radius"
  | "raw-effect"
  | "raw-component-override";

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type IssueStatus =
  | "open"
  | "fixed"
  | "ignored"
  | "skipped"
  | "no-recommendation";

export type ComponentContext =
  | {
      kind: "main-component";
      componentId: string;
      componentName: string;
    }
  | {
      kind: "component-set";
      componentSetId: string;
      variantName?: string;
    }
  | {
      kind: "instance";
      instanceId: string;
      mainComponentId?: string;
      mainComponentName?: string;
      isOverride: boolean;
    }
  | {
      kind: "nested-instance";
      instanceChain: string[];
      mainComponentId?: string;
    }
  | {
      kind: "plain-layer";
    };

export type Issue = {
  id: string;
  fingerprint: string;
  type: IssueType;
  severity: Severity;
  nodeId: string;
  nodeName: string;
  pageId: string;
  pageName: string;
  propertyPath: string;
  rawValue: unknown;
  hasBoundVariable: boolean;
  hasStyleReference: boolean;
  componentContext: ComponentContext;
  recommendationIds: string[];
  status: IssueStatus;
  createdAt: number;
};
