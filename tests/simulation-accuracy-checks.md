# Simulation Accuracy Checks

Initial lightweight checks:

- Same seed should produce repeatable throughput and bottleneck results for the same scenario.
- Reducing process time at the bottleneck should not reduce throughput in simple cases.
- Lower starting inventory should increase stockout count or material delay where material is required.
- Higher failure probability should increase rework or scrap count when relevant connectors exist.
- Larger batch size should increase queue time or WIP when arrivals are slower than batch fill rate.
- A run stopped by the defensive event cap should report `eventLimitHit` so partial results are not mistaken for a completed horizon.
- Executive seed robustness should preserve the active scenario, report the actual runtime seed for each replicated run, and suppress interpretation when the baseline is event-capped.

Future checks:

- Compare deterministic scenarios to hand-calculated cycle times.
- Extend the pilot seed robustness range into formal Monte Carlo confidence ranges.
- Validate fitted distributions against imported historical data.
- Separate blocked, starved, busy, idle, and down state accounting.
