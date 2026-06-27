import { formatSimTime } from "../../engine/time.js";

const SPEEDS = [0.5, 1, 2, 4, 8];

export default function TimeSlider({
  time,
  duration,
  warmup = 0,
  isPlaying,
  speed = 1,
  settings,
  hasResult,
  onScrub,
  onTogglePlay,
  onSpeed,
  onReset
}) {
  const safeDuration = Math.max(1, duration || 1);
  const warmupPct = Math.min(100, (warmup / safeDuration) * 100);
  const step = Math.max(0.5, safeDuration / 600);

  return (
    <section className="time-slider" aria-label="Simulation time control">
      <div className="time-slider-controls">
        <button className="ts-btn" onClick={onTogglePlay} disabled={!hasResult} aria-pressed={isPlaying}>
          {isPlaying ? "Pause" : "Play"}
        </button>
        <button className="ts-btn ghost" onClick={onReset} disabled={!hasResult}>
          Reset
        </button>
        <div className="time-slider-track">
          {warmup > 0 && (
            <span
              className="time-slider-warmup"
              style={{ width: `${warmupPct}%` }}
              title="Warm-up period (excluded from statistics)"
            />
          )}
          <input
            type="range"
            min={0}
            max={safeDuration}
            step={step}
            value={Math.min(time, safeDuration)}
            onChange={(event) => onScrub(Number(event.target.value))}
            disabled={!hasResult}
            aria-label="Scrub simulated time"
          />
        </div>
        <label className="time-slider-speed">
          <span>Speed</span>
          <select value={speed} onChange={(event) => onSpeed(Number(event.target.value))} disabled={!hasResult}>
            {SPEEDS.map((value) => (
              <option key={value} value={value}>
                {value}&times;
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="time-slider-readout">
        <span>{hasResult ? formatSimTime(time, settings) : "Run a model to scrub its timeline"}</span>
        <span className="muted">
          {Math.round(time)} / {Math.round(safeDuration)} min
          {warmup > 0 ? ` · warm-up ${Math.round(warmup)} min` : ""}
        </span>
      </div>
    </section>
  );
}
