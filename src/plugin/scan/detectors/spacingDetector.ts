import type { Issue, ComponentContext } from "../../types/issue";
import { isComponentNode, isComponentSetNode, isInstanceNode } from "../../types/figma";

let counter = 0;
function generateId(): string {
  return `issue-spacing-${++counter}-${Date.now()}`;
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

function hasAutoLayout(node: SceneNode): node is FrameNode | ComponentNode | ComponentSetNode | InstanceNode {
  return "layoutMode" in node && (node as any).layoutMode !== "NONE";
}

function createIssue(
  node: SceneNode,
  ctx: ComponentContext,
  propertyPath: string,
  value: number
): Issue {
  const page = figma.currentPage;
  return {
    id: generateId(),
    fingerprint: fingerprint(node.id, propertyPath, value),
    type: "raw-spacing",
    severity: severity(ctx),
    nodeId: node.id,
    nodeName: node.name,
    pageId: page.id,
    pageName: page.name,
    propertyPath,
    rawValue: { value },
    hasBoundVariable: false,
    hasStyleReference: false,
    componentContext: ctx,
    recommendationIds: [],
    status: "open",
    createdAt: Date.now(),
  };
}

export async function detectSpacingIssues(node: SceneNode): Promise<Issue[]> {
  if (!hasAutoLayout(node)) return [];

  const issues: Issue[] = [];
  const ctx = await getComponentContext(node);
  const bound = node.boundVariables;

  const alNode = node as FrameNode;

  if (alNode.itemSpacing > 0 && !bound?.itemSpacing) {
    issues.push(createIssue(node, ctx, "itemSpacing", alNode.itemSpacing));
  }

  if (alNode.paddingTop > 0 && !bound?.paddingTop) {
    issues.push(createIssue(node, ctx, "paddingTop", alNode.paddingTop));
  }
  if (alNode.paddingRight > 0 && !bound?.paddingRight) {
    issues.push(createIssue(node, ctx, "paddingRight", alNode.paddingRight));
  }
  if (alNode.paddingBottom > 0 && !bound?.paddingBottom) {
    issues.push(createIssue(node, ctx, "paddingBottom", alNode.paddingBottom));
  }
  if (alNode.paddingLeft > 0 && !bound?.paddingLeft) {
    issues.push(createIssue(node, ctx, "paddingLeft", alNode.paddingLeft));
  }

  return issues;
}
