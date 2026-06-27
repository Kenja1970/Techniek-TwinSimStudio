# Research Log

## 2026-06-14

Initial build uses general public DES concepts: token/entity flow, queues, event scheduling, resource capacity, stochastic processing times, inventory reorder points, downtime, quality branching, and bottleneck metrics.

No proprietary, client, CUI, export-controlled, or sensitive information was used.

Future research targets:

- Validation practices for simple DES prototypes.
- Inventory reorder and stockout modeling notes.
- Maintenance and downtime assumptions.
- Engineering work queue modeling and schedule-risk interpretation.
- Accessibility and control-room dashboard readability.

## 2026-06-20

Nightly Stage 1 focus: stabilization and verification evidence before adding new workflow breadth.

### Digital Twins for Advanced Manufacturing

- Organization: National Institute of Standards and Technology (NIST).
- URL: https://www.nist.gov/programs-projects/digital-twins-advanced-manufacturing
- Publication/update date: Created April 15, 2024; updated March 26, 2025.
- Access date: June 20, 2026.
- What this changes or confirms in TwinSim: Confirms that current manufacturing digital-twin work emphasizes standards, validation, lifecycle model maintenance, actionable recommendations, machine health, alternative plans and schedules, maintenance, and virtual commissioning. For Stage 1 this supports improving model credibility checks before adding new scenario breadth.

### Use Case Scenarios for Digital Twin Implementation Based on ISO 23247

- Organization: National Institute of Standards and Technology (NIST).
- URL: https://www.nist.gov/publications/use-case-scenarios-digital-twin-implementation-based-iso-23247
- Publication/update date: Published May 4, 2021; page updated November 29, 2022.
- Access date: June 20, 2026.
- What this changes or confirms in TwinSim: Confirms that early digital-twin work should stay fit-for-purpose and use-case driven, with manufacturing scenarios grounded in shared terminology. For Stage 1 this argues against broad architecture expansion and supports validating the existing fictional scenario paths first.

### A Summary of Industrial Verification, Validation, and Uncertainty Quantification Procedures in Computational Fluid Dynamics

- Organization: National Institute of Standards and Technology (NIST).
- URL: https://www.nist.gov/publications/summary-industrial-verification-validation-and-uncertainty-quantification-procedures
- Publication/update date: 2020.
- Access date: June 20, 2026.
- What this changes or confirms in TwinSim: Although the domain is CFD rather than DES, the credibility pattern is relevant: verification, validation, and uncertainty work must precede strong claims from simulation outputs. This supports expanding smoke checks to cover repeatability, valid metric ranges, and sensitivity to material constraints.

### Assessing the Reliability of Complex Models: Mathematical and Statistical Foundations of Verification, Validation, and Uncertainty Quantification

- Organization: National Research Council / National Academies Press.
- URL: https://www.nationalacademies.org/read/13395/chapter/8
- Publication/update date: 2012.
- Access date: June 20, 2026.
- What this changes or confirms in TwinSim: Confirms that model evidence should help decision makers understand quantities of interest, assumptions, and uncertainty. For TwinSim, executive metrics must reflect realized token behavior, not merely attempted branches, so rework should be counted only when a token enters an actual rework route.

### 10 Usability Heuristics for User Interface Design

- Organization: Nielsen Norman Group.
- URL: https://www.nngroup.com/articles/ten-usability-heuristics/
- Publication/update date: Published April 24, 1994; updated January 30, 2024.
- Access date: June 20, 2026.
- What this changes or confirms in TwinSim: Confirms that the control-room UI should keep users informed about system state and use manager-readable language. No UI change was made in this pass, but the stronger smoke output now states which regression checks passed so unattended run status is clearer.

### WCAG 2 Overview and How to Meet WCAG 2 Quick Reference

