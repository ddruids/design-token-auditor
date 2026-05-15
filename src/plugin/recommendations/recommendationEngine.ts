import type { Issue } from "../types/issue";
import type { Recommendation, TokenInventory, NumberToken, TextStyleToken, EffectToken, NormalizedEffect } from "../types/recommendation";
import type { NormalizedRGBA } from "../types/figma";
import { findExactColorMatches } from "./valueMatcher";
import { scoreSemanticMatch } from "./semanticScorer";
import { computeConfidence } from "./confidenceScorer";

let recCounter = 0;

function generateRecId(): string {
  return `rec-${++recCounter}-${Date.now()}`;
}

export function generateRecommendations(
  issue: Issue,
  inventory: TokenInventory
): Recommendation[] {
  if (issue.type === "raw-color") {
    return generateColorRecommendations(issue, inventory);
  }
  if (issue.type === "raw-spacing" || issue.type === "raw-radius") {
    return generateNumberRecommendations(issue, inventory);
  }
  if (issue.type === "raw-typography") {
    return generateTypographyRecommendations(issue, inventory);
  }
  if (issue.type === "raw-effect") {
    return generateEffectRecommendations(issue, inventory);
  }
  return [];
}

function generateColorRecommendations(
  issue: Issue,
  inventory: TokenInventory
): Recommendation[] {
  const rawValue = issue.rawValue as {
    hex: string;
    r: number;
    g: number;
    b: number;
    a: number;
  };

  const rgba: NormalizedRGBA = {
    r: rawValue.r,
    g: rawValue.g,
    b: rawValue.b,
    a: rawValue.a,
  };

  const candidates = findExactColorMatches(rgba, inventory);
  if (candidates.length === 0) return [];

  for (const candidate of candidates) {
    candidate.semanticScore = scoreSemanticMatch(
      candidate.token,
      issue.propertyPath,
      issue.nodeName
    );
  }

  candidates.sort((a, b) => {
    if (a.exactMatch !== b.exactMatch) return a.exactMatch ? -1 : 1;
    return b.semanticScore - a.semanticScore;
  });

  for (const candidate of candidates) {
    const baseScore = candidate.exactMatch ? 0.7 : 0.3;
    candidate.confidenceScore = baseScore + candidate.semanticScore * 0.3;
  }

  const confidence = computeConfidence(candidates);

  return candidates.slice(0, 5).map((candidate, index) => ({
    id: generateRecId(),
    issueId: issue.id,
    candidateTokenId: candidate.token.id,
    candidateName: candidate.token.name,
    candidateSource: candidate.token.source,
    confidence:
      confidence.level === "none"
        ? "low"
        : index === 0
          ? confidence.level
          : "low",
    confidenceScore: index === 0 ? confidence.score : candidate.confidenceScore * 0.5,
    reasons:
      index === 0
        ? confidence.reasons
        : [
            candidate.exactMatch ? "Exact value match" : "Near value match",
            "Alternative candidate",
          ],
    risks: index === 0 ? confidence.risks : ["Not the top recommendation"],
    canAutoApply: index === 0 && confidence.level === "high",
  }));
}

function findNearestNumberTokens(
  rawValue: number,
  categoryTokens: NumberToken[],
  maxResults: number
): { token: NumberToken; distance: number; exact: boolean }[] {
  var scored: { token: NumberToken; distance: number; exact: boolean }[] = [];
  var seen = new Set<string>();

  for (var i = 0; i < categoryTokens.length; i++) {
    var t = categoryTokens[i];
    if (seen.has(t.id)) continue;
    seen.add(t.id);
    var dist = Math.abs(t.value - rawValue);
    scored.push({ token: t, distance: dist, exact: dist === 0 });
  }

  scored.sort(function (a, b) { return a.distance - b.distance; });
  return scored.slice(0, maxResults);
}

