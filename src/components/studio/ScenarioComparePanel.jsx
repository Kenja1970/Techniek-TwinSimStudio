import { useMemo, useState } from "react";

const STORAGE_KEY = "twinsim.savedScenarioRuns.v1";

function loadSavedRuns() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRun(scenario, result) {
  const runs = loadSavedRuns();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: new Date().toISOString(),
    scenarioName: scenario.scenarioName,
    seed: result.settings?.seed,
    throughput: result.metrics.throughput,
    averageCycleTime: result.metrics.averageCycleTime,
    wip: result.metrics.wip,
    bottleneck: result.metrics.bottleneck?.label || "None",
    totalCost: result.metrics.costSummary?.totalOperatingCost ?? null
  };
  const next = [entry, ...runs].slice(0, 12);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export default function ScenarioComparePanel({ scenario, result }) {
  const [savedRuns, setSavedRuns] = useState(() => loadSavedRuns());

  const comparison = useMemo(() => {
    if (!result || savedRuns.length < 2) return null;
    const baseline = savedRuns[1];
    const latest = savedRuns[0];
    return {
      baseline,
      latest,
      throughputDelta: latest.throughput - baseline.throughput,
      cycleDelta: latest.averageCycleTime - baseline.averageCycleTime
    };
  }, [result, savedRuns]);

  function handleSave() {
    if (!result) return;
    setSavedRuns(saveRun(scenario, result));
  }

  function handleClear() {
    localStorage.removeItem(STORAGE_KEY);
    setSavedRuns([]);
  }

  return (
    <section className="panel-card scenario-compare" aria-labelledby="scenario-compare-heading">
      <div className="section-heading-row">
        <h2 id="scenario-compare-heading">Saved scenario comparison</h2>
        <div className="button-row compact">
          <button type="button" onClick={handleSave} disabled={!result}>
            Save current run
          </button>
          <button type="button" className="ghost" onClick={handleClear} disabled={!savedRuns.length}>
            Clear history
          </button>
        </div>
      </div>
      <p className="panel-note">
        Stores the last 12 run summaries locally for quick before/after comparison. Does not replace
        formal experiment replications.
      </p>
      {!savedRuns.length && <p>No saved runs yet.</p>}
      {savedRuns.length > 0 && (
        <table className="ci-table compact">
          <thead>
            <tr>
              <th>When</th>
              <th>Scenario</th>
              <th>Throughput</th>
              <th>Cycle</th>
              <th>Bottleneck</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            {savedRuns.map((run) => (
              <tr key={run.id}>
                <td>{new Date(run.savedAt).toLocaleString()}</td>
                <td>{run.scenarioName}</td>
                <td>{run.throughput}</td>
                <td>{Number(run.averageCycleTime || 0).toFixed(1)}</td>
                <td>{run.bottleneck}</td>
                <td>{run.totalCost == null ? "—" : `$${Number(run.totalCost).toFixed(0)}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {comparison && (
        <p className="compare-delta">
          Latest vs previous: throughput {comparison.throughputDelta >= 0 ? "+" : ""}
          {comparison.throughputDelta}, cycle time {comparison.cycleDelta >= 0 ? "+" : ""}
          {comparison.cycleDelta.toFixed(1)} min
        </p>
      )}
    </section>
  );
}
