# Daily Log

## 2026-06-14

Initial prototype scaffolded:

- React/Vite app structure.
- Lightweight DES engine.
- Scenario preset library.
- Studio canvas and editor controls.
- Dashboard, inventory, bottleneck, and timeline panels.
- Documentation, Figma planning files, tests, scripts, and automation guidance.

Checks intended:

- `npm run build`
- `npm run validate:scenarios`
- `npm run smoke`

Verification performed:

- PowerShell JSON parse checks passed for `package.json` and all scenario presets.
- PowerShell scenario reference checks passed for all object, connector, and token source references.
- `git diff --check` passed.

Blocked verification:

- `npm install`, `npm run build`, `npm run validate:scenarios`, and `npm run smoke` could not run because `npm` is not installed or not available on PATH.
- The only `node.exe` discovered on PATH is bundled inside the Codex Windows app package and returns `Access is denied`, even when retried outside the sandbox.

## Automation Setup - 2026-06-20

- Added a guarded Windows nightly runner for 2:00 AM America/New_York.
- Added current DES/use-case and UX/UI web research to every refinement pass.
- Added a progressive maturity model so the first three successful runs stay small and stabilization-focused.
- Added local Node 22 LTS bootstrap for machines without npm on PATH.
- Added clean-tree, main-branch, dependency-change, build, validation, smoke, and diff safeguards before automatic commit/push.
- The first scheduled refinement is expected to run at 2:00 AM on 2026-06-21.
- Registered the Windows Task Scheduler task `Techniek TwinSim Nightly Refinement`; it is ready, network-aware, start-when-available, and wake-enabled where supported.
- Test-run repair: enabled execution on battery and corrected optional Git-origin detection for repositories that have no remote yet.
- Test-run repair: prevented runner log output from contaminating the resolved npm executable path during local Node bootstrap.
- Test-run repair: changed dependency preparation from destructive `npm ci` to preview-safe `npm install` and preserved full native-command stderr for diagnostics.
- Test-run repair: corrected Codex CLI option ordering so live web search is enabled before the non-interactive `exec` subcommand.
- Test-run repair: moved unattended sandbox and approval policy options to the global Codex CLI position required by the installed version.
- Test-run repair: made Codex stderr informational unless the process itself returns a failing exit code.
- Test-run repair: switched scheduled Codex execution to the Windows-compatible `danger-full-access` mode and added rejection of an explicit final `Status: FAILED`.

## Nightly Refinement - 2026-06-20

- Maturity stage and run: Stage 1 - Observe and stabilize; successful-run number 1.
- Research reviewed and citations added: NIST Digital Twins for Advanced Manufacturing; NIST digital twin use-case scenarios based on ISO 23247; NIST industrial V&V/UQ summary; National Academies VVUQ decision-support guidance; Nielsen Norman Group usability heuristics; W3C WCAG 2 overview and quick reference. Added interpreted entries to `/docs/research-log.md`.
- Changes made: fixed `reworkCount` so it increments only when a failed token actually enters a rework connector; expanded `npm run smoke` with repeatability, metric-range, timeline, material-delay, and no-route rework regression assertions; documented the realized-route metric assumption in `/docs/science-notes.md`; updated `CHANGELOG.md`.
- Checks and results: `npm run build` passed with the existing Vite large-chunk warning; `npm run validate:scenarios` passed for 5 scenarios; `npm run smoke` passed with the strengthened regression checks.
- Remaining risk or recommended next step: the app bundle still exceeds Vite's default 500 kB chunk warning; defer code-splitting until a later maturity stage unless the warning becomes a functional problem.
- Status: SUCCESS

## Nightly Refinement - 2026-06-21

- Maturity stage and run: Stage 1 - Observe and stabilize; successful-run number 2.
- Research reviewed and citations added: NIST credibility considerations for manufacturing digital twins; 2025 npj Digital Medicine DES-backed health digital twin workflow paper; W3C WCAG 2.2; USWDS validation component guidance. Added interpreted entries to `/docs/research-log.md`.
- Changes made: added bounded probability guardrails across runtime random draws, Studio numeric property inputs, preset scenario validation, smoke regression coverage, `CHANGELOG.md`, and `/docs/science-notes.md`.
- Checks and results: baseline `npm run build`, `npm run validate:scenarios`, and `npm run smoke` passed before changes; final `npm run build` passed with the existing Vite large-chunk warning; final `npm run validate:scenarios` passed for 5 scenarios; final `npm run smoke` passed with repeatability, probability-bounds, material-delay, and no-route rework regression checks.
- UI verification: the in-app Browser surface was unavailable, and Playwright's bundled browser was not installed, so verification used the system Chrome channel through local Playwright against `http://127.0.0.1:5174/`. Desktop Studio probability fields clamped object and connector values to `0..1`; mobile width 390 px had no horizontal overflow and controls stayed within the properties panel.
- Remaining risk or recommended next step: connector probabilities are now individually bounded but still not normalized across outgoing route sets; later schema work should make weighted routing and fallback semantics explicit. The Vite bundle-size warning remains unchanged.
- Status: SUCCESS

## Public Release Verification - 2026-06-21

