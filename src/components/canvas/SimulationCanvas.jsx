import { useDroppable } from "@dnd-kit/core";
import ConnectorsLayer from "./ConnectorsLayer.jsx";
import ObjectNode from "./ObjectNode.jsx";

export default function SimulationCanvas({
  scenario,
  selected,
  onSelect,
  connectSource,
  onConnectTarget,
  canvasRef,
  activeTokens = [],
  viewport
}) {
  const { setNodeRef } = useDroppable({ id: "studio-canvas" });
  const { view, isPanning, beginPan } = viewport;

  function isBackground(target) {
    return (
      !target.closest(".object-node") &&
      !target.closest(".connector-line") &&
      !target.closest(".canvas-controls")
    );
  }

  function handlePointerDown(event) {
    if (!isBackground(event.target)) return;
    // Left-click on empty space deselects, then drags pan; middle button always pans.
    if (event.button === 0) {
      onSelect(null, null);
      beginPan(event);
    } else if (event.button === 1) {
      event.preventDefault();
      beginPan(event);
    }
  }

  return (
    <section
      className={`studio-canvas ${isPanning ? "panning" : ""}`}
      ref={(node) => {
        setNodeRef(node);
        canvasRef.current = node;
      }}
      onPointerDown={handlePointerDown}
    >
      <div
        className="canvas-viewport"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
      >
        <div className="canvas-grid" />
        <ConnectorsLayer
          objects={scenario.objects}
          connectors={scenario.connectors}
          selectedId={selected?.type === "connector" ? selected.id : null}
          onSelect={onSelect}
        />
        {scenario.objects.map((object) => (
          <ObjectNode
            key={object.id}
            object={object}
            selected={selected?.type === "object" && selected.id === object.id}
            connectSource={connectSource}
            onSelect={onSelect}
            onConnectTarget={onConnectTarget}
          />
        ))}
        {activeTokens.map((token) => (
          <span
            key={token.id}
            className="sim-token"
            style={{ left: token.x, top: token.y }}
            title={token.label}
          />
        ))}
      </div>

      <div className="canvas-controls" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" title="Zoom out" onClick={viewport.zoomOut}>&minus;</button>
        <span className="zoom-readout" title="Current zoom">{Math.round(view.zoom * 100)}%</span>
        <button type="button" title="Zoom in" onClick={viewport.zoomIn}>+</button>
        <button type="button" className="ghost" title="Fit to content" onClick={() => viewport.fit(scenario.objects)}>
          Fit
        </button>
        <button type="button" className="ghost" title="Reset view" onClick={viewport.reset}>
          Reset
        </button>
      </div>

      <p className="canvas-hint" aria-hidden="true">
        Drag empty space or middle-mouse to pan &middot; scroll to zoom
      </p>
    </section>
  );
}
