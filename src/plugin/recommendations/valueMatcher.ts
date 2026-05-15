import type { ColorToken, TokenInventory, MatchCandidate } from "../types/recommendation";
import type { NormalizedRGBA } from "../types/figma";
import { rgbaToHex, rgbaEqual } from "../types/figma";

export function findExactColorMatches(
  rgba: NormalizedRGBA,
  inventory: TokenInventory
): MatchCandidate[] {
  const hex = rgbaToHex(rgba);
  const exact = inventory.colorByHex.get(hex);

  if (exact && exact.length > 0) {
    return exact.map((token) => ({
      token,
      exactMatch: true,
      semanticScore: 0,
      confidenceScore: 0,
    }));
  }

  const nearMatches: MatchCandidate[] = [];
  for (const token of inventory.colors) {
    if (rgbaEqual(rgba, token.value, 0.02)) {
      nearMatches.push({
        token,
        exactMatch: false,
        semanticScore: 0,
        confidenceScore: 0,
      });
    }
  }

  return nearMatches;
}
