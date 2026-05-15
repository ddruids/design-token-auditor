import type { FixPlan, FixPreviewData, FixPreviewItem } from "../types/fix";

export async function generateFixPreview(
  plan: FixPlan
): Promise<FixPreviewData> {
  const items: FixPreviewItem[] = [];

  for (const action of plan.actions) {
    const node = await figma.getNodeByIdAsync(action.nodeId);
    const nodeName = node && "name" in node ? node.name : "Unknown";

    let beforeValue: unknown = null;
    let afterValue: unknown = null;
    let afterName = "";

    if (action.type === "bind-variable") {
      afterName = action.variableName;
      if (node && "fills" in node) {
        const fills = (node as GeometryMixin).fills;
        if (Array.isArray(fills)) {
          const match = action.propertyPath.match(/fills\[(\d+)\]/);
          const idx = match ? parseInt(match[1]) : 0;
          const fill = fills[idx];
          if (fill && fill.type === "SOLID") {
            beforeValue = {
              hex: `#${Math.round(fill.color.r * 255).toString(16).padStart(2, "0")}${Math.round(fill.color.g * 255).toString(16).padStart(2, "0")}${Math.round(fill.color.b * 255).toString(16).padStart(2, "0")}`,
              r: fill.color.r,
              g: fill.color.g,
              b: fill.color.b,
              a: fill.opacity ?? 1,
            };
          }
        }
      }
      const variable = await figma.variables.getVariableByIdAsync(
        action.variableId
      );
      if (variable) {
        const collections =
          await figma.variables.getLocalVariableCollectionsAsync();
        const collection = collections.find(
          (c) => c.id === variable.variableCollectionId
        );
        if (collection && collection.modes.length > 0) {
          const modeValue =
            variable.valuesByMode[collection.modes[0].modeId];
          if (modeValue && typeof modeValue === "object" && "r" in modeValue) {
            const c = modeValue as RGBA;
            afterValue = {
              hex: `#${Math.round(c.r * 255).toString(16).padStart(2, "0")}${Math.round(c.g * 255).toString(16).padStart(2, "0")}${Math.round(c.b * 255).toString(16).padStart(2, "0")}`,
              r: c.r,
              g: c.g,
              b: c.b,
              a: c.a,
            };
          }
        }
      }
    } else if (action.type === "apply-style") {
      afterName = action.styleName;
    }

    const isHighRisk = plan.riskWarnings.some(
      (w) => w.nodeId === action.nodeId
    );

    items.push({
      action,
      nodeName,
      beforeValue,
      afterValue: afterValue ?? beforeValue,
      afterName,
      isHighRisk,
      riskReason: isHighRisk
        ? "Component definition change — may affect instances"
        : undefined,
    });
  }

  return {
    items,
    highRiskCount: items.filter((i) => i.isHighRisk).length,
    totalCount: items.length,
  };
}
