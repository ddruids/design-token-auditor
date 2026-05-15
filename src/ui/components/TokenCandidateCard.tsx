import type { Recommendation } from "@plugin/types/recommendation";
import ConfidenceBadge from "./ConfidenceBadge";
import ColorSwatch from "./ColorSwatch";

type Props = {
  recommendation: Recommendation;
  rawHex: string;
  tokenHex?: string;
  onApply: (recId: string) => void;
};

export default function TokenCandidateCard({
  recommendation,
  rawHex,
  tokenHex,
  onApply,
}: Props) {
  return (
    <div className="border border-gray-200 rounded-lg p-2.5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-gray-900 truncate">
          {recommendation.candidateName}
        </span>
        <ConfidenceBadge confidence={recommendation.confidence} />
      </div>

      <div className="flex items-center gap-2 text-[10px] text-gray-500">
        <ColorSwatch hex={rawHex} size={14} />
        <span>{rawHex}</span>
        <span className="text-gray-300">&rarr;</span>
        <ColorSwatch hex={tokenHex || rawHex} size={14} />
        <span>{recommendation.candidateName}</span>
      </div>

      {recommendation.reasons.length > 0 && (
        <ul className="text-[10px] text-gray-500 space-y-0.5">
          {recommendation.reasons.map((r, i) => (
            <li key={i} className="flex items-start gap-1">
              <span className="text-green-500 mt-px">+</span>
              {r}
            </li>
          ))}
        </ul>
      )}

      {recommendation.risks.length > 0 && (
        <ul className="text-[10px] text-gray-500 space-y-0.5">
          {recommendation.risks.map((r, i) => (
            <li key={i} className="flex items-start gap-1">
              <span className="text-orange-500 mt-px">!</span>
              {r}
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-1 pt-1">
        <span className="text-[10px] text-gray-400">
          {recommendation.candidateSource}
        </span>
        <button
          onClick={() => onApply(recommendation.id)}
          className="ml-auto text-[10px] font-medium text-white bg-blue-500 hover:bg-blue-600 px-2 py-0.5 rounded"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
