import { describe, it, expect } from "vitest";
import { generateRecommendations } from "../src/plugin/recommendations/recommendationEngine";
import type { Issue } from "../src/plugin/types/issue";
import type { TokenInventory } from "../src/plugin/types/recommendation";

function makeInventory(overrides?: Partial<TokenInventory>): TokenInventory {
  return {
    colors: [],
    colorByHex: new Map(),
    typography: [],
    spacing: [],
    radius: [],
    effects: [],
    numberByValue: new Map(),
    ...overrides,
  };
}

function makeIssue(overrides: Partial<Issue>): Issue {
  return {
    id: "issue-1",
    fingerprint: "fp-1",
    type: "raw-color",
    severity: "medium",
    nodeId: "node-1",
    nodeName: "Frame",
    pageId: "page-1",
    pageName: "Page 1",
    propertyPath: "fills[0]",
    rawValue: {},
    hasBoundVariable: false,
    hasStyleReference: false,
    componentContext: { kind: "plain-layer" },
    recommendationIds: [],
    status: "open",
    createdAt: Date.now(),
    ...overrides,
  };
}

describe("generateRecommendations — color", () => {
  it("returns empty for no matching tokens", () => {
    const issue = makeIssue({
      type: "raw-color",
      rawValue: { hex: "#ff0000", r: 1, g: 0, b: 0, a: 1 },
    });
    const inventory = makeInventory();
    const recs = generateRecommendations(issue, inventory);
    expect(recs).toHaveLength(0);
  });

  it("returns recommendation for exact hex match", () => {
    const token = {
      id: "var-1",
      name: "color/red/500",
      source: "variable" as const,
      value: { r: 1, g: 0, b: 0, a: 1 },
      hex: "#ff0000",
      semanticPath: ["color", "red", "500"],
    };
    const colorByHex = new Map([["#ff0000", [token]]]);
    const inventory = makeInventory({ colors: [token], colorByHex });

    const issue = makeIssue({
      type: "raw-color",
      rawValue: { hex: "#ff0000", r: 1, g: 0, b: 0, a: 1 },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].candidateName).toBe("color/red/500");
    expect(recs[0].candidateSource).toBe("variable");
  });
});

describe("generateRecommendations — spacing", () => {
  it("returns exact match for spacing token", () => {
    const token = { id: "var-sp", name: "spacing/md", value: 16, source: "variable" as const, collectionName: "Tokens" };
    const numberByValue = new Map([[16, [token]]]);
    const inventory = makeInventory({ spacing: [token], numberByValue });

    const issue = makeIssue({
      type: "raw-spacing",
      propertyPath: "itemSpacing",
      rawValue: { value: 16 },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].candidateName).toBe("spacing/md");
    expect(recs[0].confidence).toBe("high");
  });

  it("returns nearest match when no exact value", () => {
    const token = { id: "var-sp", name: "spacing/sm", value: 8, source: "variable" as const, collectionName: "Tokens" };
    const numberByValue = new Map([[8, [token]]]);
    const inventory = makeInventory({ spacing: [token], numberByValue });

    const issue = makeIssue({
      type: "raw-spacing",
      propertyPath: "paddingTop",
      rawValue: { value: 10 },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].candidateName).toBe("spacing/sm");
    expect(recs[0].risks.some((r) => r.includes("changes from 10 to 8"))).toBe(true);
  });

  it("returns empty when no number tokens exist", () => {
    const inventory = makeInventory();
    const issue = makeIssue({
      type: "raw-spacing",
      propertyPath: "itemSpacing",
      rawValue: { value: 16 },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs).toHaveLength(0);
  });
});

describe("generateRecommendations — radius", () => {
  it("matches radius token by exact value", () => {
    const token = { id: "var-r", name: "radius/md", value: 8, source: "variable" as const, collectionName: "Tokens" };
    const numberByValue = new Map([[8, [token]]]);
    const inventory = makeInventory({ radius: [token], numberByValue });

    const issue = makeIssue({
      type: "raw-radius",
      propertyPath: "cornerRadius",
      rawValue: { value: 8 },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].candidateName).toBe("radius/md");
  });
});

describe("generateRecommendations — typography", () => {
  it("matches text style by fontSize + fontFamily", () => {
    const inventory = makeInventory({
      typography: [{
        id: "style-1",
        name: "Heading/H2",
        fontFamily: "Inter",
        fontStyle: "Bold",
        fontSize: 24,
        lineHeight: 32,
        letterSpacing: null,
      }],
    });

    const issue = makeIssue({
      type: "raw-typography",
      propertyPath: "fontSize",
      rawValue: { fontSize: 24, fontFamily: "Inter", fontWeight: "Bold" },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].candidateName).toBe("Heading/H2");
    expect(recs[0].candidateSource).toBe("style");
  });

  it("returns empty for mixed text", () => {
    const inventory = makeInventory({
      typography: [{
        id: "style-1",
        name: "Body",
        fontFamily: "Inter",
        fontStyle: "Regular",
        fontSize: 16,
        lineHeight: 24,
        letterSpacing: null,
      }],
    });

    const issue = makeIssue({
      type: "raw-typography",
      propertyPath: "textStyle",
      rawValue: { mixed: true },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs).toHaveLength(0);
  });

  it("returns empty when no text styles exist", () => {
    const inventory = makeInventory();
    const issue = makeIssue({
      type: "raw-typography",
      propertyPath: "fontSize",
      rawValue: { fontSize: 16, fontFamily: "Inter", fontWeight: "Regular" },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs).toHaveLength(0);
  });
});

describe("generateRecommendations — effects", () => {
  it("matches drop shadow effect style", () => {
    const inventory = makeInventory({
      effects: [{
        id: "style-fx",
        name: "Shadow/Medium",
        effects: [{
          type: "DROP_SHADOW",
          color: { r: 0, g: 0, b: 0, a: 0.25 },
          offset: { x: 0, y: 4 },
          radius: 8,
          spread: 0,
        }],
      }],
    });

    const issue = makeIssue({
      type: "raw-effect",
      propertyPath: "effects[0]",
      rawValue: {
        type: "DROP_SHADOW",
        color: { r: 0, g: 0, b: 0, a: 0.25 },
        offset: { x: 0, y: 4 },
        radius: 8,
        spread: 0,
      },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].candidateName).toBe("Shadow/Medium");
  });

  it("returns empty for unmatched effect type", () => {
    const inventory = makeInventory({
      effects: [{
        id: "style-fx",
        name: "Blur/Background",
        effects: [{ type: "BACKGROUND_BLUR", radius: 10 }],
      }],
    });

    const issue = makeIssue({
      type: "raw-effect",
      propertyPath: "effects[0]",
      rawValue: { type: "DROP_SHADOW", radius: 8 },
    });

    const recs = generateRecommendations(issue, inventory);
    expect(recs).toHaveLength(0);
  });
});
