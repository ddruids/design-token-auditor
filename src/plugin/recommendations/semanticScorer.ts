import type { ColorToken } from "../types/recommendation";

const PROPERTY_SEMANTIC_MAP: Record<string, string[]> = {
  fills: ["background", "surface", "bg", "fill", "container"],
  strokes: ["border", "stroke", "outline", "divider", "separator"],
  textFills: ["text", "foreground", "fg", "label", "heading", "body", "content"],
};

function getPropertyKeywords(propertyPath: string): string[] {
  for (const [key, keywords] of Object.entries(PROPERTY_SEMANTIC_MAP)) {
    if (propertyPath.startsWith(key)) return keywords;
  }
  return [];
}

export function scoreSemanticMatch(
  token: ColorToken,
  propertyPath: string,
  nodeName: string
): number {
  let score = 0;
  const semanticPath = token.semanticPath;
  const propertyKeywords = getPropertyKeywords(propertyPath);
  const nodeWords = nodeName
    .toLowerCase()
    .split(/[/.\-_\s]+/)
    .filter(Boolean);

  for (const keyword of propertyKeywords) {
    if (semanticPath.some((seg) => seg.includes(keyword))) {
      score += 0.4;
      break;
    }
  }

  for (const word of nodeWords) {
    if (semanticPath.some((seg) => seg.includes(word) || word.includes(seg))) {
      score += 0.3;
      break;
    }
  }

  if (semanticPath.some((seg) => seg === "default" || seg === "primary")) {
    score += 0.1;
  }

  return Math.min(score, 1);
}
