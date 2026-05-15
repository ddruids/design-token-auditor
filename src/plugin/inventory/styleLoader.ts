import type { NormalizedRGBA } from "../types/figma";

export type PaintStyleData = {
  id: string;
  name: string;
  color: NormalizedRGBA;
};

export type TextStyleData = {
  id: string;
  name: string;
  fontFamily: string;
  fontStyle: string;
  fontSize: number;
  lineHeight: number | null;
  letterSpacing: number | null;
};

export type EffectStyleData = {
  id: string;
  name: string;
  effects: {
    type: string;
    color?: { r: number; g: number; b: number; a: number };
    offset?: { x: number; y: number };
    radius: number;
    spread?: number;
  }[];
};

export async function loadPaintStyles(): Promise<PaintStyleData[]> {
  const styles = await figma.getLocalPaintStylesAsync();
  const results: PaintStyleData[] = [];

  for (const style of styles) {
    const paints = style.paints;
    if (paints.length === 0) continue;

    const first = paints[0];
    if (first.type !== "SOLID") continue;

    results.push({
      id: style.id,
      name: style.name,
      color: {
        r: first.color.r,
        g: first.color.g,
        b: first.color.b,
        a: first.opacity ?? 1,
      },
    });
  }

  return results;
}

export async function loadTextStyles(): Promise<TextStyleData[]> {
  const styles = await figma.getLocalTextStylesAsync();
  const results: TextStyleData[] = [];

  for (const style of styles) {
    var lh: number | null = null;
    var lhObj = style.lineHeight as LineHeight;
    if (lhObj && lhObj.unit !== "AUTO") {
      lh = lhObj.value;
    }

    var ls: number | null = null;
    var lsObj = style.letterSpacing as LetterSpacing;
    if (lsObj && lsObj.value !== 0) {
      ls = lsObj.value;
    }

    results.push({
      id: style.id,
      name: style.name,
      fontFamily: style.fontName.family,
      fontStyle: style.fontName.style,
      fontSize: style.fontSize,
      lineHeight: lh,
      letterSpacing: ls,
    });
  }

  return results;
}

export async function loadEffectStyles(): Promise<EffectStyleData[]> {
  const styles = await figma.getLocalEffectStylesAsync();
  const results: EffectStyleData[] = [];

  for (const style of styles) {
    var normalizedEffects: EffectStyleData["effects"] = [];

    for (var i = 0; i < style.effects.length; i++) {
      var effect = style.effects[i];
      if (!effect.visible) continue;

      var entry: EffectStyleData["effects"][0] = {
        type: effect.type,
        radius: (effect as any).radius || 0,
      };

      if (effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW") {
        var shadow = effect as DropShadowEffect | InnerShadowEffect;
        entry.color = { r: shadow.color.r, g: shadow.color.g, b: shadow.color.b, a: shadow.color.a };
        entry.offset = { x: shadow.offset.x, y: shadow.offset.y };
        entry.spread = shadow.spread;
      }

      normalizedEffects.push(entry);
    }

    if (normalizedEffects.length > 0) {
      results.push({
        id: style.id,
        name: style.name,
        effects: normalizedEffects,
      });
    }
  }

  return results;
}
