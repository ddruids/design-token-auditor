import type { ScanOptions, SkippedNode } from "../types/scan";
import { hasChildren } from "../types/figma";

export type TraversalResult = {
  node: SceneNode;
};

export type TraversalState = {
  scanned: number;
  skipped: SkippedNode[];
};

const BATCH_SIZE = 200;

export async function* traverseNodes(
  rootIds: string[],
  options: ScanOptions,
  cancelled: { value: boolean }
): AsyncGenerator<TraversalResult, TraversalState> {
  const state: TraversalState = { scanned: 0, skipped: [] };
  const stack: SceneNode[] = [];

  for (const id of rootIds) {
    const node = await figma.getNodeByIdAsync(id);
    if (node && "type" in node && node.type !== "DOCUMENT" && node.type !== "PAGE") {
      stack.push(node as SceneNode);
    }
  }

  while (stack.length > 0) {
    if (cancelled.value) return state;

    const node = stack.pop()!;

    if (!options.includeHidden && "visible" in node && !node.visible) {
      state.skipped.push({
        nodeId: node.id,
        nodeName: node.name,
        reason: "Hidden layer",
      });
      continue;
    }

    if (!options.includeLocked && "locked" in node && node.locked) {
      state.skipped.push({
        nodeId: node.id,
        nodeName: node.name,
        reason: "Locked layer",
      });
      continue;
    }

    yield { node };
    state.scanned++;

    if (state.scanned % BATCH_SIZE === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }

    if (hasChildren(node)) {
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push(node.children[i]);
      }
    }
  }

  return state;
}
