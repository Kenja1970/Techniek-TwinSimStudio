/**
 * Analytical validation harness.
 *
 * A simulation engine is only trustworthy if it reproduces results that have a
 * closed-form answer. This script builds canonical M/M/1 queues, runs replicated
 * experiments, and checks the engine's measured utilization, work-in-process,
 * and cycle time against exact queueing-theory values. It also verifies Little's
 * Law (L = lambda * W) holds on the measured output.
 *
 * Run with: node scripts/validate-engine.js
 */

import { runExperiment } from "../src/engine/experiment.js";

const failures = [];
const lines = [];

function record(message) {
  lines.push(message);
}

function check(condition, message) {
  if (!condition) failures.push(message);
}

/**
 * Build an M/M/1 scenario: Poisson arrivals (rate lambda), one exponential
 * server (rate mu), infinite buffer, no quality loss, no downtime, no calendar
 * gating. Time unit = minutes; rates expressed per minute.
 */
function buildMM1({ lambda, mu, runDuration, warmup }) {
  return {
    schemaVersion: "0.1.0",
    id: `mm1-${lambda}-${mu}`,
    scenarioName: `M/M/1 (rho=${(lambda / mu).toFixed(2)})`,
    scenarioType: "validation",
    objects: [
      { id: "src", type: "source", label: "Arrivals", x: 0, y: 0, properties: { capacity: 1, calendarId: "always" } },
      {
        id: "server",
        type: "processor",
        label: "Server",
        x: 100,
        y: 0,
        properties: {
          capacity: 1,
          calendarId: "always",
          processTime: { distribution: "exponential", mean: 1 / mu }
        }
      },
      { id: "sink", type: "finishedGoods", label: "Departures", x: 200, y: 0, properties: { calendarId: "always" } }
    ],
    connectors: [
      { id: "c1", from: "src", to: "server", type: "production", priority: 1, probability: 1, condition: "any" },
      { id: "c2", from: "server", to: "sink", type: "production", priority: 1, probability: 1, condition: "any" }
    ],
    materials: [],
    resources: [],
    tokenTypes: [
      {
        id: "job",
        label: "Job",
        sourceId: "src",
        firstArrival: 0,
        arrivalDistribution: { distribution: "exponential", mean: 1 / lambda },
        arrivalInterval: 1 / lambda,
        maxTokens: 10_000_000,
        priority: 3
      }
    ],
    calendars: [
      { id: "always", label: "24/7", shiftLength: 10_000_000, shiftsPerDay: 1, workingDays: [1, 2, 3, 4, 5, 6, 7] }
    ],
    simulation: {
      timeUnit: "minutes",
      shiftLength: 10_000_000,
      shiftsPerDay: 1,
      workingDays: [1, 2, 3, 4, 5, 6, 7],
      runDuration,
      warmupPeriod: warmup,
      reportingPeriod: 1000,
      seed: 20260601,
      priorityRule: "FIFO"
    }
  };
}

function analyticalMM1(lambda, mu) {
  const rho = lambda / mu;
  return {
    rho,
    L: rho / (1 - rho), // mean number in system
    W: 1 / (mu - lambda), // mean time in system
    Lq: (rho * rho) / (1 - rho),
    Wq: rho / (mu - lambda)
  };
}

function relErr(measured, theory) {
  return theory === 0 ? Math.abs(measured) : Math.abs(measured - theory) / Math.abs(theory);
}

function validateCase({ lambda, mu, tol }) {
  const theory = analyticalMM1(lambda, mu);
  const scenario = buildMM1({ lambda, mu, runDuration: 120_000, warmup: 10_000 });
  const experiment = runExperiment(scenario, {
    replications: 8,
    confidence: 0.95,
    eventLimit: 50_000_000
  });

  const util = experiment.summaries.find((s) => s.id === "bottleneckUtil").mean / 100;
  const wip = experiment.summaries.find((s) => s.id === "wip").mean;
  const cycle = experiment.summaries.find((s) => s.id === "cycleTime").mean;
  const littleErr = experiment.littleLaw.mean / 100;

  record(`\nM/M/1  lambda=${lambda}  mu=${mu}  rho=${theory.rho.toFixed(2)}  (8 replications)`);
  record(`  utilization   measured ${util.toFixed(3)}   theory ${theory.rho.toFixed(3)}   relErr ${(relErr(util, theory.rho) * 100).toFixed(1)}%`);
  record(`  WIP (L)       measured ${wip.toFixed(3)}   theory ${theory.L.toFixed(3)}   relErr ${(relErr(wip, theory.L) * 100).toFixed(1)}%`);
  record(`  cycle (W)     measured ${cycle.toFixed(3)}   theory ${theory.W.toFixed(3)}   relErr ${(relErr(cycle, theory.W) * 100).toFixed(1)}%`);
  record(`  Little's Law  mean |L - lambda*W| / L = ${(littleErr * 100).toFixed(2)}%`);

  check(!experiment.eventLimitHit, `rho=${theory.rho}: an event cap was hit (raise eventLimit)`);
  check(relErr(util, theory.rho) < 0.05, `rho=${theory.rho}: utilization off by >5% (measured ${util.toFixed(3)} vs ${theory.rho.toFixed(3)})`);
  check(relErr(wip, theory.L) < tol, `rho=${theory.rho}: WIP/L off by >${(tol * 100).toFixed(0)}% (measured ${wip.toFixed(3)} vs ${theory.L.toFixed(3)})`);
  check(relErr(cycle, theory.W) < tol, `rho=${theory.rho}: cycle/W off by >${(tol * 100).toFixed(0)}% (measured ${cycle.toFixed(3)} vs ${theory.W.toFixed(3)})`);
  check(littleErr < 0.05, `rho=${theory.rho}: Little's Law error >5% (${(littleErr * 100).toFixed(2)}%)`);
}

record("Analytical validation: M/M/1 queues vs queueing theory + Little's Law");

validateCase({ lambda: 0.5, mu: 1.0, tol: 0.12 });
validateCase({ lambda: 0.7, mu: 1.0, tol: 0.15 });

console.log(lines.join("\n"));

if (failures.length) {
  console.error(`\nEngine validation FAILED:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}

console.log("\nEngine validation PASSED: M/M/1 utilization, WIP, cycle time, and Little's Law within tolerance.");
