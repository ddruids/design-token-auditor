import { useScanStore } from "../store/scanStore";

export default function ReportSummary() {
  const fixResult = useScanStore((s) => s.fixResult);
  const resetToSetup = useScanStore((s) => s.resetToSetup);
  const setScreen = useScanStore((s) => s.setScreen);

  if (!fixResult) return null;

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-gray-200">
        <h1 className="text-sm font-semibold text-gray-900">Fix Report</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-green-50 rounded-lg p-3 text-center">
            <div className="text-xl font-bold text-green-600">
              {fixResult.applied}
            </div>
            <div className="text-[10px] text-green-700">Fixed</div>
          </div>
          <div className="bg-red-50 rounded-lg p-3 text-center">
            <div className="text-xl font-bold text-red-600">
              {fixResult.failed}
            </div>
            <div className="text-[10px] text-red-700">Failed</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <div className="text-xl font-bold text-gray-500">
              {fixResult.skipped}
            </div>
            <div className="text-[10px] text-gray-600">Skipped</div>
          </div>
        </div>

        {fixResult.failures.length > 0 && (
          <section>
            <h3 className="text-[11px] font-semibold text-gray-700 mb-2">
              Failed Fixes
            </h3>
            <div className="space-y-1">
              {fixResult.failures.map((f) => (
                <div
                  key={f.fixId}
                  className="bg-red-50 border border-red-100 rounded p-2 text-[10px]"
                >
                  <span className="text-red-700">{f.reason}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="text-[10px] text-gray-400 text-center">
          Use Ctrl+Z / Cmd+Z in Figma to undo applied changes
        </p>
      </div>

      <div className="px-4 py-2.5 border-t border-gray-200 flex gap-2">
        <button
          onClick={() => setScreen("results")}
          className="flex-1 py-1.5 text-[11px] font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Back to Results
        </button>
        <button
          onClick={resetToSetup}
          className="flex-1 py-1.5 text-[11px] font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
        >
          New Scan
        </button>
      </div>
    </div>
  );
}
