/**
 * Binary min-heap future-event set (FES) for the discrete-event engine.
 *
 * The previous engine kept events in an array and called `Array.sort()` on
 * every insertion, which is O(n log n) per schedule and O(n^2 log n) over a
 * run. A binary heap gives O(log n) push/pop, so the engine scales to long
 * horizons and large models.
 *
 * Determinism is guaranteed by a total ordering on three keys:
 *   1. event time (ascending) - the simulation clock,
 *   2. event class priority (ascending) - so simultaneous events resolve in a
 *      fixed, physically sensible order (e.g. completions before arrivals),
 *   3. insertion sequence (ascending) - a monotonically increasing tie-break
 *      that removes any dependence on heap-array layout or JS engine internals.
 *
 * With a fixed seed and scenario, the exact event ordering is reproducible.
 */

export class EventQueue {
  constructor() {
    this.heap = [];
    this.sequence = 0;
  }

  get size() {
    return this.heap.length;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  peek() {
    return this.heap[0];
  }

  /**
   * @param {number} time simulation time the event fires
   * @param {string} type event class
   * @param {object} payload event data
   * @param {number} priority class-priority tie-break (lower fires first)
   */
  push(time, type, payload = {}, priority = 0) {
    const node = { time, type, payload, priority, seq: this.sequence++ };
    this.heap.push(node);
    this.#siftUp(this.heap.length - 1);
    return node;
  }

  pop() {
    const heap = this.heap;
    if (heap.length === 0) return undefined;
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      this.#siftDown(0);
    }
    return top;
  }

  #less(a, b) {
    if (a.time !== b.time) return a.time < b.time;
    if (a.priority !== b.priority) return a.priority < b.priority;
    return a.seq < b.seq;
  }

  #siftUp(index) {
    const heap = this.heap;
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.#less(heap[i], heap[parent])) {
        [heap[i], heap[parent]] = [heap[parent], heap[i]];
        i = parent;
      } else {
        break;
      }
    }
  }

  #siftDown(index) {
    const heap = this.heap;
    const n = heap.length;
    let i = index;
    while (true) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      let smallest = i;
      if (left < n && this.#less(heap[left], heap[smallest])) smallest = left;
      if (right < n && this.#less(heap[right], heap[smallest])) smallest = right;
      if (smallest === i) break;
      [heap[i], heap[smallest]] = [heap[smallest], heap[i]];
      i = smallest;
    }
  }
}

/**
 * Fixed class priorities so that, at an identical timestamp, the engine always
 * resolves events in a physically consistent order. Lower numbers fire first.
 * State-releasing events (completions, downtime end, deliveries) are processed
 * before state-consuming events (arrivals) so freed capacity is visible to new
 * demand within the same instant.
 */
export const EVENT_PRIORITY = {
  downtime_end: 0,
  process_complete: 1,
  material_delivery: 2,
  resource_release: 3,
  resource_check: 4,
  batch_wait_expired: 5,
  downtime_start: 6,
  arrival: 7,
  snapshot: 8
};
