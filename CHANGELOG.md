# Changelog

## 0.1.0 - 2026-06-14

- Created the initial Techniek TwinSim Studio prototype.
- Added React/Vite app shell with Home, Start Here, Demo Lab, Studio, Executive View, Use Cases, and About pages.
- Added drag-and-drop Studio canvas with smart object tabs, object movement, selection, editable properties, editable connectors, undo/redo, keyboard shortcuts, JSON import/export, and result export.
- Added lightweight seeded DES engine with token flow, distributions, batch behavior, materials, reorders, calendars, downtime, quality failure, rework, scrap, metrics, and timeline output.
- Added five starter scenario presets.
- Added Recharts dashboards, inventory panel, bottleneck suggestions, executive interpretation, and starter timeline/Gantt view.
- Added docs, Figma planning files, tests, validation scripts, smoke script, and automation guidance.

## Unreleased

- Added the standard GitHub/Cloudflare public release cycle and `/tools/twinsim-studio/` deployment artifact.
- Verified the canonical public route at `https://techniek-site.pages.dev/tools/twinsim-studio/` and documented the separate custom-domain deployment.
- Corrected nightly maturity counting so non-nightly success entries cannot advance the staged refinement schedule.
- Removed the obsolete self-referencing dependency created during workspace relocation.
- Added Techniek Project Site integration under `tools/techniek-twinsim-studio` with relative Vite assets and git-scoped nightly automation.
- Added a guarded 2:00 AM Windows/Codex nightly automation runner.
- Added current DES use-case and UX/UI research requirements with source logging.
- Added staged refinement pacing so early runs stabilize the prototype before deeper product polish.
- Added automatic Node bootstrap, clean-tree protection, dependency-change protection, verification, local commit, and optional origin push.
- Added Vite JSX configuration required for the React preview.
- Fixed rework counting so the metric only increments when a failed token actually enters a rework connector.
- Strengthened the smoke check with repeatability, material-delay, metric-range, timeline, and no-route rework regression assertions.
- Added probability input guardrails across the Studio property editor, scenario validation, and runtime random draws.
- Added run-completeness reporting for processed events and event-cap truncation across the engine, Studio status strip, executive interpretation, documentation, and smoke checks.
- Added deterministic Executive View what-if probes for bottleneck capacity, material resilience, and quality stability, with smoke coverage that protects baseline scenarios from mutation.
- Added Executive View seed robustness ranges across five replicated runs, actual runtime seed reporting, and smoke coverage for non-mutating uncertainty evidence.
