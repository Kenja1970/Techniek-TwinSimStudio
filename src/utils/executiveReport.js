import { executiveInterpretation } from "./analysis.js";

export function buildExecutiveReportHtml(scenario, result) {
  const cost = result.metrics.costSummary;
  const stations = result.metrics.stationMetrics || [];
  const stationRows = stations
    .map(
      (station) =>
        `<tr><td>${station.label}</td><td>${(station.utilization * 100).toFixed(1)}%</td><td>${station.completed}</td><td>${(station.offShiftFraction * 100 || 0).toFixed(1)}%</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${scenario.scenarioName} — Executive Report</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; color: #18262d; }
    h1 { margin-bottom: 0.2rem; }
    .meta { color: #526067; margin-bottom: 1.5rem; }
    table { border-collapse: collapse; width: 100%; margin-top: 1rem; }
    th, td { border: 1px solid #d6dee1; padding: 0.45rem 0.6rem; text-align: left; }
    th { background: #eef3f5; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
    .kpi { border: 1px solid #d6dee1; padding: 0.75rem; border-radius: 8px; }
    @media print { body { margin: 0.75in; } }
  </style>
</head>
<body>
  <h1>Executive Simulation Report</h1>
  <p class="meta">${scenario.scenarioName} · generated ${new Date().toLocaleString()}</p>
  <div class="kpi-grid">
    <div class="kpi"><strong>Throughput</strong><div>${result.metrics.throughput}</div></div>
    <div class="kpi"><strong>Avg cycle</strong><div>${result.metrics.averageCycleTime.toFixed(1)} min</div></div>
    <div class="kpi"><strong>Operating cost</strong><div>$${Number(cost?.totalOperatingCost || 0).toFixed(0)}</div></div>
  </div>
  <p>${executiveInterpretation(result)}</p>
  <h2>Station summary</h2>
  <table>
    <thead><tr><th>Station</th><th>Utilization</th><th>Completed</th><th>Off-shift</th></tr></thead>
    <tbody>${stationRows}</tbody>
  </table>
  <p><small>Screening report only. Validate with engineer-of-record before operational decisions.</small></p>
</body>
</html>`;
}

export function downloadExecutiveReport(scenario, result) {
  const html = buildExecutiveReportHtml(scenario, result);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${scenario.scenarioName.replace(/\s+/g, "-").toLowerCase()}-executive-report.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function printExecutiveReport(scenario, result) {
  const popup = window.open("", "_blank", "noopener,noreferrer");
  if (!popup) return;
  popup.document.write(buildExecutiveReportHtml(scenario, result));
  popup.document.close();
  popup.focus();
  popup.print();
}
