import type { ScanOptions, ScanResult, ComponentUsageSummary } from "../types/scan";
import type { Issue } from "../types/issue";
import type { Recommendation } from "../types/recommendation";
import { resolveScope } from "./scopeResolver";
import { traverseNodes } from "./traversalEngine";
import { detectColorIssues } from "./detectors/colorDetector";
import { detectTypographyIssues } from "./detectors/typographyDetector";
import { detectSpacingIssues } from "./detectors/spacingDetector";
import { detectRadiusIssues } from "./detectors/radiusDetector";
import { detectEffectIssues } from "./detectors/effectDetector";
import { buildTokenInventory } from "../inventory/tokenNormalizer";
import { loadVariableCollections } from "../inventory/variableLoader";
import { loadPaintStyles, loadTextStyles, loadEffectStyles } from "../inventory/styleLoader";
import { generateRecommendations } from "../recommendations/recommendationEngine";
import { countComponentUsage } from "../components/usageCounter";
import { sendToUI } from "../messaging";
import { isScanCancelled } from "../controller";
import { getFileIgnoredFingerprints } from "../storage/pluginData";

const PROGRESS_INTERVAL = 50;

export async function runScan(
  scopeType: "selection" | "page",
  options: ScanOptions
): Promise<ScanResult> {
  const scope = resolveScope(scopeType);
  sendToUI({ type: "SCAN_STARTED", scope });

  const { colors: colorVars, numbers: numberVars } = await loadVariableCollections();
  const paintStyles = await loadPaintStyles();
  const textStyles = await loadTextStyles();
  const effectStyles = await loadEffectStyles();
  const inventory = buildTokenInventory(colorVars, numberVars, paintStyles, textStyles, effectStyles);

  const ignoredFingerprints = new Set(getFileIgnoredFingerprints());

  const cancelled = { value: false };
  const issues: Issue[] = [];
  const allNodes: SceneNode[] = [];
  let scannedCount = 0;
  let currentCategory = "";

  const traversal = traverseNodes(scope.rootNodeIds, options, cancelled);

  let iterResult = await traversal.next();
  while (!iterResult.done) {
    if (isScanCancelled()) {
      cancelled.value = true;
      break;
    }

    const { node } = iterResult.value;
    allNodes.push(node);

    if (options.enabledChecks.includes("color")) {
      currentCategory = "color";
      const colorIssues = await detectColorIssues(node);
      issues.push(...colorIssues);
    }

    if (options.enabledChecks.includes("typography")) {
      currentCategory = "typography";
      const typoIssues = await detectTypographyIssues(node);
      issues.push(...typoIssues);
    }

    if (options.enabledChecks.includes("spacing")) {
      currentCategory = "spacing";
      const spacingIssues = await detectSpacingIssues(node);
      issues.push(...spacingIssues);
    }

    if (options.enabledChecks.includes("radius")) {
      currentCategory = "radius";
      const radiusIssues = await detectRadiusIssues(node);
      issues.push(...radiusIssues);
    }

    if (options.enabledChecks.includes("effects")) {
      currentCategory = "effects";
      const effectIssues = await detectEffectIssues(node);
      issues.push(...effectIssues);
    }

    scannedCount++;
    if (scannedCount % PROGRESS_INTERVAL === 0) {
      sendToUI({
        type: "SCAN_PROGRESS",
        scanned: scannedCount,
        found: issues.length,
        currentCategory,
      });
    }

    iterResult = await traversal.next();
  }

  const traversalState = iterResult.done ? iterResult.value : { scanned: scannedCount, skipped: [] };

  const filteredIssues = issues.filter(
    (i) => !ignoredFingerprints.has(i.fingerprint)
  );

  const recommendations: Recommendation[] = [];
  for (const issue of filteredIssues) {
    if (issue.type === "raw-color" || issue.type === "raw-spacing" || issue.type === "raw-radius" || issue.type === "raw-typography" || issue.type === "raw-effect") {
      const recs = generateRecommendations(issue, inventory);
      for (const rec of recs) {
        issue.recommendationIds.push(rec.id);
      }
      recommendations.push(...recs);
    }
  }

  const componentUsage = await countComponentUsage(allNodes, filteredIssues);

  const fixableIssues = filteredIssues.filter((i) => i.recommendationIds.length > 0).length;
  const criticalIssues = filteredIssues.filter((i) => i.severity === "critical").length;

  return {
    scanId: `scan-${Date.now()}`,
    scope,
    summary: {
      nodesScanned: scannedCount,
      nodesSkipped: traversalState.skipped.length,
      issuesFound: filteredIssues.length,
      fixableIssues,
      criticalIssues,
      durationMs: Date.now() - scope.startedAt,
    },
    issues: filteredIssues,
    recommendations,
    componentUsage,
    skippedNodes: traversalState.skipped,
  };
}
