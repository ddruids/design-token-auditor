import { useScanStore } from "../store/scanStore";
import ColorSwatch from "../components/ColorSwatch";

export default function FixPreview() {
  const fixPreview = useScanStore((s) => s.fixPreview);
  const applyFixes = useScanStore((s) => s.applyFixes);
  const setScreen = useScanStore((s) => s.setScreen);

  if (!fixPreview) return null;

  const handleApply = () => {
    const fixIds = fixPreview.items.map((item) => item.action.id);
    applyFixes(fixIds);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-gray-200">
        <h1 className="text-sm font-semibold text-gray-900">
          Review Fixes ({fixPreview.totalCount})
        </h1>
      </div>

      {fixPreview.highRiskCount > 0 && (
        <div className="mx-4 mt-3 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
          <p className="text-[11px] text-amber-700 font-medium">
            {fixPreview.highRiskCount} high-risk change
            {fixPreview.highRiskCount > 1 ? "s" : ""} — component definitions
            that may affect instances
          </p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1.5">
        {fixPreview.items.map((item) => {
          const beforeHex =
            typeof item.beforeValue === "object" &&
            item.beforeValue &&
            "hex" in item.beforeValue
              ? (item.beforeValue as { hex: string }).hex
              : "#000";
          const afterHex =
            typeof item.afterValue === "object" &&
            item.afterValue &&
            "hex" in item.afterValue
              ? (item.afterValue as { hex: string }).hex
              : "#000";

          return (
            <div
              key={item.action.id}
              className={`flex items-center gap-2 p-2 rounded-lg border ${
                item.isHighRisk
                  ? "border-amber-200 bg-amber-50"
                  : "border-gray-100"
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <ColorSwatch hex={beforeHex} size={14} />
                <span className="text-gray-300">&rarr;</span>
                <ColorSwatch hex={afterHex} size={14} />
                <span className="text-[11px] text-gray-700 truncate">
                  {item.nodeName}
                </span>
              </div>
              <span className="text-[10px] text-gray-400 shrink-0">
                {item.afterName}
              </span>
              {item.isHighRisk && (
                <span className="text-[9px] text-amber-600 font-medium shrink-0">
                  RISK
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-4 py-2.5 border-t border-gray-200 space-y-2">
        <p className="text-[10px] text-gray-400 text-center">
          Use Ctrl+Z / Cmd+Z in Figma to undo changes
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setScreen("results")}
            className="flex-1 py-1.5 text-[11px] font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="flex-1 py-1.5 text-[11px] font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
          >
            Apply {fixPreview.totalCount} Fixes
          </button>
        </div>
      </div>
    </div>
  );
}
