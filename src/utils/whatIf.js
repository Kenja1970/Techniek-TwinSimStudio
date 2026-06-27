import { clampProbability } from "../engine/random.js";
import { runSimulation } from "../engine/simulationEngine.js";

const DEFAULT_REPLICATION_COUNT = 5;
const REPLICATION_SEED_STEP = 9973;

function clone(value) {
  return structuredClone(value);
}

function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function roundTo(value, places = 2) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function positiveInteger(value, fallback) {
  const number = Math.trunc(asNumber(value, fallback));
  return number > 0 ? number : fallback;
}

function replicationSeeds(seed, count) {
  const baseSeed = positiveInteger(seed, 12345);
  return Array.from({ length: count }, (_, index) => baseSeed + index * REPLICATION_SEED_STEP);
}

function effectiveCapacity(object) {
  return Math.max(1, asNumber(object?.properties?.capacity ?? object?.properties?.operators, 1));
}

function addBottleneckCapacityProbe(scenario, baselineResult, probes) {
  const bottleneckId = baselineResult?.metrics?.bottleneck?.id;
  const bottleneck = scenario.objects?.find((object) => object.id === bottleneckId);
  if (!bottleneck) return;

  const currentCapacity = effectiveCapacity(bottleneck);
  const variant = clone(scenario);
  variant.scenarioName = `${scenario.scenarioName} - Bottleneck capacity probe`;
  variant.objects = variant.objects.map((object) => {
    if (object.id !== bottleneckId) return object;
    const properties = { ...(object.properties || {}) };
    if (Object.prototype.hasOwnProperty.call(properties, "operators") && !Object.prototype.hasOwnProperty.call(properties, "capacity")) {
      properties.operators = currentCapacity + 1;
    } else {
      properties.capacity = currentCapacity + 1;
    }
    return { ...object, properties };
  });

  probes.push({
    id: "bottleneck-capacity",
    label: "Relieve likely constraint",
    assumption: `Add one effective capacity slot at ${bottleneck.label}.`,
    variant
  });
}

function addMaterialResilienceProbe(scenario, probes) {
  if (!scenario.materials?.length) return;

  const variant = clone(scenario);
  variant.scenarioName = `${scenario.scenarioName} - Material resilience probe`;
  variant.materials = variant.materials.map((material) => {
    const startingInventory = asNumber(material.startingInventory, 0);
    const reorderQuantity = asNumber(material.reorderQuantity, 0);
    const supplierLeadTime = asNumber(material.supplierLeadTime, 0);
    return {
      ...material,
      startingInventory: roundTo(startingInventory + reorderQuantity * 0.2),
      reorderQuantity: roundTo(reorderQuantity * 1.2),
      supplierLeadTime: supplierLeadTime > 0 ? roundTo(Math.max(1, supplierLeadTime * 0.8)) : supplierLeadTime
    };
  });

  probes.push({
    id: "material-resilience",
    label: "Harden material supply",
    assumption: "Increase starting buffers and reorder quantity by 20%; reduce supplier lead time by 20%.",
    variant
  });
}

function addQualityStabilityProbe(scenario, probes) {
  let changed = false;
  const reduceFailure = (value) => {
    if (value === undefined || value === null || value === "") return value;
    const current = clampProbability(value);
    if (current <= 0) return value;
    changed = true;
    return roundTo(current * 0.75, 3);
  };

  const variant = clone(scenario);
  variant.scenarioName = `${scenario.scenarioName} - Quality stability probe`;
  variant.objects = (variant.objects || []).map((object) => {
    const nextFailureProbability = reduceFailure(object.properties?.failureProbability);
    if (nextFailureProbability === object.properties?.failureProbability) return object;
    return {
      ...object,
      properties: {
        ...(object.properties || {}),
        failureProbability: nextFailureProbability
      }
    };
  });
  variant.tokenTypes = (variant.tokenTypes || []).map((tokenType) => {
    const nextFailureProbability = reduceFailure(tokenType.failureProbability);
    if (nextFailureProbability === tokenType.failureProbability) return tokenType;
    return {
      ...tokenType,
      failureProbability: nextFailureProbability
    };
  });

  if (!changed) return;

  probes.push({
    id: "quality-stability",
    label: "Stabilize quality yield",
    assumption: "Reduce modeled failure probabilities by 25% while leaving routing unchanged.",
    variant
  });
}

