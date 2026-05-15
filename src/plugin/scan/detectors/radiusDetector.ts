import type { Issue, ComponentContext } from "../../types/issue";
import { isComponentNode, isComponentSetNode, isInstanceNode } from "../../types/figma";

let counter = 0;
function generateId(): string {
  return `issue-radius-${++counter}-${Date.now()}`;
}

function fingerprint(nodeId: string, prop: string, val: number): string {
  return `${nodeId}:${prop}:${val}`;
}

async function getComponentContext(node: SceneNode): Promise<ComponentContext> {
  if (isComponentNode(node)) {
    return { kind: "main-component", componentId: node.id, componentName: node.name };
  }
  if (isComponentSetNode(node)) {
    return { kind: "component-set", componentSetId: node.id };
  }
  if (isInstanceNode(node)) {
    const main = await node.getMainComponentAsync();
    return { kind: "instance", instanceId: node.id, mainComponentId: main?.id, mainComponentName: main?.name, isOverride: false };
  }
  let parent = node.parent;
  while (parent && "type" in parent) {
    if (parent.type === "INSTANCE") {
      const main = await (parent as InstanceNode).getMainComponentAsync();
      return { kind: "instance", instanceId: parent.id, mainComponentId: main?.id, mainComponentName: main?.name, isOverride: true };
    }
    if (parent.type === "COMPONENT") {
      return { kind: "main-component", componentId: parent.id, componentName: parent.name };
    }
    parent = parent.parent;
  }
  return { kind: "plain-layer" };
}

function severity(ctx: ComponentContext): Issue["severity"] {
  switch (ctx.kind) {
    case "main-component":
    case "component-set":
      return "critical";
    case "instance":
      return ctx.isOverride ? "high" : "medium";
    case "nested-instance":
      return "high";
    case "plain-layer":
      return "medium";
  }
}

function hasCornerRadius(node: SceneNode): node is SceneNode & CornerMixin {
  return "cornerRadius" in node;
}

export async function detectRadiusIssues(node: SceneNode): Promise<Issue[]> {
  if (!hasCornerRadius(node)) return [];

  const issues: Issue[] = [];
  const ctx = await getComponentContext(node);
  const page = figma.currentPage;
  const bound = node.boundVariables;

  const cornerRadius = node.cornerRadius;

  if (cornerRadius !== figma.mixed) {
    if (cornerRadius > 0 && !bound?.cornerRadius) {
      issues.push({
        id: generateId(),
        fingerprint: fingerprint(node.id, "cornerRadius", cornerRadius),
        type: "raw-radius",
        severity: severity(ctx),
        nodeId: node.id,
        nodeName: node.name,
        pageId: page.id,
        pageName: page.name,
        propertyPath: "cornerRadius",
        rawValue: { value: cornerRadius },
        hasBoundVariable: false,
        hasStyleReference: false,
        componentContext: ctx,
        recommendationIds: [],
        status: "open",
        createdAt: Date.now(),
      });
    }
  } else {
    const corners: [string, string][] = [
      ["topLeftRadius", "topLeftRadius"],
      ["topRightRadius", "topRightRadius"],
      ["bottomRightRadius", "bottomRightRadius"],
      ["bottomLeftRadius", "bottomLeftRadius"],
    ];

    const rectNode = node as unknown as RectangleCornerMixin;

    for (const [prop, boundKey] of corners) {
      const val = (rectNode as any)[prop] as number;
      if (val > 0 && !(bound as any)?.[boundKey]) {
        issues.push({
          id: generateId(),
          fingerprint: fingerprint(node.id, prop, val),
          type: "raw-radius",
          severity: severity(ctx),
          nodeId: node.id,
          nodeName: node.name,
          pageId: page.id,
          pageName: page.name,
          propertyPath: prop,
          rawValue: { value: val },
          hasBoundVariable: false,
          hasStyleReference: false,
          componentContext: ctx,
          recommendationIds: [],
          status: "open",
          createdAt: Date.now(),
        });
      }
    }
  }

  return issues;
}
