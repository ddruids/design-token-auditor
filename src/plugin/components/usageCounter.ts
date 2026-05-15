import type { ComponentUsageSummary } from "../types/scan";
import type { Issue } from "../types/issue";

export async function countComponentUsage(
  nodes: SceneNode[],
  issues: Issue[]
): Promise<ComponentUsageSummary[]> {
  const componentMap = new Map<
    string,
    {
      name: string;
      instances: Set<string>;
      affectedInstances: Set<string>;
      affectedOverrides: number;
      affectedDefinitions: number;
    }
  >();

  for (const node of nodes) {
    if (node.type === "INSTANCE") {
      const inst = node as InstanceNode;
      const main = await inst.getMainComponentAsync();
      const mainId = main?.id;
      if (!mainId) continue;

      if (!componentMap.has(mainId)) {
        componentMap.set(mainId, {
          name: main?.name || "Unknown",
          instances: new Set(),
          affectedInstances: new Set(),
          affectedOverrides: 0,
          affectedDefinitions: 0,
        });
      }
      componentMap.get(mainId)!.instances.add(inst.id);
    }
  }

  for (const issue of issues) {
    const ctx = issue.componentContext;

    if (ctx.kind === "main-component") {
      const entry = componentMap.get(ctx.componentId);
      if (entry) {
        entry.affectedDefinitions++;
      } else {
        componentMap.set(ctx.componentId, {
          name: ctx.componentName,
          instances: new Set(),
          affectedInstances: new Set(),
          affectedOverrides: 0,
          affectedDefinitions: 1,
        });
      }
    }

    if (ctx.kind === "instance") {
      const mainId = ctx.mainComponentId;
      if (mainId) {
        const entry = componentMap.get(mainId);
        if (entry) {
          entry.affectedInstances.add(ctx.instanceId);
          if (ctx.isOverride) entry.affectedOverrides++;
        }
      }
    }
  }

  const results: ComponentUsageSummary[] = [];

  for (const [componentId, data] of componentMap) {
    if (data.affectedDefinitions > 0 || data.affectedInstances.size > 0) {
      results.push({
        componentId,
        componentName: data.name,
        scannedInstances: data.instances.size,
        affectedInstances: data.affectedInstances.size,
        affectedOverrides: data.affectedOverrides,
        affectedDefinitions: data.affectedDefinitions,
      });
    }
  }

  results.sort((a, b) => {
    if (a.affectedDefinitions !== b.affectedDefinitions)
      return b.affectedDefinitions - a.affectedDefinitions;
    return b.affectedInstances - a.affectedInstances;
  });

  return results;
}
