import type { ConfidenceLevel } from "@plugin/types/recommendation";

const CONFIDENCE_STYLES: Record<ConfidenceLevel | "none", string> = {
  high: "bg-green-100 text-green-700",
  medium: "bg-yellow-100 text-yellow-700",
  low: "bg-orange-100 text-orange-700",
  none: "bg-gray-100 text-gray-500",
};

const CONFIDENCE_ICONS: Record<ConfidenceLevel | "none", string> = {
  high: "✓",
  medium: "○",
  low: "⚠",
  none: "—",
};

const CONFIDENCE_LABELS: Record<ConfidenceLevel | "none", string> = {
  high: "High",
  medium: "Med",
  low: "Low",
  none: "None",
};

export default function ConfidenceBadge({
  confidence,
}: {
  confidence: ConfidenceLevel | "none";
}) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded ${CONFIDENCE_STYLES[confidence]}`}
    >
      <span>{CONFIDENCE_ICONS[confidence]}</span>
      {CONFIDENCE_LABELS[confidence]}
    </span>
  );
}
