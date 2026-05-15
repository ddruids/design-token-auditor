import { describe, it, expect } from "vitest";
import { rgbaToHex, hexToRgba, rgbaEqual } from "../src/plugin/types/figma";

describe("rgbaToHex", () => {
  it("converts solid black", () => {
    expect(rgbaToHex({ r: 0, g: 0, b: 0, a: 1 })).toBe("#000000");
  });

  it("converts solid white", () => {
    expect(rgbaToHex({ r: 1, g: 1, b: 1, a: 1 })).toBe("#ffffff");
  });

  it("converts a mid-range color", () => {
    expect(rgbaToHex({ r: 0.5, g: 0.25, b: 0.75, a: 1 })).toBe("#8040bf");
  });

  it("appends alpha when less than 1", () => {
    const hex = rgbaToHex({ r: 1, g: 0, b: 0, a: 0.5 });
    expect(hex).toBe("#ff000080");
  });

  it("omits alpha when exactly 1", () => {
    const hex = rgbaToHex({ r: 0, g: 0.5, b: 1, a: 1 });
    expect(hex).toHaveLength(7);
  });
});

describe("hexToRgba", () => {
  it("parses 6-digit hex", () => {
    const rgba = hexToRgba("#ff0000");
    expect(rgba.r).toBeCloseTo(1, 2);
    expect(rgba.g).toBeCloseTo(0, 2);
    expect(rgba.b).toBeCloseTo(0, 2);
    expect(rgba.a).toBe(1);
  });

  it("parses 8-digit hex with alpha", () => {
    const rgba = hexToRgba("#ff000080");
    expect(rgba.r).toBeCloseTo(1, 2);
    expect(rgba.a).toBeCloseTo(0.502, 2);
  });

  it("handles no hash prefix", () => {
    const rgba = hexToRgba("00ff00");
    expect(rgba.g).toBeCloseTo(1, 2);
  });
});

describe("rgbaEqual", () => {
  it("returns true for identical colors", () => {
    const c = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
    expect(rgbaEqual(c, c)).toBe(true);
  });

  it("returns true within default tolerance", () => {
    const a = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
    const b = { r: 0.503, g: 0.5, b: 0.5, a: 1 };
    expect(rgbaEqual(a, b)).toBe(true);
  });

  it("returns false outside tolerance", () => {
    const a = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
    const b = { r: 0.6, g: 0.5, b: 0.5, a: 1 };
    expect(rgbaEqual(a, b)).toBe(false);
  });

  it("respects custom tolerance", () => {
    const a = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
    const b = { r: 0.51, g: 0.5, b: 0.5, a: 1 };
    expect(rgbaEqual(a, b, 0.02)).toBe(true);
    expect(rgbaEqual(a, b, 0.005)).toBe(false);
  });
});
