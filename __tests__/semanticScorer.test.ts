import { describe, it, expect } from "vitest";
import { scoreSemanticMatch } from "../src/plugin/recommendations/semanticScorer";
import type { ColorToken } from "../src/plugin/types/recommendation";

function makeToken(semanticPath: string[]): ColorToken {
  return {
    id: "t1",
    name: semanticPath.join("/"),
    source: "variable",
    value: { r: 0, g: 0, b: 0, a: 1 },
    hex: "#000000",
    semanticPath,
  };
}

describe("scoreSemanticMatch", () => {
  it("scores fill property matching background token", () => {
    const token = makeToken(["color", "background", "primary"]);
    const score = scoreSemanticMatch(token, "fills[0]", "Card");
    expect(score).toBeGreaterThanOrEqual(0.4);
  });

  it("scores stroke property matching border token", () => {
    const token = makeToken(["color", "border", "default"]);
    const score = scoreSemanticMatch(token, "strokes[0]", "Divider");
    expect(score).toBeGreaterThanOrEqual(0.4);
  });

  it("scores text fill matching text token", () => {
    const token = makeToken(["color", "text", "primary"]);
    const score = scoreSemanticMatch(token, "textFills[0]", "Heading");
    expect(score).toBeGreaterThanOrEqual(0.4);
  });

  it("boosts when node name matches semantic path", () => {
    const token = makeToken(["color", "surface", "card"]);
    const withMatch = scoreSemanticMatch(token, "fills[0]", "card-header");
    const without = scoreSemanticMatch(token, "fills[0]", "something-else");
    expect(withMatch).toBeGreaterThan(without);
  });

  it("boosts default/primary tokens", () => {
    const primary = makeToken(["color", "primary"]);
    const custom = makeToken(["color", "custom"]);
    const s1 = scoreSemanticMatch(primary, "fills[0]", "Node");
    const s2 = scoreSemanticMatch(custom, "fills[0]", "Node");
    expect(s1).toBeGreaterThan(s2);
  });

  it("returns 0 for unrelated token", () => {
    const token = makeToken(["spacing", "large"]);
    const score = scoreSemanticMatch(token, "fills[0]", "Frame");
    expect(score).toBe(0);
  });

  it("caps at 1.0", () => {
    const token = makeToken(["color", "background", "primary", "default"]);
    const score = scoreSemanticMatch(token, "fills[0]", "background");
    expect(score).toBeLessThanOrEqual(1);
  });
});
