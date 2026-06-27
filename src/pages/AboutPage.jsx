export default function AboutPage() {
  return (
    <div className="page-stack narrow">
      <section className="page-heading">
        <span className="eyebrow">Methodology &amp; project notes</span>
        <h1>How TwinSim Studio computes its answers</h1>
        <p>
          TwinSim Studio is a production discrete-event simulation (DES) tool that runs entirely in
          the browser. This page documents the engine, the validation evidence behind it, and the
          guardrails that keep results defensible.
        </p>
      </section>

      <section className="note-panel">
        <h2>Simulation engine</h2>
        <ul className="note-list">
          <li>
            <strong>Event scheduling.</strong> A binary-heap future-event set processes events in a
            strict (time, event-class, insertion-sequence) order, so simultaneous events resolve
            deterministically and long horizons stay performant.
          </li>
          <li>
            <strong>Randomness.</strong> An <code>sfc32</code> generator seeded through
            <code> splitmix32</code> drives every stochastic decision. Each source (arrivals, service,
            quality, routing, downtime) draws from an independent substream, which makes runs
            reproducible and enables common-random-number variance reduction across what-if variants.
          </li>
          <li>
            <strong>Distributions.</strong> Constant, uniform, triangular, normal, exponential,
            lognormal, Weibull, and gamma/Erlang, for both processing and interarrival times.
          </li>
          <li>
            <strong>Resources.</strong> Stations can seize and release shared resource pools
            (operators, fixtures, inspectors); jobs wait when a pool is exhausted, exactly as on a
            real constrained line.
          </li>
          <li>
            <strong>Accounting.</strong> Utilization, blocking, idle, and downtime are integrated over
            time and sum to the observation window. A configurable warm-up period is excluded from all
            statistics to remove initialization bias.
          </li>
        </ul>
      </section>

      <section className="note-panel">
        <h2>Statistical credibility</h2>
        <p>
          A single run is one sample, not an answer. The Studio and Executive View run independent
          replications and report each metric as a mean with a two-sided Student-t confidence
          interval, plus the half-width a planner should quote. Heavy experiments run on a Web Worker
          so the interface stays responsive.
        </p>
        <p>
          The engine is checked against closed-form queueing theory: canonical M/M/1 systems reproduce
          analytical utilization, work-in-process, and cycle time to within roughly 1%, and Little&rsquo;s
          Law (L = &lambda;W) holds on the measured output. These checks run in CI via
          <code> npm run validate:engine</code>.
        </p>
      </section>

      <section className="note-panel">
        <h2>Guardrails</h2>
        <p>
          The project is local-first and uses fictionalized examples. It avoids proprietary client
          data, CUI, export-controlled material, authentication, and backend dependencies. Models and
          results never leave the browser unless you export them.
        </p>
      </section>

      <section className="note-panel">
        <h2>Honest scope</h2>
        <p>
          TwinSim Studio targets queueing, flow, capacity, and constraint analysis for production and
          engineering systems. It is not a finite-element, CFD, or kinematics tool, and it does not
          replace an engineer-of-record review. Use it to compare options and bound risk before
          committing layout, staffing, or capital.
        </p>
      </section>
    </div>
  );
}
