import type { ComponentContext } from "@plugin/types/issue";
import type { ComponentUsageSummary } from "@plugin/types/scan";

const CONTEXT_LABELS: Record<ComponentContext["kind"], string> = {
  "main-component": "Main Component",
  "component-set": "Component Set",
  instance: "Instance",
  "nested-instance": "Nested Instance",
  "plain-layer": "Plain Layer",
};

export default function ComponentUsagePanel({
  context,
  usage,
}: {
  context: ComponentContext;
  usage?: ComponentUsageSummary;
}) {
  const label = CONTEXT_LABELS[context.kind];

  return (
    <div className="bg-gray-50 rounded-lg p-2 space-y-1">
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-purple-400" />
        <span className="text-[11px] font-medium text-gray-700">{label}</span>
      </div>

      {context.kind === "main-component" && (
        <p className="text-[10px] text-gray-500">{context.componentName}</p>
      )}

      {context.kind === "instance" && (
        <>
          {context.mainComponentName && (
            <p className="text-[10px] text-gray-500">
              Source: {context.mainComponentName}
            </p>
          )}
          {context.isOverride && (
            <p className="text-[10px] text-orange-600 font-medium">
              Has local override
            </p>
          )}
        </>
      )}

      {usage && (
        <div className="flex gap-3 text-[10px] text-gray-500 pt-0.5">
          <span>{usage.scannedInstances} instances in scan</span>
          {usage.affectedInstances > 0 && (
            <span className="text-orange-600">
              {usage.affectedInstances} affected
            </span>
          )}
        </div>
      )}

      {(context.kind === "main-component" ||
        context.kind === "component-set") && (
        <p className="text-[10px] text-amber-600">
          Fixing this may affect all instances
        </p>
      )}
    </div>
  );
}
