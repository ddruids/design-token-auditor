import { describe, it, expect } from "vitest";
import { buildTokenInventory } from "../src/plugin/inventory/tokenNormalizer";
import type { VariableColorData, VariableNumberData } from "../src/plugin/inventory/variableLoader";
import type { PaintStyleData } from "../src/plugin/inventory/styleLoader";

describe("buildTokenInventory", () => {
  it("builds color tokens from variables", () => {
    const colorVars: VariableColorData[] = [{
      id: "v1",
      name: "color/primary",
      collectionName: "Tokens",
      collectionId: "c1",
      valuesByMode: { Light: { r: 0, g: 0.5, b: 1, a: 1 } },
    }];

    const inv = buildTokenInventory(colorVars, [], []);
    expect(inv.colors).toHaveLength(1);
    expect(inv.colors[0].name).toBe("color/primary");
    expect(inv.colors[0].source).toBe("variable");
    expect(inv.colorByHex.size).toBe(1);
  });

  it("builds color tokens from paint styles", () => {
    const styles: PaintStyleData[] = [{
      id: "s1",
      name: "Brand/Red",
      color: { r: 1, g: 0, b: 0, a: 1 },
    }];

    const inv = buildTokenInventory([], [], styles);
    expect(inv.colors).toHaveLength(1);
    expect(inv.colors[0].source).toBe("style");
    expect(inv.colorByHex.has("#ff0000")).toBe(true);
  });

  it("indexes alternate mode values in colorByHex", () => {
    const colorVars: VariableColorData[] = [{
      id: "v1",
      name: "color/bg",
      collectionName: "Tokens",
      collectionId: "c1",
      valuesByMode: {
        Light: { r: 1, g: 1, b: 1, a: 1 },
        Dark: { r: 0, g: 0, b: 0, a: 1 },
      },
    }];

    const inv = buildTokenInventory(colorVars, [], []);
    expect(inv.colorByHex.has("#ffffff")).toBe(true);
    expect(inv.colorByHex.has("#000000")).toBe(true);
  });

  it("categorizes spacing number tokens", () => {
    const numberVars: VariableNumberData[] = [{
      id: "n1",
      name: "spacing/md",
      collectionName: "Tokens",
      collectionId: "c1",
      valuesByMode: { Default: 16 },
    }];

    const inv = buildTokenInventory([], numberVars, []);
    expect(inv.spacing).toHaveLength(1);
    expect(inv.spacing[0].name).toBe("spacing/md");
    expect(inv.numberByValue.get(16)).toBeDefined();
  });

  it("categorizes radius number tokens", () => {
    const numberVars: VariableNumberData[] = [{
      id: "n2",
      name: "radius/lg",
      collectionName: "Tokens",
      collectionId: "c1",
      valuesByMode: { Default: 12 },
    }];

    const inv = buildTokenInventory([], numberVars, []);
    expect(inv.radius).toHaveLength(1);
    expect(inv.radius[0].name).toBe("radius/lg");
  });

  it("puts uncategorized numbers in both spacing and radius", () => {
    const numberVars: VariableNumberData[] = [{
      id: "n3",
      name: "base/unit",
      collectionName: "Tokens",
      collectionId: "c1",
      valuesByMode: { Default: 4 },
    }];

    const inv = buildTokenInventory([], numberVars, []);
    expect(inv.spacing).toHaveLength(1);
    expect(inv.radius).toHaveLength(1);
  });

  it("builds typography tokens", () => {
    const inv = buildTokenInventory([], [], [], [{
      id: "ts1",
      name: "Heading/H1",
      fontFamily: "Inter",
      fontStyle: "Bold",
      fontSize: 32,
      lineHeight: 40,
      letterSpacing: null,
    }]);

    expect(inv.typography).toHaveLength(1);
    expect(inv.typography[0].fontSize).toBe(32);
  });

  it("builds effect tokens", () => {
    const inv = buildTokenInventory([], [], [], [], [{
      id: "es1",
      name: "Shadow/SM",
      effects: [{ type: "DROP_SHADOW", radius: 4 }],
    }]);

    expect(inv.effects).toHaveLength(1);
    expect(inv.effects[0].name).toBe("Shadow/SM");
  });
});
