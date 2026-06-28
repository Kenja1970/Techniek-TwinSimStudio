import { chance, clampProbability, createStreams, sampleDistribution } from "./random.js";
import { EVENT_PRIORITY, EventQueue } from "./eventQueue.js";
import { createResourcePools, releaseAll, requirementsFor, trySeizeAll } from "./resources.js";
import { isWithinCalendar, nextCalendarOpen } from "./time.js";

const PROCESS_TYPES = new Set([
  "processor",
  "batchProcessor",
  "assembler",
  "inspection",
  "rework",
  "machine",
  "disciplineWork",
  "checker",
  "clientReview",
  "approvalGate"
]);

const SINK_TYPES = new Set(["finishedGoods", "scrapSink", "deliverableRelease"]);

function clone(value) {
  return structuredClone(value);
}

function routeMap(connectors = []) {
  return connectors.reduce((map, connector) => {
    if (!map.has(connector.from)) map.set(connector.from, []);
    map.get(connector.from).push(connector);
    return map;
  }, new Map());
}

function pickConnector(connectors = [], token, rng) {
  if (!connectors.length) return null;
  const sorted = [...connectors].sort((a, b) => (a.priority || 0) - (b.priority || 0));
  const conditional = sorted.find((connector) => {
    if (!connector.condition || connector.condition === "any") return false;
    if (connector.condition === "failed") return token.qualityState === "failed";
    if (connector.condition === "passed") return token.qualityState !== "failed";
    if (connector.condition === token.productType) return true;
    return false;
  });
  if (conditional) return conditional;

  const probabilistic = sorted
    .map((connector) => ({ connector, probability: clampProbability(connector.probability) }))
    .filter((item) => item.probability > 0);
  if (probabilistic.length) {
    const roll = rng.next();
    let total = 0;
    for (const item of probabilistic) {
      total += item.probability;
      if (roll <= total) return item.connector;
    }
  }
  return sorted[0];
}

function objectProcessSpec(object, tokenType) {
  const stationSpec = tokenType?.processTimes?.[object.id];
  return stationSpec || object.properties?.processTime || { distribution: "constant", value: 10 };
}

function objectCapacity(object) {
  return Math.max(1, Number(object.properties?.capacity || object.properties?.operators || 1));
}

function objectCalendar(object, scenario) {
  const calendarId = object.properties?.calendarId || "standard";
  return scenario.calendars?.find((calendar) => calendar.id === calendarId) || scenario.calendars?.[0] || {};
}

function requirementsForToken(object, tokenType, token) {
  const tokenRequirements = token?.materialsConsumed ? [] : tokenType?.materialRequirements || [];
  return [...tokenRequirements, ...(object.properties?.materialRequirements || [])];
}

function createStationState(objects) {
  return objects.reduce((states, object) => {
    states[object.id] = {
      id: object.id,
      label: object.label,
      type: object.type,
      capacity: objectCapacity(object),
      queue: [],
      active: [],
      busyTime: 0,
      idleTime: 0,
      downtimeTime: 0,
      blockedTime: 0,
      offShiftTime: 0,
      completed: 0,
      failures: 0,
      batches: 0,
      maxQueue: 0,
      lastClock: 0,
      down: false
    };
    return states;
  }, {});
}

function makeMetrics(scenario, settings = {}) {
  return {
    scenarioName: scenario.scenarioName,
    startedAt: new Date().toISOString(),
    seed: settings.seed || scenario.simulation?.seed || 12345,
    throughput: 0,
    scrapCount: 0,
    reworkCount: 0,
    stockoutCount: 0,
    materialDelayTime: 0,
    processedEvents: 0,
    eventLimit: 0,
    eventLimitHit: false,
    completedTokens: [],
    tokenCount: 0,
    wipTrend: [],
    throughputTrend: [],
    queueTrend: [],
    inventoryTrend: [],
    timeline: [],
    events: []
  };
}

