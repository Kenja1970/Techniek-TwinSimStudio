import { Fragment } from "react";
import { CONNECTOR_TYPES } from "../../data/connectorTypes.js";
import { objectEditorFields } from "../../data/smartObjects.js";

function clampNumber(value, min, max) {
  const lower = Number.isFinite(Number(min)) ? Number(min) : undefined;
  const upper = Number.isFinite(Number(max)) ? Number(max) : undefined;
  let next = value;
  if (lower !== undefined) next = Math.max(lower, next);
  if (upper !== undefined) next = Math.min(upper, next);
  return next;
}

function NumberField({ label, value, onChange, step = 1, min = 0, max }) {
  return (
    <label>
      <span>{label}</span>
      <input
        type="number"
        value={value ?? 0}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(clampNumber(next, min, max));
        }}
      />
    </label>
  );
}

export default function PropertiesPanel({
  scenario,
  selected,
  onUpdateObject,
  onUpdateConnector,
  onDelete,
  onDuplicate,
  onStartConnect
}) {
  const object = selected?.type === "object" ? scenario.objects.find((item) => item.id === selected.id) : null;
  const connector = selected?.type === "connector" ? scenario.connectors.find((item) => item.id === selected.id) : null;
  const fields = object ? objectEditorFields(object) : [];

  return (
    <aside className="studio-panel properties-panel">
      <h2>Properties</h2>
      {!object && !connector && (
        <p className="muted">Select a smart object or connector to edit properties.</p>
      )}

      {object && (
        <div className="property-stack">
          <label>
            <span>Label</span>
            <input value={object.label} onChange={(event) => onUpdateObject(object.id, { label: event.target.value })} />
          </label>
          <label>
            <span>Type</span>
            <input value={object.type} readOnly />
          </label>
          {fields.map((field) => {
            if (field.kind === "batch") {
              return (
                <Fragment key={field.key}>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={Boolean(object.properties?.batchEnabled)}
                      onChange={(event) => onUpdateObject(object.id, { properties: { ...object.properties, batchEnabled: event.target.checked } })}
                    />
                    <span>{field.label}</span>
                  </label>
                  {object.properties?.batchEnabled && (
                    <>
                      <NumberField label="Batch size" value={object.properties.batchSize || 4} onChange={(value) => onUpdateObject(object.id, { properties: { ...object.properties, batchSize: value } })} />
                      <NumberField label="Max batch wait" value={object.properties.maxBatchWait || 60} onChange={(value) => onUpdateObject(object.id, { properties: { ...object.properties, maxBatchWait: value } })} />
                    </>
                  )}
                </Fragment>
              );
            }
            const isProbability = field.kind === "probability";
            return (
              <NumberField
                key={field.key}
                label={field.label}
                value={object.properties?.[field.key]}
                step={isProbability ? 0.01 : field.step || 1}
                min={field.min ?? 0}
                max={isProbability ? 1 : field.max}
                onChange={(value) => onUpdateObject(object.id, { properties: { ...object.properties, [field.key]: value } })}
              />
            );
          })}
          <div className="button-row">
            <button onClick={() => onStartConnect?.(object.id)}>Connect from here</button>
            <button onClick={onDuplicate}>Duplicate</button>
            <button className="danger" onClick={onDelete}>Delete</button>
          </div>
        </div>
      )}

      {connector && (
        <div className="property-stack">
          <label>
            <span>Label</span>
            <input value={connector.label || ""} onChange={(event) => onUpdateConnector(connector.id, { label: event.target.value })} />
          </label>
          <label>
            <span>Type</span>
            <select value={connector.type} onChange={(event) => onUpdateConnector(connector.id, { type: event.target.value })}>
              {Object.entries(CONNECTOR_TYPES).map(([id, type]) => (
                <option key={id} value={id}>{type.label}</option>
              ))}
            </select>
          </label>
          <NumberField label="Route priority" value={connector.priority || 1} onChange={(value) => onUpdateConnector(connector.id, { priority: value })} />
          <NumberField label="Probability" value={connector.probability ?? 1} step={0.05} max={1} onChange={(value) => onUpdateConnector(connector.id, { probability: value })} />
          <label>
            <span>Routing condition</span>
            <input value={connector.condition || "any"} onChange={(event) => onUpdateConnector(connector.id, { condition: event.target.value })} />
          </label>
          <button className="danger" onClick={onDelete}>Delete connector</button>
        </div>
      )}
    </aside>
  );
}
