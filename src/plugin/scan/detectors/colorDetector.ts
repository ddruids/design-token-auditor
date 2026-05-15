import type { Issue, ComponentContext } from "../../types/issue";
import type { NormalizedRGBA } from "../../types/figma";
import {
  hasFills,
  hasStrokes,
  isTextNode,
  isComponentNode,
  isComponentSetNode,
  isInstanceNode,
  rgbaToHex,
} from "../../types/figma";

let issueCounter = 0;

function generateId(): string {
  return `issue-color-${++issueCounter}-${Date.now()}`;
}

function fingerprint(nodeId: string, propertyPath: string, hex: string): string {
  return `${nodeId}:${propertyPath}:${hex}`;
}

async function getComponentContext(node: SceneNode): Promise<ComponentContext> {
  if (isComponentNode(node)) {
    return {
      kind: "main-component",
      componentId: node.id,
      componentName: node.name,
    };
  }
  if (isComponentSetNode(node)) {
    return {
      kind: "component-set",
      componentSetId: node.id,
    };
  }
  if (isInstanceNode(node)) {
    const main = await node.getMainComponentAsync();
    return {
      kind: "instance",
      instanceId: node.id,
      mainComponentId: main?.id,
      mainComponentName: main?.name,
      isOverride: false,
    };
  }

  let parent = node.parent;
  while (parent && "type" in parent) {
    if (parent.type === "INSTANCE") {
      const main = await (parent as InstanceNode).getMainComponentAsync();
      return {
        kind: "instance",
        instanceId: parent.id,
        mainComponentId: main?.id,
        mainComponentName: main?.name,
        isOverride: true,
      };
    }
    if (parent.type === "COMPONENT") {
      return {
        kind: "main-component",
        componentId: parent.id,
        componentName: parent.name,
      };
    }
    parent = parent.parent;
  }

  return { kind: "plain-layer" };
}

function determineSeverity(context: ComponentContext): Issue["severity"] {
  switch (context.kind) {
    case "main-component":
    case "component-set":
      return "critical";
    case "instance":
      return context.isOverride ? "high" : "medium";
    case "nested-instance":
      return "high";
    case "plain-layer":
      return "medium";
  }
}

function isSolidPaint(paint: Paint): paint is SolidPaint {
  return paint.type === "SOLID" && paint.visible !== false;
}

async function checkFills(node: SceneNode): Promise<Issue[]> {
  if (!hasFills(node)) return [];
  const fills = node.fills;
  if (fills === figma.mixed || !Array.isArray(fills)) return [];

  const issues: Issue[] = [];
  const page = figma.currentPage;
  const context = await getComponentContext(node);

  for (let i = 0; i < fills.length; i++) {
    const fill = fills[i];
    if (!isSolidPaint(fill)) continue;

    const boundVars = node.boundVariables?.fills;
    const hasBound = boundVars ? !!boundVars[i] : false;

    const fillStyleId =
      "fillStyleId" in node ? (node as GeometryMixin & SceneNode).fillStyleId : "";
    const hasStyle = typeof fillStyleId === "string" && fillStyleId !== "";

    if (hasBound || hasStyle) continue;

    const rgba: NormalizedRGBA = {
      r: fill.color.r,
      g: fill.color.g,
      b: fill.color.b,
      a: fill.opacity ?? 1,
    };
    const hex = rgbaToHex(rgba);

    issues.push({
      id: generateId(),
      fingerprint: fingerprint(node.id, `fills[${i}]`, hex),
      type: "raw-color",
      severity: determineSeverity(context),
      nodeId: node.id,
      nodeName: node.name,
      pageId: page.id,
      pageName: page.name,
      propertyPath: `fills[${i}]`,
      rawValue: { hex, ...rgba },
      hasBoundVariable: false,
      hasStyleReference: false,
      componentContext: context,
      recommendationIds: [],
      status: "open",
      createdAt: Date.now(),
    });
  }

  return issues;
}

async function checkStrokes(node: SceneNode): Promise<Issue[]> {
  if (!hasStrokes(node)) return [];
  const strokes = node.strokes;
  if (!Array.isArray(strokes)) return [];

  const issues: Issue[] = [];
  const page = figma.currentPage;
  const context = await getComponentContext(node);

  for (let i = 0; i < strokes.length; i++) {
    const stroke = strokes[i];
    if (!isSolidPaint(stroke)) continue;

    const boundVars = node.boundVariables?.strokes;
    const hasBound = boundVars ? !!boundVars[i] : false;

    const strokeStyleId =
      "strokeStyleId" in node
        ? (node as GeometryMixin & SceneNode).strokeStyleId
        : "";
    const hasStyle = typeof strokeStyleId === "string" && strokeStyleId !== "";

    if (hasBound || hasStyle) continue;

    const rgba: NormalizedRGBA = {
      r: stroke.color.r,
      g: stroke.color.g,
      b: stroke.color.b,
      a: stroke.opacity ?? 1,
    };
    const hex = rgbaToHex(rgba);

    issues.push({
      id: generateId(),
      fingerprint: fingerprint(node.id, `strokes[${i}]`, hex),
      type: "raw-color",
      severity: determineSeverity(context),
      nodeId: node.id,
      nodeName: node.name,
      pageId: page.id,
      pageName: page.name,
      propertyPath: `strokes[${i}]`,
      rawValue: { hex, ...rgba },
      hasBoundVariable: false,
      hasStyleReference: false,
      componentContext: context,
      recommendationIds: [],
      status: "open",
      createdAt: Date.now(),
    });
  }

  return issues;
}

async function checkTextFills(node: SceneNode): Promise<Issue[]> {
  if (!isTextNode(node)) return [];

  const fills = node.fills;
  if (fills === figma.mixed || !Array.isArray(fills)) return [];

  const issues: Issue[] = [];
  const page = figma.currentPage;
  const context = await getComponentContext(node);

  for (let i = 0; i < fills.length; i++) {
    const fill = fills[i];
    if (!isSolidPaint(fill)) continue;

    const boundVars = node.boundVariables?.fills;
    const hasBound = boundVars ? !!boundVars[i] : false;

    const hasStyle =
      typeof node.textStyleId === "string" && node.textStyleId !== "";

    if (hasBound || hasStyle) continue;

    const rgba: NormalizedRGBA = {
      r: fill.color.r,
      g: fill.color.g,
      b: fill.color.b,
      a: fill.opacity ?? 1,
    };
    const hex = rgbaToHex(rgba);

    issues.push({
      id: generateId(),
      fingerprint: fingerprint(node.id, `textFills[${i}]`, hex),
      type: "raw-color",
      severity: determineSeverity(context),
      nodeId: node.id,
      nodeName: node.name,
      pageId: page.id,
      pageName: page.name,
      propertyPath: `textFills[${i}]`,
      rawValue: { hex, ...rgba },
      hasBoundVariable: false,
      hasStyleReference: false,
      componentContext: context,
      recommendationIds: [],
      status: "open",
      createdAt: Date.now(),
    });
  }

  return issues;
}

export async function detectColorIssues(node: SceneNode): Promise<Issue[]> {
  const [fills, strokes, textFills] = await Promise.all([
    checkFills(node),
    checkStrokes(node),
    checkTextFills(node),
  ]);
  return [...fills, ...strokes, ...textFills];
}
