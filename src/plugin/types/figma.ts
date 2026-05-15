export type NormalizedRGBA = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export function rgbaToHex(c: NormalizedRGBA): string {
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  const hex = `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  if (c.a < 1) {
    const a = Math.round(c.a * 255);
    return `${hex}${a.toString(16).padStart(2, "0")}`;
  }
  return hex;
}

export function hexToRgba(hex: string): NormalizedRGBA {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

export function rgbaEqual(
  a: NormalizedRGBA,
  b: NormalizedRGBA,
  tolerance = 0.004
): boolean {
  return (
    Math.abs(a.r - b.r) <= tolerance &&
    Math.abs(a.g - b.g) <= tolerance &&
    Math.abs(a.b - b.b) <= tolerance &&
    Math.abs(a.a - b.a) <= tolerance
  );
}

export function hasChildren(
  node: SceneNode
): node is SceneNode & { children: readonly SceneNode[] } {
  return "children" in node;
}

export function hasFills(
  node: SceneNode
): node is SceneNode & { fills: readonly Paint[] | typeof figma.mixed } {
  return "fills" in node;
}

export function hasStrokes(
  node: SceneNode
): node is SceneNode & { strokes: readonly Paint[] } {
  return "strokes" in node;
}

export function isTextNode(node: SceneNode): node is TextNode {
  return node.type === "TEXT";
}

export function isComponentNode(node: SceneNode): node is ComponentNode {
  return node.type === "COMPONENT";
}

export function isComponentSetNode(
  node: SceneNode
): node is ComponentSetNode {
  return node.type === "COMPONENT_SET";
}

export function isInstanceNode(node: SceneNode): node is InstanceNode {
  return node.type === "INSTANCE";
}
