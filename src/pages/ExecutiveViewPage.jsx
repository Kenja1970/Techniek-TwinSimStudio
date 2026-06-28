import { useMemo } from "react";
import { MetricsCharts } from "../components/charts/MetricsCharts.jsx";
import BottleneckPanel from "../components/studio/BottleneckPanel.jsx";
import ExperimentPanel from "../components/studio/ExperimentPanel.jsx";
import InventoryPanel from "../components/studio/InventoryPanel.jsx";
import { executiveInterpretation } from "../utils/analysis.js";
import { downloadExecutiveReport, printExecutiveReport } from "../utils/executiveReport.js";
import { buildExecutiveWhatIfComparisons, buildSeedRobustnessSummary } from "../utils/whatIf.js";

function formatSigned(value, digits = 0, unit = "") {
  const rounded = Number(value || 0).toFixed(digits);
  const sign = Number(rounded) > 0 ? "+" : "";
  return `${sign}${rounded}${unit}`;
}

function deltaClass(value, lowerIsBetter = false) {
  const number = Number(value || 0);
  if (number === 0) return "delta neutral";
  const isPositiveSignal = lowerIsBetter ? number < 0 : number > 0;
  return `delta ${isPositiveSignal ? "positive" : "negative"}`;
}

function formatMetricValue(value, digits = 1, unit = "") {
  return `${Number(value || 0).toFixed(digits)}${unit}`;
}

export default function ExecutiveViewPage({ activeScenario, lastResults, runScenario }) {
  const result = lastResults;
  const whatIfComparisons = useMemo(
    () => buildExecutiveWhatIfComparisons(activeScenario, result),
    [activeScenario, result]
  );
  const seedRobustness = useMemo(
    () => buildSeedRobustnessSummary(activeScenario, result),
    [activeScenario, result]
  );

  if (!result) {
    return (
      <div className="page-stack">
        <section className="page-heading">
          <span className="eyebrow">Business-readable baseline</span>
          <h1>Executive View</h1>
          <p>Run a baseline scenario to populate the executive dashboard.</p>
          <button onClick={() => runScenario(activeScenario)}>Run current scenario</button>
        </section>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <span className="eyebrow">Business-readable baseline</span>
        <h1>Executive View</h1>
        <p>Starter dashboard for throughput, bottlenecks, WIP, inventory pressure, and quality impact.</p>
      </section>

      <section className="kpi-grid wide">
        <div><span>Throughput</span><strong>{result.metrics.throughput}</strong></div>
        <div><span>Bottleneck station</span><strong>{result.metrics.bottleneck?.label || "None"}</strong></div>
        <div><span>Average cycle time</span><strong>{result.metrics.averageCycleTime.toFixed(1)} min</strong></div>
        <div><span>WIP</span><strong>{result.metrics.wip}</strong></div>
        <div><span>Stockout events</span><strong>{result.metrics.stockoutCount}</strong></div>
        <div><span>Rework / scrap</span><strong>{result.metrics.reworkCount} / {result.metrics.scrapCount}</strong></div>
      </section>

      <section className="executive-interpretation">
        <span className="eyebrow">What this means</span>
        <p>{executiveInterpretation(result)}</p>
        <small>
          Single-run KPIs above are one sample. Use the replication panel below for decision-grade
          confidence intervals.
        </small>
        <div className="button-row compact" style={{ marginTop: "0.75rem" }}>
          <button type="button" onClick={() => downloadExecutiveReport(activeScenario, result)}>
            Download executive report
          </button>
          <button type="button" className="ghost" onClick={() => printExecutiveReport(activeScenario, result)}>
            Print / Save PDF
          </button>
        </div>
        {result.metrics.costSummary && (
          <p style={{ marginTop: "0.75rem" }}>
            Estimated operating cost (screening): $
            {Number(result.metrics.costSummary.totalOperatingCost || 0).toFixed(0)}
          </p>
        )}
      </section>

      <ExperimentPanel scenario={activeScenario} />

      {seedRobustness && (
        <section className="robustness-section" aria-labelledby="robustness-heading">
          <div className="section-heading-row">
            <div>
              <span className="eyebrow">Pilot uncertainty check</span>
              <h2 id="robustness-heading">Seed robustness range</h2>
            </div>
            <p>
              Five seeded replications show the observed range for the same scenario. This is a robustness screen, not a confidence interval.
            </p>
          </div>

          {seedRobustness.eventLimitHit ? (
            <p className="status-warning">
              Robustness range skipped because at least one replication hit the event cap.
            </p>
          ) : (
            <>
              <div className="robustness-grid">
                {seedRobustness.metricSummaries.map((metric) => (
                  <article className="robustness-card" key={metric.id}>
                    <span>{metric.label}</span>
                    <strong>{formatMetricValue(metric.mean, metric.digits, metric.unit)}</strong>
                    <small>
                      Range {formatMetricValue(metric.min, metric.digits, metric.unit)} to{" "}
                      {formatMetricValue(metric.max, metric.digits, metric.unit)}
                    </small>
                    <small>
                      Baseline {formatMetricValue(metric.baseline, metric.digits, metric.unit)}
                      <span className={deltaClass(metric.deltaFromBaseline, metric.lowerIsBetter)}>
                        {formatSigned(metric.deltaFromBaseline, metric.digits, metric.unit)}
                      </span>
                    </small>
                  </article>
                ))}
              </div>
              <p className="robustness-note">
                Seeds sampled: {seedRobustness.seeds.join(", ")}. Wider ranges indicate a result that needs more formal Monte Carlo analysis before stronger recommendations.
              </p>
            </>
          )}
        </section>
      )}

      {whatIfComparisons.length > 0 && (
        <section className="whatif-section" aria-labelledby="whatif-heading">
          <div className="section-heading-row">
            <div>
              <span className="eyebrow">Non-mutating sensitivity probes</span>
              <h2 id="whatif-heading">What changes the decision signal?</h2>
            </div>
            <p>Each probe clones the current scenario, keeps the same seed and run horizon, and leaves the active baseline untouched.</p>
          </div>
          <div className="whatif-grid">
            {whatIfComparisons.map(({ id, label, assumption, comparison }) => (
              <article className="whatif-card" key={id}>
                <h3>{label}</h3>
                <p>{assumption}</p>
                <dl className="whatif-metrics">
                  <div>
                    <dt>Throughput</dt>
                    <dd>
                      {comparison.throughput}
                      <span className={deltaClass(comparison.throughputDelta)}>
                        {formatSigned(comparison.throughputDelta)}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>Cycle time</dt>
                    <dd>
                      {comparison.averageCycleTime.toFixed(1)} min
                      <span className={deltaClass(comparison.cycleTimeDelta, true)}>
                        {formatSigned(comparison.cycleTimeDelta, 1, " min")}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>Stockouts</dt>
                    <dd>
                      <span className={deltaClass(comparison.stockoutDelta, true)}>
                        {formatSigned(comparison.stockoutDelta)}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>WIP</dt>
                    <dd>
                      <span className={deltaClass(comparison.wipDelta, true)}>
                        {formatSigned(comparison.wipDelta)}
                      </span>
                    </dd>
                  </div>
                </dl>
                <small>
                  Bottleneck after probe: {comparison.bottleneckLabel}
                  {comparison.eventLimitHit ? " (event cap hit)" : ""}
                </small>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="two-column">
        <InventoryPanel result={result} />
        <BottleneckPanel result={result} />
      </div>
      <MetricsCharts result={result} />
    </div>
  );
}
