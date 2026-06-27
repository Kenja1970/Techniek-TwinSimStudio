import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chance, clampProbability } from "../src/engine/random.js";
import { runSimulation } from "../src/engine/simulationEngine.js";
import {
  buildExecutiveWhatIfComparisons,
  buildSeedRobustnessSummary,
  createExecutiveWhatIfProbes
} from "../src/utils/whatIf.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const scenarioPath = path.resolve(__dirname, "../scenarios/simple-production-line.json");
const scenario = JSON.parse(fs.readFileSync(scenarioPath, "utf8"));

const result = runSimulation(scenario);
const repeat = runSimulation(scenario);

const failures = [];
function check(condition, message) {
  if (!condition) failures.push(message);
}

function clone(value) {
  return structuredClone(value);
}

function comparableSummary(simulationResult) {
  return {
    throughput: simulationResult.metrics.throughput,
    scrapCount: simulationResult.metrics.scrapCount,
    reworkCount: simulationResult.metrics.reworkCount,
    stockoutCount: simulationResult.metrics.stockoutCount,
    materialDelayTime: simulationResult.metrics.materialDelayTime,
    processedEvents: simulationResult.metrics.processedEvents,
    eventLimitHit: simulationResult.metrics.eventLimitHit,
    averageCycleTime: Number(simulationResult.metrics.averageCycleTime.toFixed(6)),
    bottleneckId: simulationResult.metrics.bottleneck?.id,
    stationMetrics: simulationResult.metrics.stationMetrics.map((station) => ({
      id: station.id,
      completed: station.completed,
      failures: station.failures,
      batches: station.batches,
      maxQueue: station.maxQueue,
      utilization: Number(station.utilization.toFixed(6))
    }))
  };
}

function makeLowInventoryScenario(sourceScenario) {
  const variant = clone(sourceScenario);
  variant.materials = variant.materials.map((material) => ({ ...material, startingInventory: 0 }));
  return variant;
}

function makeNoRouteReworkScenario(sourceScenario) {
  const variant = clone(sourceScenario);
  variant.objects = variant.objects.map((object) => {
    if (object.id === "machine-a") {
      return {
        ...object,
        properties: {
          ...object.properties,
          failureProbability: 1,
          scrapProbability: 0,
          reworkProbability: 1,
          downtime: { randomEnabled: false, scheduled: [] }
        }
      };
    }
    if (object.id === "inspect-a") {
      return {
        ...object,
        properties: {
          ...object.properties,
          failureProbability: 0,
          scrapProbability: 0,
          reworkProbability: 0
        }
      };
    }
    return object;
  });
  return variant;
}

check(Boolean(result.metrics), "missing metrics");
check(result.metrics.tokenCount > 0, "no tokens were created");
check(Array.isArray(result.metrics.stationMetrics) && result.metrics.stationMetrics.length > 0, "station metrics missing");
check(Array.isArray(result.metrics.timeline), "timeline missing");
check(Boolean(result.metrics.bottleneck), "bottleneck missing");
check(result.metrics.throughput > 0, "baseline produced no throughput");
check(result.metrics.averageCycleTime >= 0, "average cycle time is negative");
check(result.metrics.processedEvents > 0, "processed event count was not recorded");
check(result.metrics.eventLimit === 5000, "default event limit was not recorded");
check(result.metrics.eventLimitHit === false, "baseline unexpectedly hit the event limit");

for (const segment of result.metrics.timeline || []) {
  check(Number.isFinite(segment.start), `timeline segment ${segment.tokenId} has non-finite start`);
  check(Number.isFinite(segment.end), `timeline segment ${segment.tokenId} has non-finite end`);
  check(segment.end >= segment.start, `timeline segment ${segment.tokenId} ends before it starts`);
}

for (const station of result.metrics.stationMetrics || []) {
  check(Number.isFinite(station.utilization), `${station.label} utilization is not finite`);
  check(station.utilization >= 0 && station.utilization <= 1, `${station.label} utilization outside 0..1`);
  check(station.maxQueue >= 0, `${station.label} max queue is negative`);
}

check(
  JSON.stringify(comparableSummary(result)) === JSON.stringify(comparableSummary(repeat)),
  "same seed did not reproduce comparable results"
);
check(clampProbability(1.4) === 1, "probability clamp did not cap values above 1");
check(clampProbability(-0.2) === 0, "probability clamp did not floor values below 0");
check(chance(1.4, { next: () => 0.999 }), "probability chance did not treat values above 1 as 1");
check(!chance(-0.2, { next: () => 0 }), "probability chance did not treat negative values as 0");

