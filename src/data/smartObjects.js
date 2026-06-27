export const SMART_OBJECT_TABS = [
  {
    id: "manufacturing",
    label: "Manufacturing",
    objects: [
      ["source", "Source", "S"],
      ["queue", "Queue/buffer", "Q"],
      ["processor", "Processor/workstation", "P"],
      ["batchProcessor", "Batch processor", "B"],
      ["assembler", "Assembler", "A"],
      ["inspection", "Inspection station", "I"],
      ["rework", "Rework station", "R"],
      ["scrapSink", "Scrap sink", "X"],
      ["finishedGoods", "Finished goods sink", "F"],
      ["machine", "Machine", "M"],
      ["operator", "Operator/resource", "O"],
      ["downtime", "Downtime event", "D"],
      ["shiftCalendar", "Shift calendar", "C"],
      ["kpiDashboard", "KPI dashboard object", "K"]
    ]
  },
  {
    id: "logistics",
    label: "Logistics",
    objects: [
      ["supplier", "Supplier", "S"],
      ["receivingDock", "Receiving dock", "D"],
      ["inventory", "Raw material inventory", "I"],
      ["staging", "Staging area", "G"],
      ["forklift", "Forklift/material handler", "F"],
      ["deliveryEvent", "Delivery event", "E"],
      ["reorderTrigger", "Reorder point trigger", "R"],
      ["stockoutEvent", "Stockout event", "!"],
      ["materialConnector", "Material supply connector", "L"]
    ]
  },
  {
    id: "engineering",
    label: "Engineering Work",
    objects: [
      ["projectIntake", "Project intake", "I"],
      ["disciplineQueue", "Discipline queue", "Q"],
      ["disciplineWork", "Discipline work package", "W"],
      ["checker", "Checker/reviewer", "C"],
      ["clientReview", "Client review", "V"],
      ["rework", "Rework loop", "R"],
      ["approvalGate", "Approval gate", "A"],
      ["deliverableRelease", "Deliverable release", "D"],
      ["resourcePool", "Resource pool", "P"],
      ["scheduleRisk", "Schedule risk indicator", "!"]
    ]
  }
].map((tab) => ({
  ...tab,
  objects: tab.objects.map(([type, label, icon]) => ({ type, label, icon, category: tab.id }))
}));

export function defaultObjectProperties(type) {
  const common = {
    capacity: 1,
    processTime: { distribution: "triangular", min: 18, mode: 24, max: 36 },
    failureProbability: 0,
    reworkProbability: 0.5,
    scrapProbability: 0.2,
    calendarId: "standard"
  };
  if (type === "source") return { capacity: 1 };
  if (type === "queue" || type === "disciplineQueue") return { capacity: 20 };
  if (type === "batchProcessor") return { ...common, batchEnabled: true, batchSize: 4, maxBatchWait: 80 };
  if (type === "inspection") return { ...common, processTime: { distribution: "uniform", min: 8, max: 16 }, failureProbability: 0.08 };
  if (type === "machine" || type === "processor") {
    return {
      ...common,
      downtime: {
        randomEnabled: true,
        mtbf: 420,
        mttr: 35,
        scheduled: [{ start: 300, duration: 20 }]
      }
    };
  }
  if (type === "rework") return { ...common, processTime: { distribution: "normal", mean: 30, stdev: 8 } };

  // Engineering-work defaults (longer durations, review-oriented rates).
  if (type === "projectIntake") return { capacity: 1 };
  if (type === "deliverableRelease") return { capacity: 1 };
  if (type === "disciplineWork") {
    return { ...common, processTime: { distribution: "triangular", min: 120, mode: 240, max: 480 }, failureProbability: 0, reworkProbability: 0.25, scrapProbability: 0.03 };
  }
  if (type === "checker") {
    return { ...common, processTime: { distribution: "uniform", min: 30, max: 90 }, failureProbability: 0.15, reworkProbability: 0.6, scrapProbability: 0.02 };
  }
  if (type === "clientReview") {
    return { ...common, processTime: { distribution: "triangular", min: 240, mode: 720, max: 1440 }, failureProbability: 0.2, reworkProbability: 0.5, scrapProbability: 0.05 };
  }
  if (type === "approvalGate") {
    return { ...common, processTime: { distribution: "uniform", min: 15, max: 60 }, failureProbability: 0.1, reworkProbability: 0.4, scrapProbability: 0.02 };
  }

  // Logistics defaults (storage capacities, handling times).
  if (type === "supplier") return { capacity: 1 };
  if (type === "inventory" || type === "staging") return { capacity: 50 };
  if (type === "receivingDock" || type === "forklift") {
    return { ...common, processTime: { distribution: "triangular", min: 6, mode: 12, max: 24 }, scrapProbability: 0.01, reworkProbability: 0.05 };
  }

  return common;
}

