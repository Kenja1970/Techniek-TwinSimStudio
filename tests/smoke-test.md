# Smoke Test

Run:

```bash
npm run smoke
```

Expected:

- Simple Production Line loads.
- The simulation creates tokens.
- Station metrics are produced.
- Timeline output exists.
- A bottleneck is identified.
- Seed robustness ranges are generated without mutating the baseline scenario.
- Executive what-if comparisons are generated without mutating the baseline scenario.

Manual browser smoke:

- `npm run dev`
- Open the local Vite URL.
- Navigate Home, Start Here, Demo Lab, Studio, Executive View, Use Cases, and About.
- Run a scenario from Demo Lab.
- Open Executive View and confirm the seed robustness cards and what-if probe cards show cloned scenario evidence.
- Open a scenario in Studio.
- Drag a smart object onto the canvas.
- Select and edit an object.
- Create a connector.
- Export scenario JSON.
- Export results JSON/CSV.