function generateNumberRecommendations(
  issue: Issue,
  inventory: TokenInventory
): Recommendation[] {
  const rawObj = issue.rawValue as { value: number };
  var rawValue = rawObj && typeof rawObj.value === "number" ? rawObj.value : undefined;
  if (rawValue === undefined) return [];

  var categoryTokens = issue.type === "raw-spacing" ? inventory.spacing : inventory.radius;
  var allTokens: NumberToken[] = [];
  inventory.numberByValue.forEach(function (tokens) {
    for (var i = 0; i < tokens.length; i++) {
      allTokens.push(tokens[i]);
    }
  });

  var categoryIds = new Set(categoryTokens.map(function (t) { return t.id; }));

  var categoryResults = findNearestNumberTokens(rawValue, categoryTokens, 5);
  var fallbackResults = findNearestNumberTokens(
    rawValue,
    allTokens.filter(function (t) { return !categoryIds.has(t.id); }),
    3
  );

  var hasExactInCategory = categoryResults.length > 0 && categoryResults[0].distance === 0;
  var results = categoryResults.length > 0 ? categoryResults : fallbackResults;
  if (results.length === 0) return [];

  return results.map(function (entry, index) {
    var isExact = entry.distance === 0;
    var isCategory = categoryIds.has(entry.token.id);
    var confidence: "high" | "medium" | "low";
    var score: number;

    if (isExact && isCategory) {
      confidence = index === 0 ? "high" : "medium";
      score = index === 0 ? 0.95 : 0.6;
    } else if (isExact) {
      confidence = "medium";
      score = 0.5;
    } else if (isCategory) {
      var proximity = 1 - Math.min(entry.distance / rawValue, 1);
      confidence = proximity >= 0.7 ? "medium" : "low";
      score = 0.3 + proximity * 0.4;
    } else {
      confidence = "low";
      score = 0.2;
    }

    var reasons: string[] = [];
    if (isExact) {
      reasons.push("Exact value match (" + rawValue + ")");
    } else {
      reasons.push("Nearest token: " + entry.token.value + " (raw value: " + rawValue + ", diff: " + entry.distance + ")");
    }
    if (isCategory) {
      reasons.push("Token categorized as " + issue.type.replace("raw-", ""));
    }
    if (entry.token.collectionName) {
      reasons.push("From collection: " + entry.token.collectionName);
    }

    var risks: string[] = [];
    if (!isExact) {
      risks.push("Value changes from " + rawValue + " to " + entry.token.value);
    }
    if (index > 0) {
      risks.push("Not the top recommendation");
    }

    return {
      id: generateRecId(),
      issueId: issue.id,
      candidateTokenId: entry.token.id,
      candidateName: entry.token.name,
      candidateSource: entry.token.source,
      confidence: confidence,
      confidenceScore: score,
      reasons: reasons,
      risks: risks,
      canAutoApply: isExact && index === 0 && confidence === "high",
    };
  });
}

function scoreTextStyle(
  style: TextStyleToken,
  rawValue: Record<string, unknown>
): { score: number; reasons: string[]; risks: string[] } {
  var score = 0;
  var reasons: string[] = [];
  var risks: string[] = [];

  var rawFontSize = rawValue.fontSize as number | undefined;
  var rawFontFamily = rawValue.fontFamily as string | undefined;
  var rawFontWeight = rawValue.fontWeight as string | undefined;

  if (rawFontSize !== undefined && rawFontSize === style.fontSize) {
    score += 0.4;
    reasons.push("Font size match: " + rawFontSize + "px");
  } else if (rawFontSize !== undefined) {
    var sizeDiff = Math.abs(rawFontSize - style.fontSize);
    if (sizeDiff <= 2) {
      score += 0.15;
      reasons.push("Close font size: " + style.fontSize + "px (raw: " + rawFontSize + "px)");
      risks.push("Font size changes from " + rawFontSize + " to " + style.fontSize);
    }
  }

  if (rawFontFamily && rawFontFamily !== "mixed" && rawFontFamily === style.fontFamily) {
    score += 0.3;
    reasons.push("Font family match: " + rawFontFamily);
  } else if (rawFontFamily && rawFontFamily !== "mixed") {
    risks.push("Font family changes from " + rawFontFamily + " to " + style.fontFamily);
  }

  if (rawFontWeight && rawFontWeight !== "mixed" &&
      rawFontWeight.toLowerCase() === style.fontStyle.toLowerCase()) {
    score += 0.2;
    reasons.push("Font weight match: " + rawFontWeight);
  }

  if (rawValue.lineHeight !== undefined && style.lineHeight !== null) {
    var rawLH = rawValue.lineHeight as number;
    if (rawLH === style.lineHeight) {
      score += 0.1;
      reasons.push("Line height match");
    }
  }

  return { score: score, reasons: reasons, risks: risks };
}

function generateTypographyRecommendations(
  issue: Issue,
  inventory: TokenInventory
): Recommendation[] {
  if (inventory.typography.length === 0) return [];

  var rawValue = issue.rawValue as Record<string, unknown>;
  if (!rawValue || rawValue.mixed) return [];

  var scored: { style: TextStyleToken; score: number; reasons: string[]; risks: string[] }[] = [];

  for (var i = 0; i < inventory.typography.length; i++) {
    var result = scoreTextStyle(inventory.typography[i], rawValue);
    if (result.score > 0.1) {
      scored.push({
        style: inventory.typography[i],
        score: result.score,
        reasons: result.reasons,
        risks: result.risks,
      });
    }
  }

  scored.sort(function (a, b) { return b.score - a.score; });

  return scored.slice(0, 5).map(function (entry, index) {
    var confidence: "high" | "medium" | "low";
    if (entry.score >= 0.8) {
      confidence = index === 0 ? "high" : "medium";
    } else if (entry.score >= 0.5) {
      confidence = "medium";
    } else {
      confidence = "low";
    }

    return {
      id: generateRecId(),
      issueId: issue.id,
      candidateTokenId: entry.style.id,
      candidateName: entry.style.name,
      candidateSource: "style" as const,
      confidence: confidence,
      confidenceScore: entry.score,
      reasons: entry.reasons,
      risks: index > 0 ? entry.risks.concat(["Not the top recommendation"]) : entry.risks,
      canAutoApply: index === 0 && confidence === "high",
    };
  });
}

