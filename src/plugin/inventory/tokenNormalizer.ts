import type { ColorToken, NumberToken, TextStyleToken, EffectToken, TokenInventory } from "../types/recommendation";
import type { VariableColorData, VariableNumberData } from "./variableLoader";
import type { PaintStyleData, TextStyleData, EffectStyleData } from "./styleLoader";
import { rgbaToHex } from "../types/figma";

function parseSemanticPath(name: string): string[] {
  return name
    .split(/[/.\\-]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function buildTokenInventory(
  colorVars: VariableColorData[],
  numberVars: VariableNumberData[],
  paintStyles: PaintStyleData[],
  textStyles?: TextStyleData[],
  effectStyles?: EffectStyleData[]
): TokenInventory {
  const colors: ColorToken[] = [];
  const colorByHex = new Map<string, ColorToken[]>();

  for (const v of colorVars) {
    const modeEntries = Object.entries(v.valuesByMode);
    const firstValue = modeEntries[0]?.[1];
    if (!firstValue) continue;

    const hex = rgbaToHex(firstValue);
    const modes: Record<string, { r: number; g: number; b: number; a: number }> = {};
    for (const [modeName, rgba] of modeEntries) {
      modes[modeName] = rgba;
    }

    const token: ColorToken = {
      id: v.id,
      name: v.name,
      source: "variable",
      value: firstValue,
      hex,
      modes,
      collectionName: v.collectionName,
      semanticPath: parseSemanticPath(v.name),
    };

    colors.push(token);

    const existing = colorByHex.get(hex) || [];
    existing.push(token);
    colorByHex.set(hex, existing);

    for (const [, modeValue] of modeEntries.slice(1)) {
      const modeHex = rgbaToHex(modeValue);
      if (modeHex !== hex) {
        const modeExisting = colorByHex.get(modeHex) || [];
        modeExisting.push(token);
        colorByHex.set(modeHex, modeExisting);
      }
    }
  }

  for (const style of paintStyles) {
    const hex = rgbaToHex(style.color);
    const token: ColorToken = {
      id: style.id,
      name: style.name,
      source: "style",
      value: style.color,
      hex,
      semanticPath: parseSemanticPath(style.name),
    };

    colors.push(token);

    const existing = colorByHex.get(hex) || [];
    existing.push(token);
    colorByHex.set(hex, existing);
  }

  const spacing: NumberToken[] = [];
  const radius: NumberToken[] = [];
  const numberByValue = new Map<number, NumberToken[]>();

  for (const v of numberVars) {
    const modeEntries = Object.entries(v.valuesByMode);
    const firstValue = modeEntries[0]?.[1];
    if (firstValue === undefined) continue;

    const semanticPath = parseSemanticPath(v.name);
    const token: NumberToken = {
      id: v.id,
      name: v.name,
      value: firstValue,
      source: "variable",
      collectionName: v.collectionName,
    };

    const isSpacing = semanticPath.some((s) =>
      ["spacing", "space", "gap", "padding", "margin", "size"].includes(s)
    );
    const isRadius = semanticPath.some((s) =>
      ["radius", "corner", "round", "border-radius"].includes(s)
    );

    if (isSpacing) spacing.push(token);
    else if (isRadius) radius.push(token);
    else {
      spacing.push(token);
      radius.push(token);
    }

    const existing = numberByValue.get(firstValue) || [];
    existing.push(token);
    numberByValue.set(firstValue, existing);

    for (const [, modeValue] of modeEntries.slice(1)) {
      if (modeValue !== firstValue) {
        const modeExisting = numberByValue.get(modeValue) || [];
        modeExisting.push(token);
        numberByValue.set(modeValue, modeExisting);
      }
    }
  }

  const typography: TextStyleToken[] = [];
  if (textStyles) {
    for (const ts of textStyles) {
      typography.push({
        id: ts.id,
        name: ts.name,
        fontFamily: ts.fontFamily,
        fontStyle: ts.fontStyle,
        fontSize: ts.fontSize,
        lineHeight: ts.lineHeight,
        letterSpacing: ts.letterSpacing,
      });
    }
  }

  const effects: EffectToken[] = [];
  if (effectStyles) {
    for (const es of effectStyles) {
      effects.push({
        id: es.id,
        name: es.name,
        effects: es.effects,
      });
    }
  }

  return {
    colors,
    colorByHex,
    typography,
    spacing,
    radius,
    effects,
    numberByValue,
  };
}
