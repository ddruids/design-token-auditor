import { describe, it, expect } from "vitest";
import { computeConfidence } from "../src/plugin/recommendations/confidenceScorer";
import type { MatchCandidate, ColorToken } from "../src/plugin/types/recommendation";

function makeCandidate(exact: boolean, semantic: number): MatchCandidate {
  return {
    token: {
      id: "t1",
      name: "token",
      source: "variable",
      value: { r: 0, g: 0, b: 0, a: 1 },
      hex: "#000000",
      semanticPath: [],
    },
    exactMatch: exact,
    semanticScore: semantic,
    confidenceScore: 0,
  };
}

describe("computeConfidence", () => {
  it("returns none for empty candidates", () => {
    const result = computeConfidence([]);
    expect(result.level).toBe("none");
    expect(result.score).toBe(0);
  });

  it("returns high for single exact match with good semantic", () => {
    const result = computeConfidence([makeCandidate(true, 0.5)]);
    expect(result.level).toBe("high");
    expect(result.score).toBeGreaterThanOrEqual(0.8);
  });

  it("returns high for single exact match even without semantic", () => {
    const result = computeConfidence([makeCandidate(true, 0)]);
    expect(result.level).toBe("high");
    expect(result.score).toBe(0.8);
  });

  it("returns medium for multiple exact matches with semantic", () => {
    const result = computeConfidence([
      makeCandidate(true, 0.6),
      makeCandidate(true, 0.2),
    ]);
    expect(result.level).toBe("medium");
    expect(result.score).toBeGreaterThanOrEqual(0.5);
  });

  it("returns medium for multiple exact matches without semantic", () => {
    const result = computeConfidence([
      makeCandidate(true, 0),
      makeCandidate(true, 0),
    ]);
    expect(result.level).toBe("medium");
  });

  it("returns low for non-exact match with good semantic", () => {
    const result = computeConfidence([makeCandidate(false, 0.6)]);
    expect(result.level).toBe("low");
  });

  it("returns low for non-exact match without semantic", () => {
    const result = computeConfidence([makeCandidate(false, 0)]);
    expect(result.level).toBe("low");
  });

  it("adds risk when multiple candidates share value", () => {
    const result = computeConfidence([
      makeCandidate(true, 0),
      makeCandidate(true, 0),
      makeCandidate(true, 0),
    ]);
    expect(result.risks.some((r) => r.includes("3 tokens"))).toBe(true);
  });
});