export function createExecutiveWhatIfProbes(scenario, baselineResult) {
  if (!scenario || baselineResult?.metrics?.eventLimitHit) return [];
  const probes = [];
  addBottleneckCapacityProbe(scenario, baselineResult, probes);
  addMaterialResilienceProbe(scenario, probes);
  addQualityStabilityProbe(scenario, probes);
  return probes;
}

function compareMetrics(baselineResult, result) {
  const baseline = baselineResult.metrics;
  const metrics = result.metrics;
  return {
    throughput: metrics.throughput,
    throughputDelta: metrics.throughput - baseline.throughput,
    averageCycleTime: metrics.averageCycleTime,
    cycleTimeDelta: metrics.averageCycleTime - baseline.averageCycleTime,
    stockoutDelta: metrics.stockoutCount - baseline.stockoutCount,
    reworkDelta: metrics.reworkCount - baseline.reworkCount,
    wipDelta: metrics.wip - baseline.wip,
    bottleneckLabel: metrics.bottleneck?.label || "None",
    eventLimitHit: metrics.eventLimitHit
  };
}

function summarizeMetric(replications, baselineResult, definition) {
  const values = replications.map((result) => definition.read(result));
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const baseline = definition.read(baselineResult);
  return {
    id: definition.id,
    label: definition.label,
    unit: definition.unit || "",
    digits: definition.digits ?? 1,
    lowerIsBetter: Boolean(definition.lowerIsBetter),
    baseline: roundTo(baseline, definition.digits ?? 1),
    mean: roundTo(mean, definition.digits ?? 1),
    min: roundTo(min, definition.digits ?? 1),
    max: roundTo(max, definition.digits ?? 1),
    range: roundTo(max - min, definition.digits ?? 1),
    deltaFromBaseline: roundTo(mean - baseline, definition.digits ?? 1)
  };
}

const ROBUSTNESS_METRICS = [
  {
    id: "throughput",
    label: "Throughput",
    digits: 1,
    read: (result) => result.metrics.throughput
  },
  {
    id: "cycle-time",
    label: "Cycle time",
    unit: " min",
    digits: 1,
    lowerIsBetter: true,
    read: (result) => result.metrics.averageCycleTime
  },
  {
    id: "stockouts",
    label: "Stockouts",
    digits: 1,
    lowerIsBetter: true,
    read: (result) => result.metrics.stockoutCount
  },
  {
    id: "wip",
    label: "WIP",
    digits: 1,
    lowerIsBetter: true,
    read: (result) => result.metrics.wip
  }
];

export function buildSeedRobustnessSummary(
  scenario,
  baselineResult,
  {
    replicationCount = DEFAULT_REPLICATION_COUNT,
    simulate = runSimulation
  } = {}
) {
  if (!scenario || !baselineResult?.metrics || baselineResult.metrics.eventLimitHit) return null;

  const count = Math.max(2, positiveInteger(replicationCount, DEFAULT_REPLICATION_COUNT));
  const baselineSeed = baselineResult.settings?.seed ?? baselineResult.metrics.seed ?? scenario.simulation?.seed;
  const seeds = replicationSeeds(baselineSeed, count);
  const eventLimit = baselineResult.metrics.eventLimit || undefined;
  const replications = seeds.map((seed, index) => {
    if (index === 0) return baselineResult;
    return simulate(scenario, {
      eventLimit,
      settings: {
        ...(scenario.simulation || {}),
        seed
      }
    });
  });

  if (replications.some((result) => result.metrics.eventLimitHit)) {
    return {
      replicationCount: replications.length,
      seeds,
      eventLimitHit: true,
      metricSummaries: []
    };
  }

  return {
    replicationCount: replications.length,
    seeds,
    eventLimitHit: false,
    metricSummaries: ROBUSTNESS_METRICS.map((definition) =>
      summarizeMetric(replications, baselineResult, definition)
    )
  };
}

export function buildExecutiveWhatIfComparisons(
  scenario,
  baselineResult,
  simulate = runSimulation
) {
  if (!scenario || !baselineResult?.metrics || baselineResult.metrics.eventLimitHit) return [];

  const eventLimit = baselineResult.metrics.eventLimit || undefined;
  return createExecutiveWhatIfProbes(scenario, baselineResult).map((probe) => {
    const result = simulate(probe.variant, { eventLimit });
    return {
      id: probe.id,
      label: probe.label,
      assumption: probe.assumption,
      result,
      comparison: compareMetrics(baselineResult, result)
    };
  });
}