// Logical role of an object, used to decide which editor fields make sense.
const ROLE_BY_TYPE = {
  source: "source",
  projectIntake: "source",
  supplier: "source",
  deliveryEvent: "source",
  queue: "queue",
  disciplineQueue: "queue",
  inventory: "queue",
  staging: "queue",
  scrapSink: "sink",
  finishedGoods: "sink",
  stockoutEvent: "sink",
  deliverableRelease: "sink"
};

export function objectRole(type) {
  return ROLE_BY_TYPE[type] || "process";
}

// Domain-relatable labels for the shared underlying property keys. The
// simulation engine still reads the same keys (capacity, failureProbability,
// reworkProbability, scrapProbability, batchEnabled); only the labels change so
// an engineering review node does not read like a manufacturing scrap bin.
const FIELD_LABELS = {
  manufacturing: {
    capacity: { source: "Capacity", queue: "Buffer capacity", process: "Capacity", sink: "Capacity" },
    failureProbability: "Failure probability",
    reworkProbability: "Rework probability",
    scrapProbability: "Scrap probability",
    batch: "Batch enabled"
  },
  engineering: {
    capacity: { source: "Intake capacity", queue: "Queue capacity", process: "Concurrent work items", sink: "Capacity" },
    failureProbability: "Review rejection rate",
    reworkProbability: "Revision / return rate",
    scrapProbability: "Cancellation rate",
    batch: "Batch reviews"
  },
  logistics: {
    capacity: { source: "Supply capacity", queue: "Storage capacity", process: "Handling capacity", sink: "Capacity" },
    failureProbability: "Damage / loss rate",
    reworkProbability: "Re-handle rate",
    scrapProbability: "Write-off rate",
    batch: "Batch handling"
  }
};

// Returns the editor field descriptors appropriate for an object's domain/role.
export function objectEditorFields(object) {
  const category = FIELD_LABELS[object?.category] ? object.category : "manufacturing";
  const labels = FIELD_LABELS[category];
  const role = objectRole(object?.type);
  const capacityLabel =
    typeof labels.capacity === "object" ? labels.capacity[role] || labels.capacity.process : labels.capacity;

  const fields = [{ key: "capacity", label: capacityLabel, kind: "number", min: 0, step: 1 }];

  if (role === "process") {
    fields.push({ key: "failureProbability", label: labels.failureProbability, kind: "probability" });
    fields.push({ key: "reworkProbability", label: labels.reworkProbability, kind: "probability" });
    fields.push({ key: "scrapProbability", label: labels.scrapProbability, kind: "probability" });
    if (category === "manufacturing") {
      fields.push({ key: "batchEnabled", label: labels.batch, kind: "batch" });
    }
  }

  return fields;
}

export function createSmartObject(type, label, x = 160, y = 160) {
  return {
    id: `${type}-${Date.now().toString(36)}-${Math.round(Math.random() * 9999)}`,
    type,
    label,
    category: SMART_OBJECT_TABS.find((tab) => tab.objects.some((object) => object.type === type))?.id || "manufacturing",
    x,
    y,
    properties: defaultObjectProperties(type)
  };
}
