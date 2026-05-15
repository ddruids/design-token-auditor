import type { Issue, ComponentContext } from "../../types/issue";
import { isComponentNode, isComponentSetNode, isInstanceNode } from "../../types/figma";

let counter = 0;
function generateId(): string {
  return `issue-effect-${++counter}-${Date.now()}`;
}

function fingerprint(nodeId: string, index: number, type: string): string {
  return `${nodeId}:effects[${index}]:${type}`;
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

function hasEffects(node: SceneNode): node is SceneNode & BlendMixin {
  return "effects" in node;
}

export async function detectEffectIssues(node: SceneNode): Promise<Issue[]> {
  if (!hasEffects(node)) return [];

  const effects = node.effects;
  if (!Array.isArray(effects) || effects.length === 0) return [];

  const effectStyleId = "effectStyleId" in node ? (node as any).effectStyleId : "";
  if (typeof effectStyleId === "string" && effectStyleId !== "") return [];

  const issues: Issue[] = [];
  const ctx = await getComponentContext(node);
  const page = figma.currentPage;

  for (let i = 0; i < effects.length; i++) {
    const effect = effects[i];
    if (!effect.visible) continue;

    const effectData: Record<string, unknown> = { type: effect.type };

    if (effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW") {
      const shadow = effect as DropShadowEffect | InnerShadowEffect;
      effectData.color = shadow.color;
      effectData.offset = shadow.offset;
      effectData.radius = shadow.radius;
      effectData.spread = shadow.spread;
    } else if (effect.type === "LAYER_BLUR" || effect.type === "BACKGROUND_BLUR") {
      effectData.radius = (effect as BlurEffect).radius;
    }

    issues.push({
      id: generateId(),
      fingerprint: fingerprint(node.id, i, effect.type),
      type: "raw-effect",
      severity: severity(ctx),
      nodeId: node.id,
      nodeName: node.name,
      pageId: page.id,
      pageName: page.name,
      propertyPath: `effects[${i}]`,
      rawValue: effectData,
      hasBoundVariable: false,
      hasStyleReference: false,
      componentContext: ctx,
      recommendationIds: [],
      status: "open",
      createdAt: Date.now(),
    });
  }

  return issues;
}
