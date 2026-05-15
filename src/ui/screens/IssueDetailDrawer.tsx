import { useScanStore } from "../store/scanStore";
import SeverityBadge from "../components/SeverityBadge";
import ColorSwatch from "../components/ColorSwatch";
import ConfidenceBadge from "../components/ConfidenceBadge";
import ComponentUsagePanel from "../components/ComponentUsagePanel";
import TokenCandidateCard from "../components/TokenCandidateCard";

export default function IssueDetailDrawer() {
  const selectedIssueId = useScanStore((s) => s.selectedIssueId);
  const selectIssue = useScanStore((s) => s.selectIssue);
  const getIssue = useScanStore((s) => s.getIssue);
  const getRecommendationsForIssue = useScanStore(
    (s) => s.getRecommendationsForIssue
  );
  const locateNode = useScanStore((s) => s.locateNode);
  const ignoreIssues = useScanStore((s) => s.ignoreIssues);
  const scanResult = useScanStore((s) => s.scanResult);

  if (!selectedIssueId) return null;

  const issue = getIssue(selectedIssueId);
  if (!issue) return null;

  const recommendations = getRecommendationsForIssue(selectedIssueId);
  const rawValue = issue.rawValue as { hex?: string } | null;
  const hex = rawValue?.hex ?? "#000000";

  const componentId =
    issue.componentContext.kind === "main-component"
      ? issue.componentContext.componentId
      : issue.componentContext.kind === "instance"
        ? issue.componentContext.mainComponentId
        : undefined;
  const usage = componentId
    ? scanResult?.componentUsage.find((u) => u.componentId === componentId)
    : undefined;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="flex-1 bg-black/20"
        onClick={() => selectIssue(null)}
      />
      <div className="w-[320px] bg-white shadow-xl overflow-y-auto">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[12px] font-semibold text-gray-900 truncate">
              {issue.nodeName}
            </h2>
            <SeverityBadge severity={issue.severity} />
          </div>
          <button
            onClick={() => selectIssue(null)}
            className="text-gray-400 hover:text-gray-600 text-lg leading-none"
          >
            &times;
          </button>
        </div>

        <div className="px-4 py-3 space-y-4">
          <section>
            <h3 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              Raw Value
            </h3>
            <div className="flex items-center gap-2">
              <ColorSwatch hex={hex} size={24} />
              <div>
                <p className="text-[12px] font-mono text-gray-800">{hex}</p>
                <p className="text-[10px] text-gray-400">
                  {issue.propertyPath}
                </p>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              Component Context
            </h3>
            <ComponentUsagePanel context={issue.componentContext} usage={usage} />
          </section>

          {recommendations.length > 0 && (
            <section>
              <h3 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Recommendations ({recommendations.length})
              </h3>
              <div className="space-y-2">
                {recommendations.map((rec) => (
                  <TokenCandidateCard
                    key={rec.id}
                    recommendation={rec}
                    rawHex={hex}
                    onApply={() => {}}
                  />
                ))}
              </div>
            </section>
          )}

          {recommendations.length === 0 && (
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-[11px] text-gray-500">
                No matching token or style found
              </p>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-gray-200 space-y-2">
          <button
            onClick={() => locateNode(issue.nodeId)}
            className="w-full py-1.5 text-[11px] font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
          >
            Locate in Canvas
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => ignoreIssues([issue.id], "layer")}
              className="flex-1 py-1.5 text-[11px] font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Ignore
            </button>
            <button
              onClick={() => ignoreIssues([issue.id], "value")}
              className="flex-1 py-1.5 text-[11px] font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Ignore All Similar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
