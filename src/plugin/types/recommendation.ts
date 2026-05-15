import type { NormalizedRGBA } from "./figma";

export type ConfidenceLevel = "high" | "medium" | "low";

export type Recommendation = {
  id: string;
  issueId: string;
  candidateTokenId: string;
  candidateName: string;
  candidateSource: "variable" | "style";
  confidence: ConfidenceLevel;
  confidenceScore: number;
  reasons: string[];
  risks: string[];
  canAutoApply: boolean;
};

export type ColorToken = {
  id: string;
  name: string;
  source: "variable" | "style";
  value: NormalizedRGBA;
  hex: string;
  modes?: Record<string, NormalizedRGBA>;
  collectionName?: string;
  semanticPath: string[];
};

export type TextStyleToken = {
  id: string;
  name: string;
  fontFamily: string;
  fontStyle: string;
  fontSize: number;
  lineHeight: number | null;
  letterSpacing: number | null;
};

export type NumberToken = {
  id: string;
  name: string;
  value: number;
  source: "variable" | "style";
  collectionName?: string;
};

export type NormalizedEffect = {
  type: string;
  color?: { r: number; g: number; b: number; a: number };
  offset?: { x: number; y: number };
  radius: number;
  spread?: number;
};

export type EffectToken = {
  id: string;
  name: string;
  effects: NormalizedEffect[];
};

export type TokenInventory = {
  colors: ColorToken[];
  colorByHex: Map<string, ColorToken[]>;
  typography: TextStyleToken[];
  spacing: NumberToken[];
  radius: NumberToken[];
  effects: EffectToken[];
  numberByValue: Map<number, NumberToken[]>;
};

export type MatchCandidate = {
  token: ColorToken;
  exactMatch: boolean;
  semanticScore: number;
  confidenceScore: number;
};