/**
 * Run one replication of a scenario. Single source of truth for the engine.
 *
 * Engine characteristics:
 * - Binary-heap future-event set with deterministic (time, class, sequence)
 *   ordering.
 * - Independent random substreams per stochastic source for reproducibility and
 *   common random numbers.
 * - Time-integrated station accounting (utilization / blocked / idle / down sum
 *   to the observation window), with optional warm-up truncation.
 * - Stochastic arrival processes, seizable resource pools, and Little's Law
 *   instrumentation.
 */
export function runSimulation(scenarioInput, options = {}) {
  const scenario = clone(scenarioInput);
  const settings = { ...(scenario.simulation || {}), ...(options.settings || {}) };
  const runDuration = Number(options.durationOverride || settings.runDuration || 960);
  const warmup = Math.max(0, Number(options.warmup ?? settings.warmupPeriod ?? 0));
  const observationWindow = Math.max(Number.EPSILON, runDuration - warmup);
  const eventLimit = Number(options.eventLimit || 5000);
  const seed = settings.seed || 12345;
  const streams = createStreams(seed);
  const routingStream = (id) => streams.stream(`routing:${id}`);
  const serviceStream = (id) => streams.stream(`service:${id}`);
  const qualityStream = (id) => streams.stream(`quality:${id}`);
  const downtimeStream = (id) => streams.stream(`downtime:${id}`);
  const arrivalStream = (id) => streams.stream(`arrival:${id}`);

  const objects = new Map((scenario.objects || []).map((object) => [object.id, object]));
  const routes = routeMap(scenario.connectors || []);
  const stationState = createStationState(scenario.objects || []);
  const pools = createResourcePools(scenario.resources || []);
  const arrivalCounters = new Map();
  const materials = new Map(
    (scenario.materials || []).map((material) => [
      material.id,
      {
        ...material,
        inventory: Number(material.startingInventory || 0),
        inbound: [],
        lateDeliveries: 0,
        stockouts: 0
      }
    ])
  );
  const metrics = makeMetrics(scenario, settings);
  const queue = new EventQueue();
  const blocked = [];
  let clock = 0;
  let accountClock = 0;
  let wipLevel = 0;
  let wipIntegral = 0;
  let tokenSerial = 0;
  let arrivalsInWindow = 0;

  function schedule(time, type, payload = {}) {
    if (!Number.isFinite(time) || time > runDuration * 2) return;
    queue.push(Math.max(0, time), type, payload, EVENT_PRIORITY[type] ?? 5);
  }

  function pushEvent(type, detail = {}) {
    metrics.events.push({ time: clock, type, ...detail });
  }

  function stationMetrics(id) {
    return stationState[id];
  }

  // --- Time-integrated accounting -----------------------------------------
  // Advance every station's state-time integrals and the system WIP integral
  // from `accountClock` to `target`, crediting only the part of the interval
  // that falls inside the post-warm-up observation window.
  function advanceAccounting(target) {
    const from = accountClock;
    const to = target;
    if (to <= from) return;
    const windowStart = Math.max(from, warmup);
    const windowEnd = Math.min(to, runDuration);
    const dt = windowEnd - windowStart;
    if (dt > 0) {
      const sampleClock = windowStart + dt / 2;
      for (const state of Object.values(stationState)) {
        const object = objects.get(state.id);
        const calendar = object ? objectCalendar(object, scenario) : {};
        const onShift = object ? isWithinCalendar(sampleClock, calendar, settings) : true;
        const cap = Math.max(1, state.capacity);
        if (state.down) {
          state.downtimeTime += dt;
          continue;
        }
        if (!onShift) {
          state.offShiftTime += dt;
          continue;
        }
        const busyFraction = Math.min(1, state.active.length / cap);
        state.busyTime += busyFraction * dt;
        const freeFraction = 1 - busyFraction;
        if (freeFraction > 0) {
          if (state.queue.length > 0) state.blockedTime += freeFraction * dt;
          else state.idleTime += freeFraction * dt;
        }
      }
      for (const pool of pools.values()) {
        pool.busyTimeIntegral += pool.utilizationFraction * dt;
      }
      wipIntegral += wipLevel * dt;
    }
    accountClock = to;
  }

  function recordTimeline(token, object, type, start, end) {
    metrics.timeline.push({
      tokenId: token.id,
      tokenLabel: token.label,
      objectId: object.id,
      objectLabel: object.label,
      type,
      start,
      end
    });
  }

  function materialSnapshot() {
    metrics.inventoryTrend.push({
      time: clock,
      ...Object.fromEntries([...materials.values()].map((material) => [material.name, material.inventory]))
    });
  }

  function updateWipSnapshot() {
    const queueTotal = Object.values(stationState).reduce((sum, state) => sum + state.queue.length + state.active.length, 0);
    metrics.wipTrend.push({ time: clock, wip: queueTotal });
    metrics.throughputTrend.push({ time: clock, throughput: metrics.throughput });
    metrics.queueTrend.push({
      time: clock,
      ...Object.fromEntries(Object.values(stationState).map((state) => [state.label, state.queue.length]))
    });
    materialSnapshot();
  }

  function requestReorder(material) {
    if (!material || material.inventory > Number(material.reorderPoint ?? -1)) return;
    if (material.inbound.some((delivery) => delivery.time >= clock)) return;
    const deliveryTime = clock + Number(material.supplierLeadTime || 240) + Number(material.receivingDelay || 0);
    material.inbound.push({ time: deliveryTime, quantity: Number(material.reorderQuantity || 0) });
    schedule(deliveryTime, "material_delivery", { materialId: material.id });
    pushEvent("reorder", { materialId: material.id, quantity: material.reorderQuantity });
  }

  function aggregateRequirements(object, tokenType, tokens) {
    const totals = new Map();
    for (const token of tokens) {
      for (const requirement of requirementsForToken(object, tokenType, token)) {
        const current = totals.get(requirement.materialId) || 0;
        totals.set(requirement.materialId, current + Number(requirement.quantity || 1));
      }
    }
    return [...totals.entries()].map(([materialId, quantity]) => ({ materialId, quantity }));
  }

  function hasMaterials(object, tokenType, tokens) {
    for (const requirement of aggregateRequirements(object, tokenType, tokens)) {
      const material = materials.get(requirement.materialId);
      if (material && material.inventory < requirement.quantity) return false;
    }
    return true;
  }

  function consumeMaterials(object, tokenType, tokens) {
    for (const requirement of aggregateRequirements(object, tokenType, tokens)) {
      const material = materials.get(requirement.materialId);
      if (!material) continue;
      material.inventory -= requirement.quantity;
      requestReorder(material);
    }
    for (const token of tokens) token.materialsConsumed = true;
  }

  function blockForMaterial(object, token, tokenType) {
    blocked.push({ objectId: object.id, token, tokenType, since: clock });
    metrics.stockoutCount += 1;
    for (const requirement of aggregateRequirements(object, tokenType, [token])) {
      const material = materials.get(requirement.materialId);
      if (material) {
        material.stockouts += 1;
        requestReorder(material);
      }
    }
    pushEvent("stockout", { tokenId: token.id, objectId: object.id });
  }

  function tryBlockedTokens() {
    for (let i = blocked.length - 1; i >= 0; i -= 1) {
      const item = blocked[i];
      const object = objects.get(item.objectId);
      if (object && hasMaterials(object, item.tokenType, [item.token])) {
        blocked.splice(i, 1);
        metrics.materialDelayTime += clock - item.since;
        enqueueAtObject(item.objectId, item.token);
      }
    }
  }

  function nextObjectId(fromId, token) {
    const connector = pickConnector(routes.get(fromId) || [], token, routingStream(fromId));
    return connector?.to || null;
  }

  function completeToken(token, object) {
    token.completedAt = clock;
    token.exitObjectId = object.id;
    wipLevel = Math.max(0, wipLevel - 1);
    const counts = clock >= warmup;
    if (object.type !== "scrapSink") {
      if (counts) metrics.throughput += 1;
    } else if (counts) {
      metrics.scrapCount += 1;
    }
    metrics.completedTokens.push(token);
    recordTimeline(token, object, "exit", clock, clock);
    pushEvent("token_exit", { tokenId: token.id, objectId: object.id });
  }

  function routeFrom(objectId, token) {
    const object = objects.get(objectId);
    if (!object) return;
    if (SINK_TYPES.has(object.type)) {
      completeToken(token, object);
      return;
    }
    const targetId = nextObjectId(objectId, token);
    if (!targetId) {
      completeToken(token, object);
      return;
    }
    enqueueAtObject(targetId, token);
  }

  function retryResourceBlockedStations() {
    for (const object of objects.values()) {
      const state = stationState[object.id];
      if (state && state.queue.length > 0 && !state.down) startProcessing(object.id);
    }
  }

  function startProcessing(objectId) {
    const object = objects.get(objectId);
    const state = stationMetrics(objectId);
    if (!object || !state || state.down) return;
    if (!PROCESS_TYPES.has(object.type)) {
      while (state.queue.length) {
        const token = state.queue.shift();
        recordTimeline(token, object, object.type === "queue" ? "queue" : "pass", token.arrivedAtObject || clock, clock);
        routeFrom(objectId, token);
      }
      return;
    }
    const calendar = objectCalendar(object, scenario);
    if (!isWithinCalendar(clock, calendar, settings)) {
      schedule(nextCalendarOpen(clock, calendar, settings), "resource_check", { objectId });
      return;
    }

    const capacity = state.capacity;
    const resourceReqs = requirementsFor(object);
    while (state.active.length < capacity && state.queue.length) {
      const batchEnabled = Boolean(object.properties?.batchEnabled || object.type === "batchProcessor");
      const batchSize = batchEnabled ? Number(object.properties?.batchSize || 4) : 1;
      if (batchEnabled && state.queue.length < batchSize) {
        const oldest = state.queue[0];
        const waited = clock - (oldest.arrivedAtObject || clock);
        const maxWait = Number(object.properties?.maxBatchWait || 60);
        if (waited < maxWait) {
          schedule(clock + Math.max(1, maxWait - waited), "batch_wait_expired", { objectId });
          break;
        }
      }

      const previewSize = batchEnabled ? Math.min(batchSize, state.queue.length) : 1;
      const preview = state.queue.slice(0, previewSize);
      const tokenType = scenario.tokenTypes.find((type) => type.id === preview[0].productType);
      if (!hasMaterials(object, tokenType, preview)) {
        const batch = state.queue.splice(0, previewSize);
        for (const token of batch) blockForMaterial(object, token, tokenType);
        continue;
      }
      // Seize required resources atomically; if unavailable, stay queued and
      // wait for a release (the station is recorded as resource-blocked).
      if (!trySeizeAll(pools, resourceReqs)) break;

      const batch = state.queue.splice(0, previewSize);
      consumeMaterials(object, tokenType, batch);
      const duration = Math.max(0.1, sampleDistribution(objectProcessSpec(object, tokenType), serviceStream(objectId)));
      const end = clock + duration;
      const activity = { tokens: batch, startedAt: clock, endsAt: end, requirements: resourceReqs };
      state.active.push(activity);
      if (batch.length > 1) state.batches += 1;
      for (const token of batch) {
        recordTimeline(token, object, "process", clock, end);
      }
      schedule(end, "process_complete", { objectId, activity });
    }
  }

  function enqueueAtObject(objectId, token) {
    const object = objects.get(objectId);
    const state = stationMetrics(objectId);
    if (!object || !state) return;
    token.currentObjectId = objectId;
    token.arrivedAtObject = clock;
    state.queue.push(token);
    state.maxQueue = Math.max(state.maxQueue, state.queue.length);
    pushEvent("token_arrive", { tokenId: token.id, objectId });
    startProcessing(objectId);
  }

  function completeActivity(objectId, activity) {
    const object = objects.get(objectId);
    const state = stationMetrics(objectId);
    if (!object || !state) return;
    if (state.down) {
      schedule(clock + 1, "process_complete", { objectId, activity });
      return;
    }
    state.active = state.active.filter((item) => item !== activity);
    releaseAll(pools, activity.requirements || []);
    state.completed += activity.tokens.length;
    const tokenType = scenario.tokenTypes.find((type) => type.id === activity.tokens[0].productType);
    const failureProbability = Number(object.properties?.failureProbability ?? tokenType?.failureProbability ?? 0);
    const scrapProbability = Number(object.properties?.scrapProbability ?? tokenType?.scrapProbability ?? 0.2);
    const reworkProbability = Number(object.properties?.reworkProbability ?? tokenType?.reworkProbability ?? 0.6);
    const qStream = qualityStream(objectId);

    for (const token of activity.tokens) {
      token.qualityState = "passed";
      if (failureProbability > 0 && chance(failureProbability, qStream)) {
        state.failures += 1;
        token.qualityState = "failed";
        if (chance(scrapProbability, qStream)) {
          const scrapConnector = (routes.get(objectId) || []).find((connector) => connector.type === "scrap");
          if (scrapConnector) {
            enqueueAtObject(scrapConnector.to, token);
            continue;
          }
        }
        if (chance(reworkProbability, qStream)) {
          const reworkConnector = (routes.get(objectId) || []).find((connector) => connector.type === "rework");
          if (reworkConnector) {
            if (clock >= warmup) metrics.reworkCount += 1;
            enqueueAtObject(reworkConnector.to, token);
            continue;
          }
        }
        token.qualityState = "passed";
      }
      routeFrom(objectId, token);
    }
    startProcessing(objectId);
    if ((activity.requirements || []).length) retryResourceBlockedStations();
  }

  function createToken(tokenType) {
    tokenSerial += 1;
    metrics.tokenCount += 1;
    wipLevel += 1;
    if (clock >= warmup) arrivalsInWindow += 1;
    return {
      id: `T${String(tokenSerial).padStart(4, "0")}`,
      label: `${tokenType.label || tokenType.id} ${tokenSerial}`,
      productType: tokenType.id,
      priority: Number(tokenType.priority || 3),
      dueAt: clock + Number(tokenType.dueIn || 0),
      createdAt: clock,
      route: tokenType.route || []
    };
  }

  function interArrival(tokenType) {
    if (tokenType.arrivalDistribution) {
      return Math.max(0, sampleDistribution(tokenType.arrivalDistribution, arrivalStream(tokenType.id)));
    }
    return Number(tokenType.arrivalInterval || 60);
  }

  function scheduleArrivals() {
    for (const tokenType of scenario.tokenTypes || []) {
      const first = Number(tokenType.firstArrival || 0);
      arrivalCounters.set(tokenType.id, 0);
      schedule(first, "arrival", { tokenTypeId: tokenType.id });
    }
  }

  function scheduleDowntime() {
    for (const object of scenario.objects || []) {
      const downtime = object.properties?.downtime;
      if (!downtime) continue;
      for (const planned of downtime.scheduled || []) {
        schedule(Number(planned.start || 0), "downtime_start", {
          objectId: object.id,
          duration: Number(planned.duration || 30)
        });
      }
      if (downtime.randomEnabled && downtime.mtbf) {
        const dStream = downtimeStream(object.id);
        let t = sampleDistribution({ distribution: "exponential", mean: Number(downtime.mtbf) }, dStream);
        while (t < runDuration) {
          schedule(t, "downtime_start", {
            objectId: object.id,
            duration: Number(downtime.mttr || 30)
          });
          t += sampleDistribution({ distribution: "exponential", mean: Number(downtime.mtbf) }, dStream);
        }
      }
    }
  }

  scheduleArrivals();
  scheduleDowntime();
  schedule(0, "snapshot");

  let processed = 0;
  while (!queue.isEmpty() && processed < eventLimit) {
    const peeked = queue.peek();
    if (peeked.time > runDuration) break;
    advanceAccounting(peeked.time);
    const event = queue.pop();
    clock = event.time;
    processed += 1;

    if (event.type === "arrival") {
      const tokenType = scenario.tokenTypes.find((type) => type.id === event.payload.tokenTypeId);
      if (tokenType) {
        const count = (arrivalCounters.get(tokenType.id) || 0) + 1;
        arrivalCounters.set(tokenType.id, count);
        const token = createToken(tokenType);
        enqueueAtObject(tokenType.sourceId, token);
        const maxTokens = Number(tokenType.maxTokens ?? 10);
        if (count < maxTokens) {
          schedule(clock + interArrival(tokenType), "arrival", { tokenTypeId: tokenType.id });
        }
      }
    }
    if (event.type === "process_complete") {
      completeActivity(event.payload.objectId, event.payload.activity);
    }
    if (event.type === "resource_check" || event.type === "batch_wait_expired") {
      startProcessing(event.payload.objectId);
    }
    if (event.type === "material_delivery") {
      const material = materials.get(event.payload.materialId);
      const delivery = material?.inbound.shift();
      if (material && delivery) {
        material.inventory += Number(delivery.quantity || 0);
        pushEvent("material_delivery", { materialId: material.id, quantity: delivery.quantity });
        tryBlockedTokens();
      }
    }
    if (event.type === "downtime_start") {
      const state = stationMetrics(event.payload.objectId);
      if (state) {
        state.down = true;
        schedule(clock + Number(event.payload.duration || 0), "downtime_end", { objectId: event.payload.objectId });
        pushEvent("downtime_start", { objectId: event.payload.objectId });
      }
    }
    if (event.type === "downtime_end") {
      const state = stationMetrics(event.payload.objectId);
      if (state) {
        state.down = false;
        pushEvent("downtime_end", { objectId: event.payload.objectId });
        startProcessing(event.payload.objectId);
      }
    }
    if (event.type === "snapshot") {
      updateWipSnapshot();
      schedule(clock + Number(settings.reportingPeriod || 60), "snapshot");
    }
  }

  metrics.processedEvents = processed;
  metrics.eventLimit = eventLimit;
  metrics.eventLimitHit = processed >= eventLimit && Boolean(!queue.isEmpty() && queue.peek().time <= runDuration);

  const flushTo = metrics.eventLimitHit ? clock : runDuration;
  advanceAccounting(flushTo);
  clock = Math.min(clock, runDuration);
  updateWipSnapshot();

  const accountedWindow = Math.max(Number.EPSILON, Math.min(flushTo, runDuration) - warmup);
  const stationMetricsList = Object.values(stationState).map((state) => {
    const accounted = Math.max(
      Number.EPSILON,
      state.busyTime + state.idleTime + state.blockedTime + state.downtimeTime + state.offShiftTime
    );
    const utilization = Math.min(1, Math.max(0, state.busyTime / accounted));
    return {
      id: state.id,
      label: state.label,
      type: state.type,
      capacity: state.capacity,
      completed: state.completed,
      utilization,
      blockedFraction: Math.min(1, Math.max(0, state.blockedTime / accounted)),
      idleFraction: Math.min(1, Math.max(0, state.idleTime / accounted)),
      downtimeFraction: Math.min(1, Math.max(0, state.downtimeTime / accounted)),
      offShiftFraction: Math.min(1, Math.max(0, state.offShiftTime / accounted)),
      queueLength: state.queue.length,
      maxQueue: state.maxQueue,
      busyTime: state.busyTime,
      idleTime: state.idleTime,
      blockedTime: state.blockedTime,
      downtimeTime: state.downtimeTime,
      offShiftTime: state.offShiftTime,
      failures: state.failures,
      batches: state.batches
    };
  });
  const bottleneck = [...stationMetricsList]
    .filter((station) => PROCESS_TYPES.has(station.type))
    .sort((a, b) => b.utilization + b.maxQueue / 100 - (a.utilization + a.maxQueue / 100))[0];

  const completedInWindow = metrics.completedTokens.filter((token) => (token.completedAt ?? clock) >= warmup);
  const cycleTimes = completedInWindow.map((token) => (token.completedAt || clock) - token.createdAt);
  const averageCycleTime = cycleTimes.length
    ? cycleTimes.reduce((sum, value) => sum + value, 0) / cycleTimes.length
    : 0;

  const timeAvgWip = wipIntegral / accountedWindow;
  const departureRate = metrics.throughput / accountedWindow;
  const arrivalRate = arrivalsInWindow / accountedWindow;
  const predictedWip = departureRate * averageCycleTime;
  const littleLaw = {
    timeAverageWip: timeAvgWip,
    departureRate,
    arrivalRate,
    averageCycleTime,
    predictedWip,
    relativeError: timeAvgWip > 0 ? Math.abs(predictedWip - timeAvgWip) / timeAvgWip : 0
  };

  const resourceMetrics = [...pools.values()].map((pool) => ({
    id: pool.id,
    name: pool.name,
    capacity: pool.capacity,
    utilization: accountedWindow ? Math.min(1, pool.busyTimeIntegral / accountedWindow) : 0,
    seizeCount: pool.seizeCount,
    costPerHour: pool.costPerHour
  }));

  const objectById = new Map((scenario.objects || []).map((object) => [object.id, object]));
  const stationOperatingCost = stationMetricsList.reduce((sum, station) => {
    const costPerHour = Number(objectById.get(station.id)?.properties?.costPerHour || 0);
    return sum + (station.busyTime / 60) * costPerHour;
  }, 0);
  const resourceOperatingCost = resourceMetrics.reduce(
    (sum, pool) => sum + pool.utilization * pool.capacity * (accountedWindow / 60) * pool.costPerHour,
    0
  );
  const tokenCostPerUnit = Number(settings.tokenCostPerUnit || 0);
  const materialCostPerUnit = completedInWindow.reduce((sum, token) => {
    const tokenType = scenario.tokenTypes?.find((type) => type.id === token.productType);
    return sum + Number(tokenType?.unitCost || 0);
  }, 0);
  const costSummary = {
    stationOperatingCost,
    resourceOperatingCost,
    materialCostPerUnit,
    tokenCostPerUnit: tokenCostPerUnit * completedInWindow.length,
    totalOperatingCost:
      stationOperatingCost + resourceOperatingCost + materialCostPerUnit + tokenCostPerUnit * completedInWindow.length
  };

  return {
    scenarioName: scenario.scenarioName,
    runDuration,
    warmup,
    observationWindow,
    completedAt: new Date().toISOString(),
    settings,
    clock,
    metrics: {
      ...metrics,
      averageCycleTime,
      wip: metrics.wipTrend.at(-1)?.wip || 0,
      timeAverageWip: timeAvgWip,
      littleLaw,
      bottleneck,
      stationMetrics: stationMetricsList,
      resources: resourceMetrics,
      costSummary,
      materials: [...materials.values()].map((material) => ({
        id: material.id,
        name: material.name,
        inventory: material.inventory,
        reorderPoint: material.reorderPoint,
        reorderQuantity: material.reorderQuantity,
        inbound: material.inbound,
        stockouts: material.stockouts
      }))
    }
  };
}
