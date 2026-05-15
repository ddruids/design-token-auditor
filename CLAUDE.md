# Design Token Auditor

Figma plugin that scans designs for raw values and recommends matching design tokens.

## Quick Reference
- **Build:** `pnpm build` (plugin IIFE + UI singlefile → `dist/`)
- **Test:** `pnpm test`
- **Dev:** `pnpm dev` (watch mode for both builds)
- **Plugin ID:** `1637104626132631359`
- **GitHub:** https://github.com/ddruids/design-token-auditor

## Architecture
Dual-runtime Figma plugin:
- `src/plugin/` — runs in Figma sandbox (no DOM, no `structuredClone`, ES2017 target)
- `src/ui/` — React iframe (no Figma API access)
- Communication via message bridge (`src/plugin/messaging.ts`)

## Build
Vite dual-build config (`vite.config.ts`):
- `pnpm build:plugin` — IIFE bundle → `dist/code.js`
- `pnpm build:ui` — React + vite-plugin-singlefile → `dist/ui.html`

## Figma Sandbox Constraints
- Must use async APIs: `getMainComponentAsync()`, `setFillStyleIdAsync()`, `setTextStyleIdAsync()`, `setEffectStyleIdAsync()`
- No `structuredClone` — use `JSON.parse(JSON.stringify())`
- No `??` or `?.` operators — Vite downcompiles via `target: "es2017"`
- Color variable binding: `figma.variables.setBoundVariableForPaint(paint, "color", variable)`
- Number variable binding: `node.setBoundVariable(propertyName, variable)`

## Key Directories
```
src/plugin/
  scan/detectors/    — color, typography, spacing, radius, effects
  inventory/         — variable + style loaders, token normalizer
  recommendations/   — value matcher, semantic scorer, confidence scorer, engine
  fixes/             — planner, preview, executor
  storage/           — clientStorage (settings), pluginData (ignored issues)
  types/             — shared type definitions
src/ui/
  screens/           — ScanSetup, ScanProgress, ResultsDashboard, FixPreview, ReportSummary
  store/             — Zustand stores (scanStore, settingsStore)
  components/        — IssueList, SeverityBadge, ConfidenceBadge, ColorSwatch, etc.
__tests__/           — Vitest unit tests for pure logic modules
```