- Reconfirmed current DES/digital-twin and UX direction against NIST, Siemens, and W3C sources; interpreted notes were added to `/docs/research-log.md`.
- Added a reproducible source-to-public build that publishes `dist` to `/tools/twinsim-studio`, plus repository CI that rejects an out-of-sync public artifact.
- Removed the obsolete self-referencing local dependency left by the workspace move and regenerated the npm lockfile.
- Verification: `npm run verify` passed; 5 scenario presets validated; smoke checks passed for repeatability, probability bounds, material delay, and realized rework metrics.
- Browser verification: production preview loaded without console errors; Studio run, reset, timeline, inventory, and bottleneck workflows responded; desktop and 390 px mobile layouts remained usable.
- Remaining polish targets: replace the mobile navigation's visible horizontal scrollbar with a more intentional compact navigation pattern; evaluate a controlled Recharts 3 migration because npm now marks the installed Recharts 2.x branch inactive; address the existing Vite large-bundle warning when maturity permits code splitting.
- Deployment verification: GitHub CI and Cloudflare Pages passed on `main`; the live application returned the correct TwinSim HTML and JavaScript at `https://techniek-site.pages.dev/tools/twinsim-studio/`. The `www.techniekengineering.com` hostname still serves a separate older deployment and is not yet the canonical TwinSim route.
- Status: SUCCESS

## Nightly Refinement - 2026-06-21 Run 3

- Maturity stage and run: Stage 1 - Observe and stabilize; successful-run number 3.
- Research reviewed and citations added: NIST Digital Twins for Advanced Manufacturing; NIST's 2025 digital-twin stakeholder workshop update; WSC 2025 proceedings; Nielsen Norman Group visibility-of-system-status guidance; W3C WCAG 2.2 status-message understanding guidance. Added interpreted entries to `/docs/research-log.md`.
- Changes made: added simulation run-completeness fields (`processedEvents`, `eventLimit`, `eventLimitHit`), guarded executive and bottleneck interpretation when an event cap is hit, surfaced event count/event-cap status in the Studio status strip with polite live-region semantics, added smoke coverage for event-limit reporting, documented the science assumption, and fixed favicon/header logo paths for nested static deployment.
- Checks and results: baseline `npm run build`, `npm run validate:scenarios`, and `npm run smoke` passed before changes; final `npm run build` passed with the existing Vite large-chunk warning; final `npm run validate:scenarios` passed for 5 scenarios; final `npm run smoke` passed with repeatability, probability-bounds, material-delay, no-route rework, and event-limit reporting checks.
- UI verification: the in-app Browser surface was unavailable, so verification used the system Chrome channel through local Playwright against `http://127.0.0.1:5174/`. Desktop and 390 px mobile Studio views showed the event-count status, retained `aria-live="polite"`, had no horizontal overflow, and produced no console errors or failed requests after the favicon/header asset-path fix.
- Remaining risk or recommended next step: the Vite bundle-size warning remains unchanged. Event-limit visibility now prevents silent partial results, but the cap is still an internal option rather than a user-configurable run setting.
- Status: SUCCESS

## Nightly Refinement - 2026-06-22 Run 4

- Maturity stage and run: Stage 2 - Strengthen the product; successful-run number 4.
- Research reviewed and citations added: NIST Digital Twins for Advanced Manufacturing; WSC 2025 "The Present and Evolution of Twinning"; Frontiers in Communication 2025 systematic review on data visualization in AI-assisted decision-making; Nielsen Norman Group dashboard guidance. Added interpreted entries to `/docs/research-log.md`.
- Changes made: added deterministic Executive View what-if probes for bottleneck capacity, material resilience, and quality stability; kept probes as cloned same-seed alternatives that do not mutate the active scenario; suppressed comparisons for incomplete event-capped baselines; added smoke coverage and documentation for the comparison guardrail.
- Checks and results: baseline `npm run build`, `npm run validate:scenarios`, and `npm run smoke` passed before changes; final `npm run build` passed with the existing Vite large-chunk warning; final `npm run validate:scenarios` passed for 5 scenarios; final `npm run smoke` passed with executive what-if comparison regression coverage.
- UI verification: the in-app Browser surface was unavailable, so verification used local Playwright against `http://127.0.0.1:5174/`. Desktop 1440 px and mobile 390 px Executive View showed 3 probe cards, no horizontal overflow, no clipped probe text, no console errors, and no failed requests.
- Remaining risk or recommended next step: what-if probes are deterministic sensitivity checks, not Monte Carlo confidence ranges. A later Stage 2 pass should add user-controlled event cap/run settings or a saved comparison workflow before presenting stronger scenario recommendations.
- Status: SUCCESS

## Nightly Refinement - 2026-06-23 Run 5

- Maturity stage and run: Stage 2 - Strengthen the product; successful-run number 5.
- Research reviewed and citations added: WSC 2025 "Monte Carlo Digital Twin Worldview: A Proposal"; University of Illinois output-analysis material for DES replications; USWDS data-visualization accessibility guidance; NIST digital-twin credibility guidance. Added interpreted entries to `/docs/research-log.md`.
- Changes made: added Executive View seed robustness ranges across five replicated runs; kept the active scenario unchanged while varying only runtime seeds; reported the actual runtime seed in simulation metrics; documented that the range is pilot robustness evidence, not a confidence interval; expanded smoke and test documentation.
- Checks and results: baseline `npm run build`, `npm run validate:scenarios`, and `npm run smoke` passed before changes; final `npm run build` passed with the existing Vite large-chunk warning; final `npm run validate:scenarios` passed for 5 scenarios; final `npm run smoke` passed with seed robustness regression coverage.
- UI verification: the in-app Browser surface was unavailable, so verification used headless Chrome DevTools Protocol against `http://127.0.0.1:5174/`. Desktop 1440 px and mobile 390 px Executive View showed 4 robustness cards and 3 what-if cards, included the confidence-interval caveat and sampled seed list, had no document-level horizontal overflow, no console errors, and no failed requests. A scrolled mobile capture verified the stacked robustness cards did not overlap the following what-if section.
- Remaining risk or recommended next step: five replications are a lightweight robustness screen, not formal Monte Carlo confidence ranges. A later Stage 2 pass should add user-controlled replication count or a saved comparison workflow before stronger recommendations.
- Status: SUCCESS
