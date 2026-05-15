import { useScanStore } from "../store/scanStore";

export default function ScanProgress() {
  const { scanProgress, cancelScan } = useScanStore();

  return (
    <div className="flex flex-col items-center justify-center h-full px-6 gap-4">
      <div className="w-full max-w-xs space-y-3">
        <h2 className="text-sm font-semibold text-gray-900 text-center">
          Scanning...
        </h2>

        <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-blue-500 h-full rounded-full transition-all duration-300 animate-pulse"
            style={{ width: scanProgress.scanned > 0 ? "60%" : "10%" }}
          />
        </div>

        <div className="flex justify-between text-[11px] text-gray-500">
          <span>{scanProgress.scanned} nodes scanned</span>
          <span>{scanProgress.found} issues found</span>
        </div>

        {scanProgress.currentCategory && (
          <p className="text-[10px] text-gray-400 text-center">
            Checking {scanProgress.currentCategory}...
          </p>
        )}
      </div>

      <button
        onClick={cancelScan}
        className="text-[11px] text-gray-500 hover:text-gray-700 underline"
      >
        Cancel scan
      </button>
    </div>
  );
}
