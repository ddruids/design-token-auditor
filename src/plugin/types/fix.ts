export type FixAction =
  | {
      type: "bind-variable";
      id: string;
      nodeId: string;
      propertyPath: string;
      variableId: string;
      variableName: string;
    }
  | {
      type: "apply-style";
      id: string;
      nodeId: string;
      styleId: string;
      styleName: string;
      styleType: "paint" | "text" | "effect";
    }
  | {
      type: "replace-value";
      id: string;
      nodeId: string;
      propertyPath: string;
      value: unknown;
    };

export type RiskLevel = "high" | "medium" | "low";

export type FixPlan = {
  actions: FixAction[];
  riskWarnings: { message: string; level: RiskLevel; nodeId: string }[];
  affectedNodeCount: number;
  affectedInstanceCount: number;
};

export type FixPreviewItem = {
  action: FixAction;
  nodeName: string;
  beforeValue: unknown;
  afterValue: unknown;
  afterName: string;
  isHighRisk: boolean;
  riskReason?: string;
};

export type FixPreviewData = {
  items: FixPreviewItem[];
  highRiskCount: number;
  totalCount: number;
};

export type FixFailure = {
  fixId: string;
  nodeId: string;
  reason: string;
};

export type FixResult = {
  applied: number;
  failed: number;
  skipped: number;
  failures: FixFailure[];
};
