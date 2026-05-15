import { useScanStore } from "./store/scanStore";
import ScanSetup from "./screens/ScanSetup";
import ScanProgress from "./screens/ScanProgress";
import ResultsDashboard from "./screens/ResultsDashboard";
import IssueDetailDrawer from "./screens/IssueDetailDrawer";
import FixPreview from "./screens/FixPreview";
import ReportSummary from "./screens/ReportSummary";

export default function App() {
  const screen = useScanStore((s) => s.screen);
  const selectedIssueId = useScanStore((s) => s.selectedIssueId);

  return (
    <div className="flex flex-col h-screen w-full">
      {screen === "setup" && <ScanSetup />}
      {screen === "progress" && <ScanProgress />}
      {screen === "results" && <ResultsDashboard />}
      {screen === "fixPreview" && <FixPreview />}
      {screen === "report" && <ReportSummary />}
      {selectedIssueId && <IssueDetailDrawer />}
    </div>
  );
}
