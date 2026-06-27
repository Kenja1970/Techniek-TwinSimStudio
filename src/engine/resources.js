/**
 * Seizable resource pools (operators, fixtures, cranes, inspectors, ...).
 *
 * A station can declare `resourceRequirements: [{ resourceId, quantity }]`. A
 * job may only start processing once it has *seized* every required unit from
 * the relevant pools; the units are *released* when processing completes. If a
 * pool cannot satisfy the request the job waits (the station is recorded as
 * resource-blocked), and freed units wake the longest-waiting station first.
 *
 * This is the same seize/delay/release abstraction used by FlexSim and Arena,
 * and it is what lets a single labour pool be shared across several machines.
 */

export class ResourcePool {
  constructor({ id, name, capacity = 1, calendarId = "standard", costPerHour = 0 } = {}) {
    this.id = id;
    this.name = name || id;
    this.capacity = Math.max(0, Number(capacity) || 0);
    this.calendarId = calendarId;
    this.costPerHour = Number(costPerHour) || 0;
    this.available = this.capacity;
    this.busyTimeIntegral = 0;
    this.seizeCount = 0;
  }

  canSeize(quantity = 1) {
    return this.available >= quantity;
  }

  seize(quantity = 1) {
    if (!this.canSeize(quantity)) return false;
    this.available -= quantity;
    this.seizeCount += 1;
    return true;
  }

  release(quantity = 1) {
    this.available = Math.min(this.capacity, this.available + quantity);
  }

  get inUse() {
    return this.capacity - this.available;
  }

  get utilizationFraction() {
    return this.capacity > 0 ? this.inUse / this.capacity : 0;
  }
}

export function createResourcePools(resources = []) {
  const pools = new Map();
  for (const resource of resources) {
    if (!resource?.id) continue;
    pools.set(resource.id, new ResourcePool(resource));
  }
  return pools;
}

export function requirementsFor(object) {
  const list = object?.properties?.resourceRequirements;
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => ({
      resourceId: item.resourceId,
      quantity: Math.max(1, Number(item.quantity) || 1)
    }))
    .filter((item) => item.resourceId);
}

/**
 * Atomically seize every requirement (all-or-nothing). Returns true and mutates
 * the pools when the full set is available, otherwise leaves pools untouched.
 */
export function trySeizeAll(pools, requirements) {
  if (!requirements.length) return true;
  for (const requirement of requirements) {
    const pool = pools.get(requirement.resourceId);
    if (!pool || !pool.canSeize(requirement.quantity)) return false;
  }
  for (const requirement of requirements) {
    pools.get(requirement.resourceId).seize(requirement.quantity);
  }
  return true;
}

export function releaseAll(pools, requirements) {
  for (const requirement of requirements) {
    const pool = pools.get(requirement.resourceId);
    if (pool) pool.release(requirement.quantity);
  }
}