- Organization: W3C Web Accessibility Initiative (WAI).
- URL: https://www.w3.org/WAI/standards-guidelines/wcag/ and https://www.w3.org/WAI/WCAG22/quickref/
- Publication/update date: WCAG 2.2 published October 5, 2023; WCAG overview updated May 26, 2026.
- Access date: June 20, 2026.
- What this changes or confirms in TwinSim: Confirms that future UI refinements should continue using testable accessibility criteria instead of cosmetic trends. No UI code changed in this pass, so no browser/mobile verification was required.

## 2026-06-21

Nightly Stage 1 focus: tighten model-input guardrails without expanding product scope.

### Credibility Consideration for Digital Twins in Manufacturing

- Organization: National Institute of Standards and Technology (NIST) / Manufacturing Letters.
- URL: https://www.nist.gov/publications/credibility-consideration-digital-twins-manufacturing
- Publication/update date: 2022; NIST page created December 16, 2022 and updated December 19, 2022.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Confirms that digital-twin decision support needs credibility controls around verification, validation, and uncertainty. This pass adds bounded probability validation and runtime clamping so invalid quality and routing probabilities cannot silently create impossible model semantics.

### A Health Digital Twin Framework for Discrete Event Simulation Based Optimised Critical Care Workflows

- Organization: npj Digital Medicine / Springer Nature.
- URL: https://www.nature.com/articles/s41746-025-01738-4
- Publication/update date: Published June 19, 2025.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Confirms DES-backed digital twins are moving beyond factory examples into operational workflow settings where safety, sustainability, and decision traceability matter. For Stage 1 this supports strengthening input credibility before adding healthcare or broader operations scenario breadth.

### Web Content Accessibility Guidelines (WCAG) 2.2

- Organization: World Wide Web Consortium (W3C).
- URL: https://www.w3.org/TR/WCAG22/
- Publication/update date: W3C Recommendation, December 12, 2024.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Confirms that current accessibility guidance should be testable and should help users avoid and correct mistakes across devices. The Studio property editor now honors numeric min/max constraints for probability fields instead of accepting values outside the model's expected range.

### Validation Component

- Organization: U.S. Web Design System (USWDS), General Services Administration.
- URL: https://designsystem.digital.gov/components/validation/
- Publication/update date: Latest listed guidance update March 26, 2025.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Confirms that immediate validation feedback is useful, but client-side checks should be mirrored by deeper validation. TwinSim now mirrors the probability guardrail across the Studio editor, scenario validation script, and simulation runtime.

### Public Release Reconfirmation

The release review reconfirmed the roadmap against current public sources without expanding the Stage 1 implementation.

#### Digital Twins

- Organization: National Institute of Standards and Technology (NIST).
- URL: https://www.nist.gov/digital-twins
- Publication/update date: Page available in 2026.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: NIST describes forecasting as foundational across digital-twin simulation, monitoring, optimization, and decision support. This confirms the current emphasis on repeatable seeded runs, visible assumptions, and explainable bottleneck suggestions before live-data integration.

#### Technology Convergence and the Role of Digital Twins

- Organization: Siemens Digital Industries Software.
- URL: https://community.xcelerator.siemens.com/public/blogs/industry-signals-june-10-2025-technology-convergence-and-the-key-role-of-digital-twins-2025-06-06
- Publication/update date: June 10, 2025.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Current industrial direction is toward connected, AI-enhanced, system-of-systems twins that combine operational data, simulation, and predictive analytics. TwinSim should approach that direction incrementally: preserve explicit model semantics and local-first operation now, then add data-informed experiments and scenario comparison only after validation depth improves.

#### Removing Digitalization Barriers

- Organization: Siemens.
- URL: https://blogs.sw.siemens.com/thought-leadership/how-removing-digitalization-barriers-increases-industrial-value-podcast-transcript/
- Publication/update date: June 19, 2026.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: The current business framing emphasizes using digital twins to accelerate decisions, lower cost, and reduce risk. This supports keeping executive interpretation and use-case language close to the simulation evidence rather than presenting the model only as an engineering animation.

#### WCAG 2.2 Dragging Movements and Target Size

