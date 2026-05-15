const IGNORED_KEY = "tokenAuditor:ignored";

export function getIgnoredFingerprints(node: BaseNode): string[] {
  try {
    const data = node.getPluginData(IGNORED_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function setIgnoredFingerprints(
  node: BaseNode,
  fingerprints: string[]
): void {
  node.setPluginData(IGNORED_KEY, JSON.stringify(fingerprints));
}

export function addIgnoredFingerprint(
  node: BaseNode,
  fingerprint: string
): void {
  const current = getIgnoredFingerprints(node);
  if (!current.includes(fingerprint)) {
    current.push(fingerprint);
    setIgnoredFingerprints(node, current);
  }
}

export function getFileIgnoredFingerprints(): string[] {
  return getIgnoredFingerprints(figma.root);
}

export function addFileIgnoredFingerprint(fingerprint: string): void {
  addIgnoredFingerprint(figma.root, fingerprint);
}
