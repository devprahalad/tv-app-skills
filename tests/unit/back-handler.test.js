'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createBackHandler } = require('../../skills/remote-focus/assets/back-handler.js');

test('the most recently pushed handler runs first and only once per press', () => {
  const log = [];
  const back = createBackHandler({ platform: 'tizen', onRootBack: () => log.push('root') });
  back.push(() => { log.push('page'); });
  back.push(() => { log.push('modal'); });
  back.handle();
  assert.deepEqual(log, ['modal']);
});

test('returning false passes the press to the handler below', () => {
  const log = [];
  const back = createBackHandler({ platform: 'tizen', onRootBack: () => log.push('root') });
  back.push(() => { log.push('page'); });
  back.push(() => { log.push('modal'); return false; });
  back.handle();
  assert.deepEqual(log, ['modal', 'page']);
});

test('the function returned by push removes exactly that handler, in any order', () => {
  const log = [];
  const back = createBackHandler({ platform: 'tizen', onRootBack: () => log.push('root') });
  const removePage = back.push(() => { log.push('page'); });
  back.push(() => { log.push('modal'); return false; });
  removePage();
  removePage();
  back.handle();
  assert.deepEqual(log, ['modal', 'root']);
});

test('at the root on Tizen the app shows its own exit confirmation and does not exit by itself', () => {
  let exits = 0;
  let asked = 0;
  const tizen = { application: { getCurrentApplication: () => ({ exit: () => { exits += 1; } }) } };
  const back = createBackHandler({ platform: 'tizen', win: { tizen }, onRootBack: () => { asked += 1; } });
  back.handle();
  assert.equal(asked, 1);
  assert.equal(exits, 0);
  back.exit();
  assert.equal(exits, 1);
});

test('at the root on webOS platformBack decides between Home and the exit popup', () => {
  let calls = 0;
  const back = createBackHandler({ platform: 'webos', win: { webOS: { platformBack: () => { calls += 1; } } } });
  assert.equal(back.handle(), true);
  assert.equal(calls, 1);
});

test('an app-supplied root handler wins over platformBack on webOS', () => {
  let custom = 0;
  const win = { webOS: { platformBack: () => assert.fail('should not be called') } };
  const back = createBackHandler({ platform: 'webos', win, onRootBack: () => { custom += 1; } });
  back.handle();
  assert.equal(custom, 1);
});

test('handle reports false when nothing could handle the press', () => {
  assert.equal(createBackHandler({ platform: 'webos', win: {} }).handle(), false);
});

test('exit closes the window on webOS', () => {
  let closed = 0;
  createBackHandler({ platform: 'webos', win: { close: () => { closed += 1; } } }).exit();
  assert.equal(closed, 1);
});

test('a handler that pushes or removes during handling does not break the stack', () => {
  const log = [];
  const back = createBackHandler({ platform: 'tizen', onRootBack: () => log.push('root') });
  const remove = back.push(() => { remove(); log.push('closed'); });
  back.handle();
  back.handle();
  assert.deepEqual(log, ['closed', 'root']);
});
