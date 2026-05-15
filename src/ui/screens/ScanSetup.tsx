import { useScanStore } from "../store/scanStore";
import { useSettingsStore } from "../store/settingsStore";

const CHECK_CATEGORIES = [
  { id: "color", label: "Colors", enabled: true },
  { id: "typography", label: "Typography", enabled: true },
  { id: "spacing", label: "Spacing", enabled: true },
  { id: "radius", label: "Radius", enabled: true },
  { id: "effects", label: "Effects", enabled: true },
  { id: "overrides", label: "Overrides", enabled: false },
];

export default function ScanSetup() {
  const startScan = useScanStore((s) => s.startScan);
  const error = useScanStore((s) => s.error);
  const {
    scope,
    enabledChecks,
    includeHidden,
    includeLocked,
    setScope,
    toggleCheck,
    setIncludeHidden,
    setIncludeLocked,
  } = useSettingsStore();

  const handleScan = () => {
    startScan(scope, { enabledChecks, includeHidden, includeLocked });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-gray-200">
        <h1 className="text-sm font-semibold text-gray-900">Token Auditor</h1>
        <p className="text-[11px] text-gray-500 mt-0.5">
          Scan for raw values not using variables or styles
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        <section>
          <h2 className="text-[11px] font-semibold text-gray-700 uppercase tracking-wide mb-2">
            Scan Scope
          </h2>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="scope"
                checked={scope === "selection"}
                onChange={() => setScope("selection")}
                className="w-3.5 h-3.5"
              />
              <span className="text-[11px] text-gray-700">
                Scan selection
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="scope"
                checked={scope === "page"}
                onChange={() => setScope("page")}
                className="w-3.5 h-3.5"
              />
              <span className="text-[11px] text-gray-700">
                Scan current page
              </span>
            </label>
          </div>
        </section>

        <section>
          <h2 className="text-[11px] font-semibold text-gray-700 uppercase tracking-wide mb-2">
            Categories
          </h2>
          <div className="grid grid-cols-2 gap-1.5">
            {CHECK_CATEGORIES.map((cat) => (
              <label
                key={cat.id}
                className={`flex items-center gap-2 cursor-pointer ${
                  !cat.enabled ? "opacity-50" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={enabledChecks.includes(cat.id)}
                  onChange={() => cat.enabled && toggleCheck(cat.id)}
                  disabled={!cat.enabled}
                  className="w-3.5 h-3.5"
                />
                <span className="text-[11px] text-gray-700">
                  {cat.label}
                  {!cat.enabled && (
                    <span className="text-[9px] text-gray-400 ml-1">
                      soon
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-[11px] font-semibold text-gray-700 uppercase tracking-wide mb-2">
            Options
          </h2>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHidden}
                onChange={(e) => setIncludeHidden(e.target.checked)}
                className="w-3.5 h-3.5"
              />
              <span className="text-[11px] text-gray-700">
                Include hidden layers
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLocked}
                onChange={(e) => setIncludeLocked(e.target.checked)}
                className="w-3.5 h-3.5"
              />
              <span className="text-[11px] text-gray-700">
                Include locked layers
              </span>
            </label>
          </div>
        </section>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-2.5">
            <p className="text-[11px] text-red-700">{error}</p>
          </div>
        )}
      </div>

      <div className="px-4 py-3 border-t border-gray-200">
        <button
          onClick={handleScan}
          disabled={enabledChecks.length === 0}
          className="w-full py-2 px-4 text-[12px] font-medium text-white bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          Scan {scope === "selection" ? "Selection" : "Current Page"}
        </button>
      </div>
    </div>
  );
}
