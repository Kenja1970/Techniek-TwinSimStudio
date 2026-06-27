# Techniek TwinSim Studio

Techniek TwinSim Studio is a local-first, browser-native discrete-event simulation (DES) and
digital-twin workbench for manufacturing lines, logistics constraints, and engineering production
queues. It runs entirely client-side (React + Vite), produces deterministic, seed-reproducible
results, and reports decision metrics with statistical confidence intervals.

The engine is validated against closed-form queueing theory: canonical M/M/1 systems reproduce
analytical utilization, work-in-process, and cycle time to within roughly 1%, and Little's Law
(L = λW) holds on the measured output.

## What It Does

- Runs seeded token-flow simulations through configurable objects, queues, connectors, seizable
  resource pools, materials, calendars, downtime, and quality loops.
- Provides a drag-and-drop Studio canvas with an adjustable time slider for scrubbing and replaying
  any run at variable speed.
- Reports throughput, WIP, time-integrated utilization/blocking/idle, bottlenecks, inventory
  pressure, rework, scrap, and cycle time.
- Runs replicated experiments and reports each metric as a mean with a two-sided Student-t
  confidence interval — executed on a Web Worker so the UI stays responsive.
- Compares the baseline with deterministic, non-mutating what-if probes (bottleneck capacity,
  material resilience, quality stability) using common random numbers.
- Exports scenario JSON and results as JSON/CSV.

## Engine Highlights

- **Binary-heap future-event set** with deterministic (time, event-class, insertion-sequence)
  ordering — O(log n) scheduling and reproducible tie-breaking.
- **`sfc32` PRNG** seeded via `splitmix32`, with independent labelled substreams per stochastic
  source (arrivals, service, quality, routing, downtime) for reproducibility and common-random-number
  variance reduction.
- **Distributions:** constant, uniform, triangular, normal, exponential, lognormal, Weibull,
  gamma/Erlang — for both processing and interarrival times.
- **Stochastic arrival processes** (e.g. Poisson via exponential interarrivals) alongside fixed-rate
  releases.
- **Seizable resources:** stations seize/release shared pools (operators, fixtures, inspectors) and
  wait when a pool is exhausted.
- **Time-integrated accounting:** utilization, blocking, idle, and downtime are integrated over time
  and sum to the observation window, with a configurable warm-up period excluded from statistics.
- **Replications + confidence intervals** with Student-t critical values, run off-thread via a
  Web Worker.

## Install And Run

```bash
npm install
npm run dev
```

Useful commands:

```bash
npm run build              # production build (Vite)
npm run preview            # preview the production build
npm run smoke              # engine regression/smoke checks
npm run validate:scenarios # schema-check the starter scenarios
npm run validate:engine    # M/M/1 + Little's Law analytical validation
npm run verify             # build + all checks
```

## Sample Scenarios

Open Demo Lab or Studio to load a preset (`/scenarios`):

- Simple Production Line
- Batch Production
- Job Shop Routing
- Multi-Line Manufacturing Cell
- Engineering Production Queue

## Editing A Scenario

Open Studio, drag smart objects from the Manufacturing, Logistics, or Engineering Work tabs, then
move objects on the canvas. Select an object or connector to edit properties. Use the Connect action
after selecting a source object to create a routed connector. Use the time slider beneath the canvas
to scrub, play, or replay the most recent run at adjustable speed.

Studio keyboard shortcuts:

- Space: run/pause
- R: reset
- S: export scenario JSON
- I: import scenario JSON
- Delete/Backspace: delete selected object or connector
- Ctrl/Cmd + D: duplicate selected object
- Ctrl/Cmd + Z: undo
- Ctrl/Cmd + Shift + Z: redo
- Ctrl/Cmd + E: export results
- Esc: clear selection

## Validation & Statistics

A single seeded run is one sample, not an answer. Use the **Replications & confidence intervals**
panel (Studio and Executive View) to run independent replications and obtain a mean plus a two-sided
confidence interval (90/95/99%) for each metric. The engine's correctness is checked in CI via
`npm run validate:engine`, which builds M/M/1 queues and compares measured utilization, WIP, and
cycle time against queueing theory, and verifies Little's Law on the output.

## Architecture Summary

- `/src/engine`: PRNG + substreams (`random.js`), binary-heap event queue (`eventQueue.js`),
  seizable resource pools (`resources.js`), the DES runtime (`simulationEngine.js`), the replicated
  experiment runner (`experiment.js`), and the Web Worker client (`simulationClient.js` +
  `simulation.worker.js`).
- `/src/components/canvas`: process-flow canvas, connectors, animated token markers.
- `/src/components/studio`: palette, toolbar, properties, inventory, bottleneck, timeline, time
  slider, and experiment panels.
- `/src/components/charts`: Recharts dashboards.
- `/scenarios`: editable starter scenario JSON.
- `/scripts`: smoke, scenario validation, and analytical engine validation.
- `/docs`, `/figma`, `/automation`, `/tests`: methodology notes and operating guidance.

## Scope & Limitations

- TwinSim Studio targets queueing, flow, capacity, and constraint analysis. It is not a
  finite-element, CFD, or kinematics tool, and it does not replace an engineer-of-record review.
- Confidence intervals quantify Monte Carlo (run-to-run) uncertainty; they do not account for
  model-specification error. Validate input distributions against real data before operational use.
- Resource calendars are intentionally simple (shift-pattern based); extend them for complex
  workforce rules.
- The included design assets are planning artifacts, not a runtime dependency.
