# Science Notes

These notes are developer-facing and should stay grounded in public, non-proprietary sources.

## Discrete Event Simulation Concept

The first engine treats work as tokens that move between event-driven objects. Events include arrivals, process completions, material deliveries, downtime starts, downtime ends, and reporting snapshots.

Modeling assumptions:

- Scenario time is represented internally in simulated minutes.
- Tokens wait in object queues until capacity, calendar, downtime, and material constraints allow processing.
- Processing times are sampled from seeded random distributions so repeatable runs are possible.
- Material shortages delay processing and are counted as stockout pressure.
- Quality failures can branch to rework or scrap based on simple probabilities.

## Initial Distributions

Supported from day one:

- Uniform: useful for bounded uncertainty when all values in a range are treated as equally likely.
- Triangular: useful for rough expert estimates with minimum, most likely, and maximum values.
- Normal: useful for stable processing times with symmetric variation.
- Exponential: useful for time-between-event placeholders such as random failures.

Future distribution backlog:

- Lognormal
- Weibull
- Empirical distributions
- Fitted distributions from imported data
- Goodness-of-fit notes

## Metrics

Initial metrics include throughput, WIP, average cycle time, queue length, utilization, downtime, bottleneck identification, material delays, stockouts, rework, and scrap.

The initial bottleneck rule is intentionally simple: it ranks processing stations by utilization and queue pressure. Later versions should separate machine utilization, labor utilization, blocked/starved states, and confidence ranges.

### 2026-06-20 Metric Validity Guardrail

Decision-support metrics should count realized token behavior, not branch intent. A station quality failure may be recorded as a station failure even when no scrap or rework connector exists, but `reworkCount` should increase only when a token actually enters a rework route. This keeps executive interpretation aligned with the visible scenario topology and avoids reporting loops that the model cannot execute.

### 2026-06-21 Probability Input Guardrail

Quality and route probability values are interpreted as bounded probabilities in the inclusive range 0 to 1. The Studio editor constrains probability inputs, preset validation rejects values outside that range, and the runtime clamps imported or hand-edited values defensively before using them in random draws. This is a model-credibility guardrail, not a statistical calibration claim.

Connector probabilities are not renormalized across an outgoing route set in this prototype. If probabilistic connectors do not consume the full 0 to 1 interval, the existing priority fallback still applies. Future scenario schema work should separate weighted routing, conditional routing, and fallback behavior more explicitly.

### 2026-06-21 Run Completeness Guardrail

Simulation results now include `processedEvents`, `eventLimit`, and `eventLimitHit`. These fields do not change token flow or event scheduling. They expose whether the runtime stopped because of the defensive event cap before all scheduled in-window events were processed.

When `eventLimitHit` is true, throughput, bottleneck, WIP, and inventory outputs should be treated as incomplete observations, not decision baselines. Users should shorten the run horizon or raise the event cap before comparing alternatives.

### 2026-06-22 What-If Comparison Guardrail

Executive what-if probes are deterministic cloned scenario runs. They keep the same seed, run horizon, and event cap as the baseline, then vary one management lever at a time:

- Bottleneck capacity probe: add one effective capacity slot at the current likely constraint.
- Material resilience probe: increase starting buffers and reorder quantity by 20 percent, and reduce supplier lead time by 20 percent.
- Quality stability probe: reduce modeled failure probabilities by 25 percent while leaving routing unchanged.

These probes do not mutate the active scenario and are not Monte Carlo confidence intervals. They are directional sensitivity signals for executive interpretation. If the baseline hits the event cap, comparison probes are suppressed because the baseline is incomplete.

### 2026-06-23 Pilot Seed Replication Guardrail

The Executive View now adds a small seed-robustness range across five independent seeded replications of the same scenario. The first replication is the visible baseline seed, and the remaining replications change only the random seed while preserving the run horizon and event cap.

The reported mean and min/max range are pilot robustness evidence, not a formal confidence interval, validation claim, or optimization recommendation. If the baseline or any replication hits the defensive event cap, the robustness range is suppressed because stochastic spread cannot be interpreted from incomplete runs.

Simulation result exports now report the actual runtime seed after `options.settings.seed` is applied. This keeps replicated runs traceable when the active scenario JSON seed remains unchanged.

## Public Reference Starting Points

- Banks, Carson, Nelson, and Nicol, *Discrete-Event System Simulation*.
- Law, *Simulation Modeling and Analysis*.
- NIST manufacturing systems and smart manufacturing public materials.
- Nielsen Norman Group usability heuristics for interface review.
- W3C WCAG materials for accessibility-aligned checks.

Add source-specific notes here when nightly research directly changes a model or UX decision.
