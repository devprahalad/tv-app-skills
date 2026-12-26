'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createScope } = require('../../skills/tv-performance/assets/cleanup-scope.js');
const { FakeEventTarget } = require('../helpers/fake-dom.js');
const { createFakeTimers } = require('../helpers/fake-timers.js');

test('dispose removes listeners and stops timers and intervals', () => {
  const timers = createFakeTimers();
  const target = new FakeEventTarget();
  const scope = createScope({ timers });
  let ticks = 0;
  scope.on(target, 'keydown', () => {});
  scope.setTimeout(() => { ticks += 1; }, 1000);
  scope.setInterval(() => { ticks += 1; }, 100);
  timers.advance(250);
  scope.dispose();
  timers.advance(5000);
  assert.equal(ticks, 2);
  assert.equal(target.listenerCount(), 0);
  assert.equal(timers.pendingCount(), 0);
});

test('disposers run in reverse order, once', () => {
  const log = [];
  const scope = createScope();
  scope.add(() => log.push('first'));
  scope.add(() => log.push('second'));
  scope.dispose();
  scope.dispose();
  assert.deepEqual(log, ['second', 'first']);
});

test('one failing disposer does not prevent the others', () => {
  const log = [];
  const scope = createScope({ onError: (e) => log.push(e.message) });
  scope.add(() => log.push('ran'));
  scope.add(() => { throw new Error('boom'); });
  scope.dispose();
  assert.deepEqual(log, ['boom', 'ran']);
});

test('children are disposed with their parent but can also end earlier', () => {
  const log = [];
  const parent = createScope();
  const a = parent.child();
  const b = parent.child();
  a.add(() => log.push('a'));
  b.add(() => log.push('b'));
  a.dispose();
  parent.dispose();
  assert.deepEqual(log, ['a', 'b']);
});

test('adding to a disposed scope runs the disposer at once, so late async work cannot leak', () => {
  const log = [];
  const scope = createScope();
  scope.dispose();
  scope.add(() => log.push('late'));
  assert.deepEqual(log, ['late']);
});

test('guard drops callbacks that arrive after dispose', () => {
  const log = [];
  const scope = createScope();
  const callback = scope.guard((v) => log.push(v));
  callback(1);
  scope.dispose();
  callback(2);
  assert.deepEqual(log, [1]);
});

test('a finished timeout is forgotten, so a long-lived scope does not grow', () => {
  const timers = createFakeTimers();
  const scope = createScope({ timers });
  for (let i = 0; i < 50; i++) scope.setTimeout(() => {}, 10);
  timers.advance(20);
  assert.equal(scope.size(), 0);
});
