import { FixedSizeList as List } from "react-window";
import type { Issue } from "@plugin/types/issue";
import SeverityBadge from "./SeverityBadge";
import ColorSwatch from "./ColorSwatch";
import { useScanStore } from "../store/scanStore";

type Props = {
  issues: Issue[];
  height: number;
};

function IssueRow({
  issue,
  isSelected,
  isChecked,
  onSelect,
  onToggle,
}: {
  issue: Issue;
  isSelected: boolean;
  isChecked: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const rawValue = issue.rawValue as { hex?: string } | null;
  const hex = rawValue?.hex ?? "#000000";

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 cursor-pointer border-b border-gray-100 hover:bg-blue-50 transition-colors ${
        isSelected ? "bg-blue-50 border-l-2 border-l-blue-500" : ""
      }`}
      onClick={onSelect}
    >
      <input
        type="checkbox"
        checked={isChecked}
        onChange={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-3.5 h-3.5 shrink-0"
      />
      <ColorSwatch hex={hex} size={14} />
      <span className="text-[11px] text-gray-800 truncate flex-1 min-w-0">
        {issue.nodeName}
      </span>
      <span className="text-[10px] text-gray-400 shrink-0">
        {issue.propertyPath}
      </span>
      <SeverityBadge severity={issue.severity} />
    </div>
  );
}

export default function IssueList({ issues, height }: Props) {
  const selectIssue = useScanStore((s) => s.selectIssue);
  const selectedIssueId = useScanStore((s) => s.selectedIssueId);
  const selectedIssueIds = useScanStore((s) => s.selectedIssueIds);
  const toggleIssueSelection = useScanStore((s) => s.toggleIssueSelection);

  return (
    <List
      height={height}
      itemCount={issues.length}
      itemSize={36}
      width="100%"
    >
      {({ index, style }) => {
        const issue = issues[index];
        return (
          <div style={style}>
            <IssueRow
              issue={issue}
              isSelected={selectedIssueId === issue.id}
              isChecked={selectedIssueIds.has(issue.id)}
              onSelect={() => selectIssue(issue.id)}
              onToggle={() => toggleIssueSelection(issue.id)}
            />
          </div>
        );
      }}
    </List>
  );
}
