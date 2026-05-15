import { useScanStore } from "../store/scanStore";
import type { GroupBy } from "../store/scanStore";
import IssueList from "../components/IssueList";

const GROUP_TABS: { id: GroupBy; label: string }[] = [
  { id: "severity", label: "By Severity" },
  { id: "type", label: "By Type" },
  { id: "component", label: "By Component" },
];

function MetricCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="bg-gray-50 rounded-lg p-2 text-center">
      <div className={`text-lg font-bold ${color}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  );
}

export default function ResultsDashboard() {
  const scanResult = useScanStore((s) => s.scanResult);
  const groupBy = useScanStore((s) => s.groupBy);
  const setGroupBy = useScanStore((s) => s.setGroupBy);
  const searchQuery = useScanStore((s) => s.searchQuery);
  const setSearchQuery = useScanStore((s) => s.setSearchQuery);
  const filterSeverity = useScanStore((s) => s.filterSeverity);
  const setFilterSeverity = useScanStore((s) => s.setFilterSeverity);
  const selectedIssueIds = useScanStore((s) => s.selectedIssueIds);
  const selectAllVisible = useScanStore((s) => s.selectAllVisible);
  const clearSelection = useScanStore((s) => s.clearSelection);
  const planFixes = useScanStore((s) => s.planFixes);
  const resetToSetup = useScanStore((s) => s.resetToSetup);
  const getFilteredIssues = useScanStore((s) => s.getFilteredIssues);

  if (!scanResult) return null;

  const filteredIssues = getFilteredIssues();
  const { summary } = scanResult;
  const noRecommendation = scanResult.issues.filter(
    (i) => i.recommendationIds.length === 0
  ).length;

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-semibold text-gray-900">
            Scan Results
          </h1>
          <span className="text-[10px] text-gray-400">
            {summary.nodesScanned} nodes in {(summary.durationMs / 1000).toFixed(1)}s
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 mt-2">
          <MetricCard
            label="Total"
            value={summary.issuesFound}
            color="text-gray-900"
          />
          <MetricCard
            label="Critical"
            value={summary.criticalIssues}
            color="text-red-600"
          />
          <MetricCard
            label="Fixable"
            value={summary.fixableIssues}
            color="text-green-600"
          />
          <MetricCard
            label="No Fix"
            value={noRecommendation}
            color="text-gray-400"
          />
        </div>
      </div>

      <div className="px-4 py-2 border-b border-gray-100 space-y-2">
        <div className="flex gap-1">
          {GROUP_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setGroupBy(tab.id)}
              className={`px-2 py-1 text-[10px] font-medium rounded transition-colors ${
                groupBy === tab.id
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search layers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 text-[11px] px-2 py-1 border border-gray-200 rounded focus:outline-none focus:border-blue-400"
          />
          <select
            value={filterSeverity ?? ""}
            onChange={(e) =>
              setFilterSeverity(e.target.value || null)
            }
            className="text-[11px] px-2 py-1 border border-gray-200 rounded focus:outline-none focus:border-blue-400"
          >
            <option value="">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="info">Info</option>
          </select>
        </div>

        <div className="flex items-center justify-between text-[10px] text-gray-500">
          <span>{filteredIssues.length} issues</span>
          <div className="flex gap-2">
            <button
              onClick={() =>
                selectAllVisible(filteredIssues.map((i) => i.id))
              }
              className="hover:text-blue-600"
            >
              Select all
            </button>
            <button
              onClick={clearSelection}
              className="hover:text-blue-600"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <IssueList issues={filteredIssues} height={280} />
      </div>

      <div className="px-4 py-2.5 border-t border-gray-200 flex gap-2">
        <button
          onClick={resetToSetup}
          className="flex-1 py-1.5 text-[11px] font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Scan Again
        </button>
        <button
          onClick={planFixes}
          disabled={selectedIssueIds.size === 0}
          className="flex-1 py-1.5 text-[11px] font-medium text-white bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          Fix Selected ({selectedIssueIds.size})
        </button>
      </div>
    </div>
  );
}
