import { useDraggable } from "@dnd-kit/core";

export default function ObjectNode({ object, selected, connectSource, onSelect, onConnectTarget, onStartConnect }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `object:${object.id}`,
    data: { source: "canvas", objectId: object.id }
  });
  const connecting = Boolean(connectSource);
  const isSource = connectSource === object.id;
  const isTarget = connecting && !isSource;
  const style = {
    left: object.x,
    top: object.y,
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined
  };

  // While a connection is in progress, suppress drag so a click reliably
  // completes (or cancels) the connection instead of starting a drag.
  const dragHandlers = connecting ? {} : { ...listeners, ...attributes };

  function activate(event) {
    event.stopPropagation();
    if (connecting && !isSource) onConnectTarget(object.id);
    else onSelect(object.id, "object");
  }

  return (
    <div
      ref={setNodeRef}
      className={`object-node ${selected ? "selected" : ""} ${isSource ? "connect-source" : ""} ${isTarget ? "connect-target" : ""}`}
      style={style}
      role="button"
      tabIndex={0}
      onClick={activate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") activate(event);
      }}
      {...dragHandlers}
    >
      <span className="node-kind">{object.type}</span>
      <strong>{object.label}</strong>
      <small>{object.category}</small>
      <button
        type="button"
        className="node-port node-port-out"
        title="Start a connection: click this port, then click the target object"
        aria-label={`Start a connection from ${object.label}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onStartConnect(object.id);
        }}
      >
        +
      </button>
    </div>
  );
}
