import type { MatchCandidate, ConfidenceLevel } from "../types/recommendation";

export type ConfidenceResult = {
  level: ConfidenceLevel | "none";
  score: number;
  reasons: string[];
  risks: string[];
};

export function computeConfidence(
  candidates: MatchCandidate[]
): ConfidenceResult {
  if (candidates.length === 0) {
    return {
      level: "none",
      score: 0,
      reasons: ["No matching token found"],
      risks: [],
    };
  }

  const best = candidates[0];
  const reasons: string[] = [];
  const risks: string[] = [];

  if (best.exactMatch) {
    reasons.push("Exact color value match");
  } else {
    reasons.push("Near color value match");
    risks.push("Color values are similar but not identical");
  }

  if (best.semanticScore > 0.5) {
    reasons.push("Token name aligns with property context");
  }

  if (candidates.length > 1) {
    risks.push(
      `${candidates.length} tokens share this value — semantic role unclear`
    );
  }

  let score: number;

  if (best.exactMatch && candidates.length === 1 && best.semanticScore >= 0.3) {
    score = 0.9 + best.semanticScore * 0.1;
  } else if (best.exactMatch && candidates.length === 1) {
    score = 0.8;
  } else if (best.exactMatch && candidates.length > 1 && best.semanticScore >= 0.5) {
    score = 0.7;
  } else if (best.exactMatch && candidates.length > 1) {
    score = 0.55;
  } else if (!best.exactMatch && best.semanticScore >= 0.5) {
    score = 0.4;
  } else {
    score = 0.25;
  }

  score = Math.min(score, 1);

  let level: ConfidenceLevel | "none";
  if (score >= 0.8) level = "high";
  else if (score >= 0.5) level = "medium";
  else if (score >= 0.2) level = "low";
  else level = "none";

  return { level, score, reasons, risks };
}
