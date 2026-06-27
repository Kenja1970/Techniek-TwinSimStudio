import { runSimulation } from "./simulationEngine.js";

/**
 * Replicated experiment runner with confidence intervals.
 *
 * A single seeded run of a stochastic model is one sample, not an answer. This
 * runner executes N independent replications (each on its own random seed),
 * then reports, for every metric, the sample mean and a two-sided confidence
 * interval using the Student-t distribution (correct for small N, unknown
 * variance). The half-width is the quantity a planner should quote: "throughput
 * is 41.2 +/- 1.8 units (95% CI)".
 */

const DEFAULT_REPLICATIONS = 10;
const SEED_STEP = 9973; // a prime stride keeps replication seeds well separated

// Student-t two-sided critical values for common confidence levels, indexed by
// degrees of freedom (1..30). Index 0 is unused. For df > 30 the normal
// approximation is used (the error is < 0.5%).
const T_TABLE = {
  0.9: [
    0, 6.314, 2.92, 2.353, 2.132, 2.015, 1.943, 1.895, 1.86, 1.833, 1.812, 1.796, 1.782, 1.771,
    1.761, 1.753, 1.746, 1.74, 1.734, 1.729, 1.725, 1.721, 1.717, 1.714, 1.711, 1.708, 1.706,
    1.703, 1.701, 1.699, 1.697
  ],
  0.95: [
    0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16,
    2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052,
    2.048, 2.045, 2.042
  ],
  0.99: [
    0, 63.657, 9.925, 5.841, 4.604, 4.032, 3.707, 3.499, 3.355, 3.25, 3.169, 3.106, 3.055, 3.012,
    2.977, 2.947, 2.921, 2.898, 2.878, 2.861, 2.845, 2.831, 2.819, 2.807, 2.797, 2.787, 2.779,
    2.771, 2.763, 2.756, 2.75
  ]
};

const Z_VALUE = { 0.9: 1.645, 0.95: 1.96, 0.99: 2.576 };

export function tCritical(df, confidence = 0.95) {
  const table = T_TABLE[confidence] || T_TABLE[0.95];
  if (df <= 0) return table[1];
  if (df <= 30) return table[df];
  return Z_VALUE[confidence] || Z_VALUE[0.95];
}

function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sampleStdev(values, average) {
  if (values.length < 2) return 0;
  const variance =
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function summarizeSamples(values, confidence = 0.95) {
  const n = values.length;
  const average = mean(values);
  const stdev = sampleStdev(values, average);
  const stderr = n > 0 ? stdev / Math.sqrt(n) : 0;
  const halfWidth = tCritical(n - 1, confidence) * stderr;
  return {
    n,
    mean: average,
    stdev,
    stderr,
    halfWidth,
    ciLow: average - halfWidth,
    ciHigh: average + halfWidth,
    min: Math.min(...values),
    max: Math.max(...values),
    cv: average !== 0 ? stdev / Math.abs(average) : 0,
    values
  };
}

const METRIC_DEFINITIONS = [
  { id: "throughput", label: "Throughput", unit: "", digits: 1, lowerIsBetter: false, read: (r) => r.metrics.throughput },
  { id: "cycleTime", label: "Avg cycle time", unit: " min", digits: 1, lowerIsBetter: true, read: (r) => r.metrics.averageCycleTime },
  { id: "wip", label: "Time-avg WIP", unit: "", digits: 2, lowerIsBetter: true, read: (r) => r.metrics.timeAverageWip ?? r.metrics.wip },
  { id: "bottleneckUtil", label: "Bottleneck utilization", unit: "%", digits: 1, lowerIsBetter: true, read: (r) => (r.metrics.bottleneck?.utilization || 0) * 100 },
  { id: "stockouts", label: "Stockout events", unit: "", digits: 1, lowerIsBetter: true, read: (r) => r.metrics.stockoutCount },
  { id: "rework", label: "Rework events", unit: "", digits: 1, lowerIsBetter: true, read: (r) => r.metrics.reworkCount },
  { id: "scrap", label: "Scrap units", unit: "", digits: 1, lowerIsBetter: true, read: (r) => r.metrics.scrapCount }
];

export function replicationSeeds(seed, count, step = SEED_STEP) {
  const base = Math.trunc(Number(seed) || 12345);
  return Array.from({ length: count }, (_, index) => base + index * step);
}

/**
 * Run a replicated experiment.
 * @param {object} scenario
 * @param {object} options { replications, seed, confidence, eventLimit,
 *   warmup, durationOverride, simulate, onProgress }
 */
export function runExperiment(scenario, options = {}) {
  const {
    replications = DEFAULT_REPLICATIONS,
    confidence = 0.95,
    eventLimit,
    warmup,
    durationOverride,
    simulate = runSimulation,
    onProgress
  } = options;

  const count = Math.max(2, Math.trunc(replications));
  const baseSeed = options.seed ?? scenario.simulation?.seed ?? 12345;
  const seeds = replicationSeeds(baseSeed, count);

  const raw = [];
  for (let index = 0; index < seeds.length; index += 1) {
    const result = simulate(scenario, {
      eventLimit,
      warmup,
      durationOverride,
      settings: { ...(scenario.simulation || {}), seed: seeds[index] }
    });
    raw.push(result);
    if (typeof onProgress === "function") {
      onProgress({ completed: index + 1, total: seeds.length });
    }
  }

  const eventLimitHit = raw.some((result) => result.metrics.eventLimitHit);
  const summaries = METRIC_DEFINITIONS.map((definition) => ({
    id: definition.id,
    label: definition.label,
    unit: definition.unit,
    digits: definition.digits,
    lowerIsBetter: definition.lowerIsBetter,
    ...summarizeSamples(raw.map((result) => definition.read(result)), confidence)
  }));

  const littleLawErrors = raw.map((result) => (result.metrics.littleLaw?.relativeError ?? 0) * 100);
  const littleLaw = summarizeSamples(littleLawErrors, confidence);

  return {
    scenarioName: scenario.scenarioName,
    replications: count,
    confidence,
    seeds,
    eventLimitHit,
    summaries,
    littleLaw,
    raw
  };
}
