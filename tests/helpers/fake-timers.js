'use strict';
// Deterministic clock. Modules accept { setTimeout, clearTimeout, now } so tests never sleep.
function createFakeTimers() {
  let now = 0;
  let nextId = 1;
  const pending = new Map();
  return {
    now: () => now,
    setTimeout(fn, ms) {
      const id = nextId++;
      pending.set(id, { at: now + (ms || 0), fn });
      return id;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    pendingCount: () => pending.size,
    advance(ms) {
      const target = now + ms;
      for (;;) {
        let due = null;
        for (const [id, t] of pending) {
          if (t.at <= target && (due === null || t.at < due.at)) due = { id, at: t.at, fn: t.fn };
        }
        if (!due) break;
        pending.delete(due.id);
        now = due.at;
        due.fn();
      }
      now = target;
    },
  };
}
module.exports = { createFakeTimers };