- Organization: World Wide Web Consortium (W3C).
- URL: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- Publication/update date: WCAG 2.2 Recommendation published October 5, 2023.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Studio drag-and-drop workflows should retain non-drag alternatives, visible focus, and usable target sizes. The current smart-object buttons and keyboard commands provide a foundation; responsive navigation and canvas interaction remain explicit incremental polish targets.

### Nightly Stage 1 Run 3 Reconfirmation

This pass focused on run-completeness visibility as a model-credibility guardrail, not broader scenario or architecture expansion.

#### Digital Twins for Advanced Manufacturing

- Organization: National Institute of Standards and Technology (NIST).
- URL: https://www.nist.gov/programs-projects/digital-twins-advanced-manufacturing
- Publication/update date: Created April 15, 2024; updated March 26, 2025.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: NIST's current manufacturing-twin program emphasizes requirements, model validation and maintenance, result analysis, and actionable recommendations. This confirms that TwinSim should make run completeness explicit before presenting bottlenecks and throughput as decision evidence.

#### NIST Hosts Second Stakeholder Workshop on Digital Twins

- Organization: National Institute of Standards and Technology (NIST).
- URL: https://www.nist.gov/news-events/news/2025/01/nist-hosts-second-stakeholder-workshop-digital-twins
- Publication/update date: Released January 1, 2025; updated February 4, 2025.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Recent NIST stakeholder work highlights digital-twin trust, security, verification, validation, and uncertainty quantification. This supports recording whether the simulation stopped at its event cap so incomplete runs are not treated as validated scenario outcomes.

#### WSC 2025 Proceedings

- Organization: Winter Simulation Conference / INFORMS Simulation Society.
- URL: https://informs-sim.org/wsc25papers/by_auth.html
- Publication/update date: 2025 proceedings.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Current simulation work includes lightweight iterative DES, bottleneck analysis, WIP prediction, hybrid modeling, and digital-twin applications across manufacturing, logistics, healthcare, and sustainability. For Stage 1 this argues for preserving the lightweight browser engine while strengthening observability and regression checks.

#### Visibility of System Status

- Organization: Nielsen Norman Group.
- URL: https://www.nngroup.com/articles/visibility-system-status/
- Publication/update date: Published June 3, 2018.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Professional tools should tell users whether an action completed and what state the system is in. The Studio status strip now reports processed event count and flags event-cap truncation instead of leaving partial-run state hidden in the engine.

#### Understanding Success Criterion 4.1.3: Status Messages

- Organization: W3C Web Accessibility Initiative (WAI).
- URL: https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
- Publication/update date: WCAG 2.2 Understanding documentation; date not listed on page.
- Access date: June 21, 2026.
- What this changes or confirms in TwinSim: Run-status text should be available without moving focus or interrupting the user's workflow. The Studio status strip now uses polite live-region semantics for concise run-status updates.

## 2026-06-22

Nightly Stage 2 focus: strengthen executive decision support with deterministic scenario probes, not broader architecture expansion.

### Digital Twins for Advanced Manufacturing

- Organization: National Institute of Standards and Technology (NIST).
- URL: https://www.nist.gov/programs-projects/digital-twins-advanced-manufacturing
- Publication/update date: Created April 15, 2024; updated March 26, 2025.
- Access date: June 22, 2026.
- What this changes or confirms in TwinSim: NIST frames manufacturing digital twins as tools for predicting system behavior, prescribing future operations, and evaluating alternative plans and schedules. This supports adding non-mutating what-if probes to the Executive View so managers can compare a baseline with capacity, material, and quality alternatives before editing a scenario.

### The Present and Evolution of Twinning: Rethinking the Multifaceted Representations of Complex Systems

