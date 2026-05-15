import type { NormalizedRGBA } from "../types/figma";

export type VariableColorData = {
  id: string;
  name: string;
  collectionName: string;
  collectionId: string;
  valuesByMode: Record<string, NormalizedRGBA>;
};

export type VariableNumberData = {
  id: string;
  name: string;
  collectionName: string;
  collectionId: string;
  valuesByMode: Record<string, number>;
};

export type VariableLoadResult = {
  colors: VariableColorData[];
  numbers: VariableNumberData[];
};

export async function loadVariableCollections(): Promise<VariableLoadResult> {
  const collections =
    await figma.variables.getLocalVariableCollectionsAsync();
  const colors: VariableColorData[] = [];
  const numbers: VariableNumberData[] = [];

  for (const collection of collections) {
    for (const variableId of collection.variableIds) {
      const variable =
        await figma.variables.getVariableByIdAsync(variableId);
      if (!variable) continue;

      if (variable.resolvedType === "COLOR") {
        const valuesByMode: Record<string, NormalizedRGBA> = {};
        for (const mode of collection.modes) {
          const value = variable.valuesByMode[mode.modeId];
          if (value && typeof value === "object" && "r" in value) {
            const color = value as RGBA;
            valuesByMode[mode.name] = {
              r: color.r,
              g: color.g,
              b: color.b,
              a: color.a,
            };
          }
        }
        if (Object.keys(valuesByMode).length > 0) {
          colors.push({
            id: variable.id,
            name: variable.name,
            collectionName: collection.name,
            collectionId: collection.id,
            valuesByMode,
          });
        }
      } else if (variable.resolvedType === "FLOAT") {
        const valuesByMode: Record<string, number> = {};
        for (const mode of collection.modes) {
          const value = variable.valuesByMode[mode.modeId];
          if (typeof value === "number") {
            valuesByMode[mode.name] = value;
          }
        }
        if (Object.keys(valuesByMode).length > 0) {
          numbers.push({
            id: variable.id,
            name: variable.name,
            collectionName: collection.name,
            collectionId: collection.id,
            valuesByMode,
          });
        }
      }
    }
  }

  return { colors, numbers };
}
