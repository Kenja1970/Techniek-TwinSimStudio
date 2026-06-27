/**
 * Simulation Web Worker.
 *
 * Replicated experiments can execute millions of events. Running them on the
 * main thread would freeze the UI; this worker moves the engine off-thread and
 * streams progress back so the interface stays responsive. The worker is a
 * module worker (Vite bundles it via `new URL(..., import.meta.url)`).
 */
import { runExperiment } from "./experiment.js";
import { runSimulation } from "./simulationEngine.js";

self.onmessage = (event) => {
  const { id, kind, scenario, options = {} } = event.data || {};
  try {
    if (kind === "experiment") {
      const result = runExperiment(scenario, {
        ...options,
        onProgress: (progress) => self.postMessage({ id, type: "progress", progress })
      });
      self.postMessage({ id, type: "result", result });
    } else {
      const result = runSimulation(scenario, options);
      self.postMessage({ id, type: "result", result });
    }
  } catch (error) {
    self.postMessage({ id, type: "error", message: error?.message || String(error) });
  }
};
