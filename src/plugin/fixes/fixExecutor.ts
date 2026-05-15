import type { FixResult, FixFailure } from "../types/fix";
import type { FixAction } from "../types/fix";

function getStoredActions(): FixAction[] {
  return (globalThis as any).__lastFixActions || [];
}

export function storeFixActions(actions: FixAction[]): void {
  (globalThis as any).__lastFixActions = actions;
}

export async function executeFixes(fixIds: string[]): Promise<FixResult> {
  const allActions = getStoredActions();
  const actions = allActions.filter((a) => fixIds.includes(a.id));

  let applied = 0;
  let failed = 0;
  let skipped = 0;
  const failures: FixFailure[] = [];

  for (const action of actions) {
    try {
      const node = await figma.getNodeByIdAsync(action.nodeId);
      if (!node || !("type" in node)) {
        skipped++;
        continue;
      }

      const sceneNode = node as SceneNode;

      if (action.type === "bind-variable") {
        const variable = await figma.variables.getVariableByIdAsync(
          action.variableId
        );
        if (!variable) {
          failures.push({
            fixId: action.id,
            nodeId: action.nodeId,
            reason: "Variable " + action.variableName + " not found",
          });
          failed++;
          continue;
        }

        const numberProps = [
          "itemSpacing", "counterAxisSpacing",
          "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
          "topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius",
          "cornerRadius"
        ];

        if (numberProps.indexOf(action.propertyPath) !== -1) {
          if (action.propertyPath in sceneNode) {
            sceneNode.setBoundVariable(action.propertyPath as VariableBindableNodeField, variable);
            applied++;
          } else {
            failures.push({
              fixId: action.id,
              nodeId: action.nodeId,
              reason: "Property " + action.propertyPath + " not available on this node",
            });
            failed++;
          }
          continue;
        }

        const match = action.propertyPath.match(
          /^(fills|strokes|textFills)\[(\d+)\]$/
        );
        if (!match) {
          failures.push({
            fixId: action.id,
            nodeId: action.nodeId,
            reason: "Unsupported property path: " + action.propertyPath,
          });
          failed++;
          continue;
        }

        const propType = match[1];
        const index = parseInt(match[2]);

        if (propType === "fills" || propType === "textFills") {
          if ("fills" in sceneNode) {
            const fills = (sceneNode as GeometryMixin).fills;
            if (Array.isArray(fills) && fills[index]) {
              const newFills = fills.map((f: Paint) => JSON.parse(JSON.stringify(f)));
              const paint = newFills[index] as SolidPaint;
              const boundPaint = figma.variables.setBoundVariableForPaint(
                paint,
                "color",
                variable
              );
              newFills[index] = boundPaint;
              (sceneNode as GeometryMixin).fills = newFills;
              applied++;
            } else {
              failures.push({ fixId: action.id, nodeId: action.nodeId, reason: "Fill at index " + index + " not found" });
              failed++;
            }
          } else {
            failures.push({ fixId: action.id, nodeId: action.nodeId, reason: "Node has no fills" });
            failed++;
          }
        } else if (propType === "strokes") {
          if ("strokes" in sceneNode) {
            const strokes = (sceneNode as MinimalStrokesMixin).strokes;
            if (Array.isArray(strokes) && strokes[index]) {
              const newStrokes = strokes.map((s: Paint) => JSON.parse(JSON.stringify(s)));
              const paint = newStrokes[index] as SolidPaint;
              const boundPaint = figma.variables.setBoundVariableForPaint(
                paint,
                "color",
                variable
              );
              newStrokes[index] = boundPaint;
              (sceneNode as MinimalStrokesMixin).strokes = newStrokes;
              applied++;
            } else {
              failures.push({ fixId: action.id, nodeId: action.nodeId, reason: "Stroke at index " + index + " not found" });
              failed++;
            }
          } else {
            failures.push({ fixId: action.id, nodeId: action.nodeId, reason: "Node has no strokes" });
            failed++;
          }
        }
      } else if (action.type === "apply-style") {
        if (action.styleType === "paint" && "fillStyleId" in sceneNode) {
          await (sceneNode as GeometryMixin & SceneNode).setFillStyleIdAsync(action.styleId);
          applied++;
        } else if (action.styleType === "text" && "textStyleId" in sceneNode) {
          await (sceneNode as TextNode).setTextStyleIdAsync(action.styleId);
          applied++;
        } else if (action.styleType === "effect" && "effectStyleId" in sceneNode) {
          await (sceneNode as SceneNode & BlendMixin).setEffectStyleIdAsync(action.styleId);
          applied++;
        } else {
          failures.push({
            fixId: action.id,
            nodeId: action.nodeId,
            reason: "Cannot apply style to this node type",
          });
          failed++;
        }
      }
    } catch (err) {
      failures.push({
        fixId: action.id,
        nodeId: action.nodeId,
        reason: err instanceof Error ? err.message : String(err),
      });
      failed++;
    }
  }

  return { applied, failed, skipped, failures };
}
