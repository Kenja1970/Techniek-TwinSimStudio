import { MetricsCharts } from "../components/charts/MetricsCharts.jsx";
import { SCENARIOS } from "../data/scenarioLibrary.js";
import { runSimulation } from "../engine/simulationEngine.js";
import { executiveInterpretation } from "../utils/analysis.js";

const baseline = runSimulation(SCENARIOS[0]);

export default function HomePage({ onNavigate }) {
  return (
    <div className="page-stack">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">Local-first discrete-event simulation</span>
          <h1>Techniek TwinSim Studio</h1>
          <p>
            A browser-native digital-twin and discrete-event simulation workbench for manufacturing
            lines, logistics constraints, and engineering production queues &mdash; with a verified
            event engine, replicated experiments, and confidence intervals on every decision metric.
          </p>
          <div className="hero-actions">
            <button onClick={() => onNavigate("studio")}>Open Studio</button>
            <button className="secondary" onClick={() => onNavigate("start")}>Start Here</button>
          </div>
          <ul className="hero-badges">
            <li>Validated against M/M/1 queueing theory (&lt;1% error)</li>
            <li>Deterministic, seed-reproducible runs</li>
            <li>Runs off the main thread</li>
          </ul>
        </div>
        <div className="hero-console" aria-label="Baseline simulation preview">
          <div className="console-header">
            <span />
            <strong>Baseline run</strong>
            <small>seed {baseline.settings.seed}</small>
          </div>
          <div className="kpi-grid">
            <div><span>Throughput</span><strong>{baseline.metrics.throughput}</strong></div>
            <div><span>WIP</span><strong>{baseline.metrics.wip}</strong></div>
            <div><span>Bottleneck</span><strong>{baseline.metrics.bottleneck?.label}</strong></div>
            <div><span>Stockouts</span><strong>{baseline.metrics.stockoutCount}</strong></div>
          </div>
          <p>{executiveInterpretation(baseline)}</p>
        </div>
      </section>

      <section className="band">
        <div>
          <span className="eyebrow">What it models</span>
          <h2>Tokens, queues, routes, seizable resources, calendars, downtime, materials, and quality loops.</h2>
        </div>
        <p>
          The engine drives seeded token flow through configurable objects on a binary-heap event
          calendar, integrates utilization, blocking, and work-in-process over a post-warm-up window,
          and reports manager-readable constraints alongside the statistical uncertainty behind them.
        </p>
      </section>

      <MetricsCharts result={baseline} />
    </div>
  );
}