function scoreEffectMatch(
  token: EffectToken,
  rawEffect: Record<string, unknown>
): { score: number; reasons: string[]; risks: string[] } {
  var score = 0;
  var reasons: string[] = [];
  var risks: string[] = [];

  var rawType = rawEffect.type as string;

  var matchingEffects: NormalizedEffect[] = [];
  for (var i = 0; i < token.effects.length; i++) {
    if (token.effects[i].type === rawType) {
      matchingEffects.push(token.effects[i]);
    }
  }

  if (matchingEffects.length === 0) return { score: 0, reasons: reasons, risks: risks };

  score += 0.3;
  reasons.push("Effect type match: " + rawType);

  var best = matchingEffects[0];

  if (rawType === "DROP_SHADOW" || rawType === "INNER_SHADOW") {
    var rawRadius = rawEffect.radius as number | undefined;
    var rawSpread = rawEffect.spread as number | undefined;
    var rawColor = rawEffect.color as { r: number; g: number; b: number; a: number } | undefined;
    var rawOffset = rawEffect.offset as { x: number; y: number } | undefined;

    if (rawRadius !== undefined && best.radius === rawRadius) {
      score += 0.2;
      reasons.push("Blur radius match: " + rawRadius);
    } else if (rawRadius !== undefined && Math.abs(best.radius - rawRadius) <= 2) {
      score += 0.1;
      reasons.push("Close blur radius: " + best.radius + " (raw: " + rawRadius + ")");
    }

    if (rawSpread !== undefined && best.spread !== undefined && best.spread === rawSpread) {
      score += 0.1;
      reasons.push("Spread match");
    }

    if (rawColor && best.color) {
      var dr = Math.abs(rawColor.r - best.color.r);
      var dg = Math.abs(rawColor.g - best.color.g);
      var db = Math.abs(rawColor.b - best.color.b);
      var da = Math.abs(rawColor.a - best.color.a);
      if (dr < 0.01 && dg < 0.01 && db < 0.01 && da < 0.05) {
        score += 0.2;
        reasons.push("Shadow color match");
      } else if (dr < 0.1 && dg < 0.1 && db < 0.1) {
        score += 0.1;
        reasons.push("Similar shadow color");
        risks.push("Shadow color differs slightly");
      }
    }

    if (rawOffset && best.offset) {
      if (rawOffset.x === best.offset.x && rawOffset.y === best.offset.y) {
        score += 0.1;
        reasons.push("Offset match");
      }
    }
  } else if (rawType === "LAYER_BLUR" || rawType === "BACKGROUND_BLUR") {
    var rawBlurRadius = rawEffect.radius as number | undefined;
    if (rawBlurRadius !== undefined && best.radius === rawBlurRadius) {
      score += 0.4;
      reasons.push("Blur radius match: " + rawBlurRadius);
    } else if (rawBlurRadius !== undefined && Math.abs(best.radius - rawBlurRadius) <= 2) {
      score += 0.2;
      reasons.push("Close blur radius: " + best.radius + " (raw: " + rawBlurRadius + ")");
      risks.push("Blur radius changes from " + rawBlurRadius + " to " + best.radius);
    }
  }

  return { score: score, reasons: reasons, risks: risks };
}

function generateEffectRecommendations(
  issue: Issue,
  inventory: TokenInventory
): Recommendation[] {
  if (inventory.effects.length === 0) return [];

  var rawValue = issue.rawValue as Record<string, unknown>;
  if (!rawValue || !rawValue.type) return [];

  var scored: { token: EffectToken; score: number; reasons: string[]; risks: string[] }[] = [];

  for (var i = 0; i < inventory.effects.length; i++) {
    var result = scoreEffectMatch(inventory.effects[i], rawValue);
    if (result.score > 0.2) {
      scored.push({
        token: inventory.effects[i],
        score: result.score,
        reasons: result.reasons,
        risks: result.risks,
      });
    }
  }

  scored.sort(function (a, b) { return b.score - a.score; });

  return scored.slice(0, 5).map(function (entry, index) {
    var confidence: "high" | "medium" | "low";
    if (entry.score >= 0.8) {
      confidence = index === 0 ? "high" : "medium";
    } else if (entry.score >= 0.5) {
      confidence = "medium";
    } else {
      confidence = "low";
    }

    return {
      id: generateRecId(),
      issueId: issue.id,
      candidateTokenId: entry.token.id,
      candidateName: entry.token.name,
      candidateSource: "style" as const,
      confidence: confidence,
      confidenceScore: entry.score,
      reasons: entry.reasons,
      risks: index > 0 ? entry.risks.concat(["Not the top recommendation"]) : entry.risks,
      canAutoApply: index === 0 && confidence === "high",
    };
  });
}
