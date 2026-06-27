/**
 * Promise-based client for the simulation Web Worker.
 *
 * In the browser this dispatches work to a background thread and resolves with
 * the result (optionally reporting progress for replicated experiments). Where
 * Workers are unavailable (server-side rendering, tests, Node), it transparently
 * falls back to running the engine synchronously, so callers use one API.
 */
import { runExperiment } from "./experiment.js";
import { runSimulation } from "./simulationEngine.js";

let worker = null;
let counter = 0;
const pending = new Map();

function supportsWorker() {
  return typeof window !== "undefined" && typeof Worker !== "undefined";
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./simulation.worker.js", import.meta.url), { type: "module" });
  worker.onmessage = (event) => {
    const { id, type, result, progress, message } = event.data || {};
    const entry = pending.get(id);
    if (!entry) return;
    if (type === "progress") {
      entry.onProgress?.(progress);
      return;
    }
    if (type === "result") {
      pending.delete(id);
      entry.resolve(result);
      return;
    }
    if (type === "error") {
      pending.delete(id);
      entry.reject(new Error(message || "Simulation worker error"));
    }
  };
  worker.onerror = (error) => {
    for (const entry of pending.values()) entry.reject(error);
    pending.clear();
    worker = null;
  };
  return worker;
}

function dispatch(kind, scenario, options = {}) {
  const { onProgress, ...rest } = options;
  if (!supportsWorker()) {
    const result =
      kind === "experiment"
        ? runExperiment(scenario, { ...rest, onProgress })
        : runSimulation(scenario, rest);
    return Promise.resolve(result);
  }
  return new Promise((resolve, reject) => {
    const id = (counter += 1);
    pending.set(id, { resolve, reject, onProgress });
    getWorker().postMessage({ id, kind, scenario, options: rest });
  });
}

export function runSimulationAsync(scenario, options) {
  return dispatch("run", scenario, options);
}

export function runExperimentAsync(scenario, options) {
  return dispatch("experiment", scenario, options);
}

export function isWorkerBacked() {
  return supportsWorker();
}