const alternateSeedResult = runSimulation(scenario, { settings: { seed: 22222 } });
check(alternateSeedResult.settings.seed === 22222, "custom settings seed was not applied");
check(alternateSeedResult.metrics.seed === 22222, "metrics did not report the actual settings seed");

const lowInventoryResult = runSimulation(makeLowInventoryScenario(scenario));
check(
  lowInventoryResult.metrics.stockoutCount > result.metrics.stockoutCount,
  "low inventory variant did not increase stockout count"
);
check(lowInventoryResult.metrics.materialDelayTime > 0, "low inventory variant did not record material delay");

const noRouteReworkResult = runSimulation(makeNoRouteReworkScenario(scenario));
const machineMetrics = noRouteReworkResult.metrics.stationMetrics.find((station) => station.id === "machine-a");
check(machineMetrics?.failures > 0, "no-route rework variant did not create machine failures");
check(
  noRouteReworkResult.metrics.reworkCount === 0,
  "rework count increased even though no rework connector was available"
);

const cappedResult = runSimulation(scenario, { eventLimit: 2 });
check(cappedResult.metrics.eventLimit === 2, "custom event limit was not recorded");
check(cappedResult.metrics.processedEvents === 2, "capped run did not stop at the requested event limit");
check(cappedResult.metrics.eventLimitHit === true, "capped run did not report the event limit hit");

const beforeWhatIf = JSON.stringify(scenario);
const robustness = buildSeedRobustnessSummary(scenario, result);
const probes = createExecutiveWhatIfProbes(scenario, result);
const comparisons = buildExecutiveWhatIfComparisons(scenario, result);
check(JSON.stringify(scenario) === beforeWhatIf, "executive analysis mutated the baseline scenario");
check(robustness?.replicationCount === 5, "seed robustness summary did not create five replications");
check(robustness?.seeds?.[0] === result.metrics.seed, "seed robustness summary did not start with the baseline seed");
check(robustness?.eventLimitHit === false, "seed robustness summary unexpectedly hit the event limit");
check(robustness?.metricSummaries?.length >= 4, "seed robustness summary did not include core metrics");
for (const metric of robustness?.metricSummaries || []) {
  check(Number.isFinite(metric.mean), `${metric.id} robustness mean is not finite`);
  check(Number.isFinite(metric.min), `${metric.id} robustness minimum is not finite`);
  check(Number.isFinite(metric.max), `${metric.id} robustness maximum is not finite`);
  check(metric.max >= metric.min, `${metric.id} robustness range is inverted`);
}
check(probes.length >= 2, "what-if probes were not created for the baseline scenario");
check(
  comparisons.length === probes.length,
  "what-if comparison count did not match the generated probe count"
);
check(
  comparisons.some((item) => item.id === "bottleneck-capacity"),
  "what-if comparison did not include the bottleneck capacity probe"
);
for (const item of comparisons) {
  check(item.result.metrics.seed === result.metrics.seed, `${item.id} changed the simulation seed`);
  check(item.result.runDuration === result.runDuration, `${item.id} changed the run horizon`);
  check(item.result.metrics.eventLimitHit === false, `${item.id} unexpectedly hit the event limit`);
  check(Number.isFinite(item.comparison.throughputDelta), `${item.id} missing finite throughput delta`);
  check(Number.isFinite(item.comparison.cycleTimeDelta), `${item.id} missing finite cycle-time delta`);
}
check(
  buildExecutiveWhatIfComparisons(scenario, cappedResult).length === 0,
  "what-if comparisons were produced from an incomplete capped baseline"
);
check(
  buildSeedRobustnessSummary(scenario, cappedResult) === null,
  "seed robustness summary was produced from an incomplete capped baseline"
);

if (failures.length) {
  console.error(`Smoke check failed:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}

console.log(`Smoke check passed for ${result.scenarioName}.`);
console.log(`Throughput: ${result.metrics.throughput}`);
console.log(`Bottleneck: ${result.metrics.bottleneck.label}`);
console.log(`Regression checks: repeatability, probability bounds, material delay, no-route rework metrics, event-limit reporting, executive what-if comparisons, and seed robustness ranges.`);
