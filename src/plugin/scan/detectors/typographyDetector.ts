import type { Issue, ComponentContext } from "../../types/issue";
import { isTextNode, isComponentNode, isComponentSetNode, isInstanceNode } from "../../types/figma";

let counter = 0;
function generateId(): string {
  return `issue-typo-${++counter}-${Date.now()}`;
}

function fingerprint(nodeId: string, prop: string): string {
  return `${nodeId}:typography:${prop}`;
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

export async function detectTypographyIssues(node: SceneNode): Promise<Issue[]> {
  if (!isTextNode(node)) return [];

  const textStyleId = node.textStyleId;
  if (typeof textStyleId === "string" && textStyleId !== "") return [];

  const boundFontSize = node.boundVariables?.fontSize;
  const boundLineHeight = node.boundVariables?.lineHeight;
  const boundLetterSpacing = node.boundVariables?.letterSpacing;

  if (textStyleId === figma.mixed) {
    const ctx = await getComponentContext(node);
    const page = figma.currentPage;
    return [{
      id: generateId(),
      fingerprint: fingerprint(node.id, "mixed"),
      type: "raw-typography",
      severity: severity(ctx),
      nodeId: node.id,
      nodeName: node.name,
      pageId: page.id,
      pageName: page.name,
      propertyPath: "textStyle",
      rawValue: { mixed: true },
      hasBoundVariable: false,
      hasStyleReference: false,
      componentContext: ctx,
      recommendationIds: [],
      status: "open",
      createdAt: Date.now(),
    }];
  }

  const issues: Issue[] = [];
  const ctx = await getComponentContext(node);
  const page = figma.currentPage;

  const fontSize = node.fontSize;
  if (fontSize !== figma.mixed && !boundFontSize) {
    issues.push({
      id: generateId(),
      fingerprint: fingerprint(node.id, `fontSize:${fontSize}`),
      type: "raw-typography",
      severity: severity(ctx),
      nodeId: node.id,
      nodeName: node.name,
      pageId: page.id,
      pageName: page.name,
      propertyPath: "fontSize",
      rawValue: { fontSize, fontFamily: node.fontName !== figma.mixed ? (node.fontName as FontName).family : "mixed", fontWeight: node.fontName !== figma.mixed ? (node.fontName as FontName).style : "mixed" },
      hasBoundVariable: false,
      hasStyleReference: false,
      componentContext: ctx,
      recommendationIds: [],
      status: "open",
      createdAt: Date.now(),
    });
  }

  const lineHeight = node.lineHeight;
  if (lineHeight !== figma.mixed && !boundLineHeight) {
    const lhValue = lineHeight as LineHeight;
    if (lhValue.unit !== "AUTO") {
      issues.push({
        id: generateId(),
        fingerprint: fingerprint(node.id, `lineHeight:${lhValue.value}`),
        type: "raw-typography",
        severity: severity(ctx),
        nodeId: node.id,
        nodeName: node.name,
        pageId: page.id,
        pageName: page.name,
        propertyPath: "lineHeight",
        rawValue: { lineHeight: lhValue.value, unit: lhValue.unit },
        hasBoundVariable: false,
        hasStyleReference: false,
        componentContext: ctx,
        recommendationIds: [],
        status: "open",
        createdAt: Date.now(),
      });
    }
  }

  const letterSpacing = node.letterSpacing;
  if (letterSpacing !== figma.mixed && !boundLetterSpacing) {
    const lsValue = letterSpacing as LetterSpacing;
    if (lsValue.value !== 0) {
      issues.push({
        id: generateId(),
        fingerprint: fingerprint(node.id, `letterSpacing:${lsValue.value}`),
        type: "raw-typography",
        severity: severity(ctx),
        nodeId: node.id,
        nodeName: node.name,
        pageId: page.id,
        pageName: page.name,
        propertyPath: "letterSpacing",
        rawValue: { letterSpacing: lsValue.value, unit: lsValue.unit },
        hasBoundVariable: false,
        hasStyleReference: false,
        componentContext: ctx,
        recommendationIds: [],
        status: "open",
        createdAt: Date.now(),
      });
    }
  }

  return issues;
}
