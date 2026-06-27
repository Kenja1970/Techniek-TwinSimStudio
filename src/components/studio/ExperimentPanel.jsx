import { useState } from "react";
import { runExperimentAsync, isWorkerBacked } from "../../engine/simulationClient.js";

const REPLICATION_OPTIONS = [5, 10, 20, 30];
const CONFIDENCE_OPTIONS = [
  { value: 0.9, label: "90%" },
  { value: 0.95, label: "95%" },
  { value: 0.99, label: "99%" }
];

function formatValue(value, digits, unit) {
  return `${Number(value || 0).toFixed(digits)}${unit || ""}`;
}

export default function ExperimentPanel({ scenario }) {
  const [replications, setReplications] = useState(10);
  const [confidence, setConfidence] = useState(0.95);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [experiment, setExperiment] = useState(null);
  const [error, setError] = useState(null);

  async function runExperiment() {
    if (!scenario) return;
    setRunning(true);
    setError(null);
    setProgress(0);
    try {
      const result = await runExperimentAsync(scenario, {
        replications,
        confidence,
        onProgress: ({ completed, total }) => setProgress(Math.round((completed / total) * 100))
      });
      setExperiment(result);
    } catch (caught) {
      setError(caught?.message || "Experiment failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="studio-panel experiment-panel" aria-labelledby="experiment-heading">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Statistical analysis</span>
          <h2 id="experiment-heading">Replications &amp; confidence intervals</h2>
        </div>
        <span className="pill">{isWorkerBacked() ? "Runs off the main thread" : "In-process"}</span>
      </div>
      <p className="panel-lede">
        One run is a single sample. Run independent replications to estimate each metric with a
        two-sided Student-t confidence interval &mdash; the &plusmn; range a planner should quote.
      </p>

      <div className="experiment-controls">
        <label>
          Replications
          <select value={replications} onChange={(event) => setReplications(Number(event.target.value))} disabled={running}>
            {REPLICATION_OPTIONS.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Confidence
          <select value={confidence} onChange={(event) => setConfidence(Number(event.target.value))} disabled={running}>
            {CONFIDENCE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <button className="primary" onClick={runExperiment} disabled={running}>
          {running ? `Running ${progress}%` : "Run replications"}
        </button>
      </div>

      {running && (
        <div className="progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${progress}%` }} />
        </div>
      )}

      {error && <p className="status-warning">{error}</p>}

      {experiment && !running && (
        <>
          {experiment.eventLimitHit && (
            <p className="status-warning">
              At least one replication hit the event cap; raise the run horizon or event limit before
              trusting the intervals.
            </p>
          )}
          <div className="ci-table" role="table" aria-label="Confidence interval estimates">
            <div className="ci-row ci-head" role="row">
              <span role="columnheader">Metric</span>
              <span role="columnheader">Mean</span>
              <span role="columnheader">{Math.round(experiment.confidence * 100)}% interval</span>
              <span role="columnheader">Half-width</span>
            </div>
            {experiment.summaries.map((summary) => (
              <div className="ci-row" role="row" key={summary.id}>
                <span role="cell">{summary.label}</span>
                <strong role="cell">{formatValue(summary.mean, summary.digits, summary.unit)}</strong>
                <span role="cell">
                  {formatValue(summary.ciLow, summary.digits, summary.unit)} &ndash;{" "}
                  {formatValue(summary.ciHigh, summary.digits, summary.unit)}
                </span>
                <span role="cell" className="muted">&plusmn;{formatValue(summary.halfWidth, summary.digits, summary.unit)}</span>
              </div>
            ))}
          </div>
          <p className="experiment-footnote">
            {experiment.replications} replications, seeds {experiment.seeds[0]}&ndash;{experiment.seeds.at(-1)}.
            Little&rsquo;s Law residual (mean |L &minus; &lambda;W| / L): {experiment.littleLaw.mean.toFixed(2)}%.
          </p>
        </>
      )}
    </section>
  );
}
