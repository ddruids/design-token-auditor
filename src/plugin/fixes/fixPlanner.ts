import type { FixAction, FixPlan } from "../types/fix";
import type { Recommendation } from "../types/recommendation";
import type { Issue } from "../types/issue";

let fixCounter = 0;

function getScanResult(): { issues: Issue[]; recommendations: Recommendation[] } | null {
  return (globalThis as any).__lastScanResult ?? null;
}

export function planFixes(
  issueIds: string[],
  recommendationMap: Record<string, string>
): FixPlan {
  const scanResult = getScanResult();
  if (!scanResult) {
    return { actions: [], riskWarnings: [], affectedNodeCount: 0, affectedInstanceCount: 0 };
  }

  const actions: FixAction[] = [];
  const riskWarnings: FixPlan["riskWarnings"] = [];
  const affectedNodes = new Set<string>();

  for (const issueId of issueIds) {
    const issue = scanResult.issues.find((i) => i.id === issueId);
    if (!issue) continue;

    const recId = recommendationMap[issueId];
    if (!recId) continue;

    const rec = scanResult.recommendations.find((r) => r.id === recId);
    if (!rec) continue;

    affectedNodes.add(issue.nodeId);

    var styleType: "paint" | "text" | "effect" = "paint";
    if (issue.type === "raw-typography") styleType = "text";
    else if (issue.type === "raw-effect") styleType = "effect";

    const action: FixAction =
      rec.candidateSource === "variable"
        ? {
            type: "bind-variable",
            id: `fix-${++fixCounter}`,
            nodeId: issue.nodeId,
            propertyPath: issue.propertyPath,
            variableId: rec.candidateTokenId,
            variableName: rec.candidateName,
          }
        : {
            type: "apply-style",
            id: `fix-${++fixCounter}`,
            nodeId: issue.nodeId,
            styleId: rec.candidateTokenId,
            styleName: rec.candidateName,
            styleType: styleType,
          };

    actions.push(action);

    if (
      issue.componentContext.kind === "main-component" ||
      issue.componentContext.kind === "component-set"
    ) {
      riskWarnings.push({
        message: `Fixing "${issue.nodeName}" may affect all instances of this component`,
        level: "high",
        nodeId: issue.nodeId,
      });
    }
  }

  return {
    actions,
    riskWarnings,
    affectedNodeCount: affectedNodes.size,
    affectedInstanceCount: 0,
  };
}

export function storeScanResult(result: { issues: Issue[]; recommendations: Recommendation[] }): void {
  (globalThis as any).__lastScanResult = result;
}