- Organization: Winter Simulation Conference / INFORMS Simulation Society; authors include MITRE and NIST contributors.
- URL: https://www.informs-sim.org/wsc25papers/inv147.pdf
- Publication/update date: 2025 Winter Simulation Conference proceedings.
- Access date: June 22, 2026.
- What this changes or confirms in TwinSim: Current digital-twin research emphasizes fit-for-purpose validity expectations, operating envelopes, critical uncertainties, fallback logic, traceability, explainability, and hybrid approaches over unqualified output claims. TwinSim's what-if comparisons therefore stay deterministic, show the specific assumption being varied, skip incomplete event-capped baselines, and avoid presenting the probe as a validated recommendation.

### Data Visualization in AI-Assisted Decision-Making: A Systematic Review

- Organization: Frontiers in Communication.
- URL: https://www.frontiersin.org/journals/communication/articles/10.3389/fcomm.2025.1605655/full
- Publication/update date: Published August 14, 2025.
- Access date: June 22, 2026.
- What this changes or confirms in TwinSim: The review highlights usability, interactivity, accessibility, cognitive-load management, color use, symbolic representation, and data-density control for stakeholder decision support. This supports compact comparison cards with explicit deltas and assumptions instead of adding another dense chart.

### Dashboards: Making Charts and Graphs Easier to Understand

- Organization: Nielsen Norman Group.
- URL: https://www.nngroup.com/articles/dashboards-preattentive/
- Publication/update date: June 18, 2017.
- Access date: June 22, 2026.
- What this changes or confirms in TwinSim: NN/g distinguishes dashboard views from expansive exploration tools and recommends quick, actionable interpretation using preattentive visual signals such as length, 2D position, and clear grouping. This supports presenting scenario probe deltas as scan-friendly cards that answer whether a management lever changes throughput, cycle time, stockouts, WIP, or the bottleneck.

## 2026-06-23

Nightly Stage 2 focus: add a small uncertainty-oriented executive robustness check without claiming formal validation.

### Monte Carlo Digital Twin Worldview: A Proposal

- Organization: Winter Simulation Conference / IEEE; Purdue University authors.
- URL: https://www.informs-sim.org/wsc25papers/inv196.pdf
- Publication/update date: 2025 Winter Simulation Conference proceedings.
- Access date: June 23, 2026.
- What this changes or confirms in TwinSim: Confirms that Monte Carlo simulation experiments are an active digital-twin decision-support topic and should explicitly include the model, predictor, and decision maker. TwinSim now adds a pilot same-scenario seed robustness range in Executive View before attempting broader Monte Carlo workflows or optimization.

### Output Analysis for a Single Model

- Organization: University of Illinois Urbana-Champaign; David M. Nicol course material.
- URL: https://dmnicol.web.engr.illinois.edu/ece541/slides/output-analysis.pdf
- Publication/update date: Not listed on the source.
- Access date: June 23, 2026.
- What this changes or confirms in TwinSim: Confirms that stochastic DES results should be treated as statistical experiments and that independent replications are a basic way to estimate output variability. TwinSim's five-seed range is therefore labeled as pilot robustness evidence, not a confidence interval.

### Data Visualizations

- Organization: U.S. Web Design System (USWDS), General Services Administration.
- URL: https://designsystem.digital.gov/components/data-visualizations/
- Publication/update date: Update date not listed on the page.
- Access date: June 23, 2026.
- What this changes or confirms in TwinSim: Confirms that accessible explanatory visualizations should keep one central idea, provide text context, avoid interaction-only understanding, and offer equivalent access to the underlying values. The robustness view uses compact text cards with explicit mean/range values instead of adding another dense interactive chart.

### Credibility Consideration for Digital Twins in Manufacturing

- Organization: National Institute of Standards and Technology (NIST) / Manufacturing Letters.
- URL: https://www.nist.gov/publications/credibility-consideration-digital-twins-manufacturing
- Publication/update date: Published December 16, 2022; page updated December 19, 2022.
- Access date: June 23, 2026.
- What this changes or confirms in TwinSim: Reconfirms that digital-twin decision support should expose verification, validation, and uncertainty considerations. TwinSim now reports the actual runtime seed used for each simulation result so replicated executive outputs remain traceable.
