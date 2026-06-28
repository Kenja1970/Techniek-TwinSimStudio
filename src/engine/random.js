/**
 * Deterministic pseudo-random number generation for the simulation engine.
 *
 * The generator is `sfc32` (Small Fast Counting, 32-bit) seeded through a
 * `splitmix32` mixer. It is fast, passes PractRand/BigCrush-class smoke tests,
 * and has a far longer period and better equidistribution than the previous
 * Lehmer/MINSTD generator. Crucially, the stream factory lets each stochastic
 * source (arrivals, service, quality, routing, downtime) draw from an
 * *independent* substream. Holding a stream's draws fixed while another stream
 * changes is what makes Common Random Numbers (CRN) variance reduction work:
 * adding a quality coin-flip no longer shifts the arrival sequence, so two
 * scenario variants stay synchronized on the random inputs they share.
 */

const DEFAULT_SEED = 12345;
const UINT32 = 0x100000000;

function splitmix32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x9e3779b9) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 16), 0x21f0aaad) >>> 0;
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97) >>> 0;
    return (t ^ (t >>> 15)) >>> 0;
  };
}

function hashStringToInt(input) {
  let h = 0x811c9dc5;
  const text = String(input);
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function normalizeSeed(seed) {
  if (typeof seed === "number" && Number.isFinite(seed)) {
    return (Math.trunc(seed) >>> 0) || DEFAULT_SEED;
  }
  if (seed === undefined || seed === null || seed === "") return DEFAULT_SEED;
  return hashStringToInt(seed) || DEFAULT_SEED;
}

/**
 * Create a deterministic generator. The returned object exposes a Numerical
 * Recipes-style surface (`next`, `nextInt`) plus a `fork` helper used to derive
 * labelled, statistically independent substreams.
 * @param {number|string|undefined} seed
 */
export function createRng(seed = DEFAULT_SEED) {
  const root = normalizeSeed(seed);
  const mix = splitmix32(root);
  let a = mix();
  let b = mix();
  let c = mix();
  let d = mix();

  function nextUint() {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    const t = (a + b) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = ((c << 21) | (c >>> 11)) >>> 0;
    d = (d + 1) >>> 0;
    const sum = (t + d) >>> 0;
    c = (c + sum) >>> 0;
    return sum >>> 0;
  }

  return {
    seed: root,
    next() {
      return nextUint() / UINT32;
    },
    nextInt(max) {
      return Math.floor((nextUint() / UINT32) * max);
    },
    fork(label) {
      return createRng((root ^ hashStringToInt(label)) >>> 0);
    }
  };
}

/**
 * A collection of labelled, independent substreams sharing one master seed.
 * Use named streams so that unrelated stochastic decisions never consume each
 * other's random draws (the basis for reproducibility and CRN).
 * @param {number|string|undefined} seed
 */
export function createStreams(seed = DEFAULT_SEED) {
  const root = normalizeSeed(seed);
  const cache = new Map();
  return {
    seed: root,
    stream(label) {
      if (!cache.has(label)) {
        cache.set(label, createRng((root ^ hashStringToInt(`stream:${label}`)) >>> 0));
      }
      return cache.get(label);
    }
  };
}

function normalSample(rng, mean, stdev) {
  const u1 = Math.max(rng.next(), Number.EPSILON);
  const u2 = Math.max(rng.next(), Number.EPSILON);
  const mag = Math.sqrt(-2 * Math.log(u1));
  return mean + stdev * mag * Math.cos(2 * Math.PI * u2);
}

function gammaSample(rng, shape, scale) {
  // Marsaglia & Tsang method for shape >= 1; boost for shape < 1.
  if (shape < 1) {
    const u = Math.max(rng.next(), Number.EPSILON);
    return gammaSample(rng, shape + 1, scale) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  while (true) {
    let x;
    let v;
    do {
      x = normalSample(rng, 0, 1);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = Math.max(rng.next(), Number.EPSILON);
    if (u < 1 - 0.0331 * x * x * x * x) return d * v * scale;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * scale;
  }
}

/**
 * Sample a supported processing/interarrival-time distribution.
 *
 * Supported: constant, uniform, triangular, normal, exponential, lognormal,
 * weibull, gamma, erlang. All return non-negative durations (negative tails of
 * normal/lognormal are clamped at a small positive epsilon).
 * @param {object} spec
 * @param {{next: () => number}} rng
 */
export function sampleDistribution(spec = {}, rng = createRng()) {
  const distribution = spec.distribution || "constant";
  if (distribution === "uniform") {
    const min = Number(spec.min ?? 1);
    const max = Number(spec.max ?? min);
    return min + rng.next() * Math.max(0, max - min);
  }
  if (distribution === "triangular") {
    const min = Number(spec.min ?? 1);
    const max = Number(spec.max ?? min + 1);
    const mode = Number(spec.mode ?? (min + max) / 2);
    const u = rng.next();
    const c = (mode - min) / Math.max(Number.EPSILON, max - min);
    if (u <= c) return min + Math.sqrt(u * (max - min) * (mode - min));
    return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
  }
  if (distribution === "normal") {
    const mean = Number(spec.mean ?? 1);
    const stdev = Number(spec.stdev ?? mean * 0.15);
    return Math.max(0.01, normalSample(rng, mean, stdev));
  }
  if (distribution === "exponential") {
    const mean = Number(spec.mean ?? 1);
    const rate = Number(spec.rate ?? (mean > 0 ? 1 / mean : 1));
    return Math.max(0.0001, -Math.log(Math.max(rng.next(), Number.EPSILON)) / rate);
  }
  if (distribution === "lognormal") {
    // Parameterized by the mean/stdev of the *underlying* values when `mean`
    // and `stdev` are given, converted to the log-space parameters mu/sigma.
    const mean = Number(spec.mean ?? 1);
    const stdev = Number(spec.stdev ?? mean * 0.25);
    if (spec.mu !== undefined || spec.sigma !== undefined) {
      const mu = Number(spec.mu ?? 0);
      const sigma = Number(spec.sigma ?? 0.25);
      return Math.max(0.0001, Math.exp(normalSample(rng, mu, sigma)));
    }
    const variance = stdev * stdev;
    const sigmaSq = Math.log(1 + variance / Math.max(Number.EPSILON, mean * mean));
    const mu = Math.log(Math.max(Number.EPSILON, mean)) - sigmaSq / 2;
    return Math.max(0.0001, Math.exp(normalSample(rng, mu, Math.sqrt(sigmaSq))));
  }
  if (distribution === "weibull") {
    const shape = Number(spec.shape ?? 1.5);
    const scale = Number(spec.scale ?? spec.mean ?? 1);
    const u = Math.max(rng.next(), Number.EPSILON);
    return Math.max(0.0001, scale * Math.pow(-Math.log(u), 1 / Math.max(Number.EPSILON, shape)));
  }
  if (distribution === "gamma" || distribution === "erlang") {
    const shape = Number(spec.shape ?? spec.k ?? 2);
    const mean = Number(spec.mean ?? shape);
    const scale = Number(spec.scale ?? mean / Math.max(Number.EPSILON, shape));
    return Math.max(0.0001, gammaSample(rng, Math.max(Number.EPSILON, shape), scale));
  }
  return Number(spec.value ?? spec.mean ?? 1);
}

export function clampProbability(probability = 0) {
  const value = Number(probability);
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function chance(probability = 0, rng = createRng()) {
  return rng.next() < clampProbability(probability);
}

/**
 * Fit a simple distribution spec from observed samples (screening / what-if only).
 * Prefers constant when variance is negligible; otherwise lognormal from log-moments.
 */
export function fitEmpiricalDistribution(samples = []) {
  const values = samples.filter((value) => Number.isFinite(value) && value > 0).sort((a, b) => a - b);
  if (!values.length) return { distribution: "constant", value: 1 };
  if (values.length === 1) return { distribution: "constant", value: values[0] };
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, values.length - 1);
  if (variance < 1e-6) return { distribution: "constant", value: mean };
  const logs = values.map(Math.log);
  const logMean = logs.reduce((sum, value) => sum + value, 0) / logs.length;
  const logVar =
    logs.reduce((sum, value) => sum + (value - logMean) ** 2, 0) / Math.max(1, logs.length - 1);
  if (logVar < 1e-6) return { distribution: "constant", value: mean };
  return {
    distribution: "lognormal",
    mean: Math.exp(logMean + logVar / 2),
    stdDev: Math.sqrt((Math.exp(logVar) - 1) * Math.exp(2 * logMean + logVar)),
    sampleCount: values.length,
    sampleMin: values[0],
    sampleMax: values.at(-1)
  };
}
