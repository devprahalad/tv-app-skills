'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createRecovery, createStallWatchdog, classify } = require('../../skills/playback-drm/assets/playback-recovery.js');
const { createFakeTimers } = require('../helpers/fake-timers.js');

function setup(overrides) {
  const timers = createFakeTimers();
  const log = { retries: [], fatal: [], waiting: 0 };
  let online = true;
  const recovery = createRecovery(Object.assign({
    timers, maxRetries: 3, baseDelayMs: 1000, maxDelayMs: 8000, stableAfterMs: 30000,
    isOnline: () => online,
    onRetry: (positionMs, attempt) => log.retries.push([timers.now(), positionMs, attempt]),
    onFatal: (e) => log.fatal.push(e),
    onWaitingForNetwork: () => { log.waiting += 1; },
  }, overrides));
  return { timers, log, recovery, setOnline: (v) => { online = v; } };
}
const NET = { source: 'avplay', code: 'PLAYER_ERROR_CONNECTION_FAILED', positionMs: 61000 };

test('classifies errors by what can be done about them', () => {
  assert.equal(classify({ code: 'PLAYER_ERROR_CONNECTION_FAILED' }), 'network');
  assert.equal(classify({ code: 'InvalidAccessError' }), 'network');
  assert.equal(classify({ code: 'MEDIA_ERR_NETWORK' }), 'network');
  assert.equal(classify({ code: 'STALLED' }), 'network');
  assert.equal(classify({ code: 'PLAYER_ERROR_NOT_SUPPORTED_FORMAT' }), 'unsupported');
  assert.equal(classify({ code: 'MEDIA_ERR_DECODE' }), 'decode');
  assert.equal(classify({ source: 'drm', code: '6035' }), 'drm');
  assert.equal(classify({ code: 'PLAYER_ERROR_GENEREIC' }), 'unknown');
  assert.equal(classify({ code: 'something new' }), 'unknown');
});

test('network errors retry with doubling delays from the failed position', () => {
  const { timers, log, recovery } = setup();
  recovery.handleError(NET);
  timers.advance(1000);
  recovery.handleError(NET);
  timers.advance(2000);
  recovery.handleError(NET);
  timers.advance(4000);
  assert.deepEqual(log.retries, [[1000, 61000, 1], [3000, 61000, 2], [7000, 61000, 3]]);
  assert.deepEqual(log.fatal, []);
});

test('after the last retry the error is fatal and names its category', () => {
  const { timers, log, recovery } = setup({ maxRetries: 1 });
  recovery.handleError(NET);
  timers.advance(1000);
  recovery.handleError(NET);
  assert.deepEqual(log.fatal, [{ category: 'network', error: NET }]);
});

test('delays never exceed the maximum', () => {
  const { timers, log, recovery } = setup({ maxRetries: 6, maxDelayMs: 3000 });
  for (let i = 0; i < 4; i++) { recovery.handleError(NET); timers.advance(3000); }
  assert.deepEqual(log.retries.map((r) => r[0]), [1000, 5000, 9000, 12000]);
});

test('unsupported content fails at once, because retrying cannot help', () => {
  const { timers, log, recovery } = setup();
  recovery.handleError({ source: 'html5', code: 'PLAYER_ERROR_NOT_SUPPORTED_FILE', positionMs: 0 });
  assert.equal(log.fatal[0].category, 'unsupported');
  assert.equal(timers.pendingCount(), 0);
});

test('DRM errors are fatal by default so the app can refresh entitlement', () => {
  const { log, recovery } = setup();
  recovery.handleError({ source: 'drm', code: '6035' });
  assert.equal(log.fatal[0].category, 'drm');
});

test('while offline no attempt is spent; the retry happens when the network returns', () => {
  const { timers, log, recovery, setOnline } = setup();
  setOnline(false);
  recovery.handleError(NET);
  timers.advance(600000);
  assert.deepEqual(log.retries, []);
  assert.equal(log.waiting, 1);
  setOnline(true);
  recovery.networkRestored();
  timers.advance(1000);
  assert.deepEqual(log.retries, [[601000, 61000, 1]]);
});

test('networkRestored without a waiting error does nothing', () => {
  const { timers, log, recovery } = setup();
  recovery.networkRestored();
  timers.advance(60000);
  assert.deepEqual(log.retries, []);
});

test('the retry budget refills only after playback has been stable for a while', () => {
  const { timers, log, recovery } = setup({ maxRetries: 1 });
  recovery.handleError(NET);
  timers.advance(1000);
  recovery.playbackStarted();
  timers.advance(30000);
  recovery.handleError(NET);
  timers.advance(1000);
  assert.equal(log.retries.length, 2);
  recovery.playbackStarted();
  timers.advance(5000);
  recovery.handleError(NET);
  assert.equal(log.fatal.length, 1);
});

test('cancel drops a scheduled retry when the user leaves the player', () => {
  const { timers, log, recovery } = setup();
  recovery.handleError(NET);
  recovery.cancel();
  timers.advance(60000);
  assert.deepEqual(log.retries, []);
});

test('the watchdog reports a stall when the position stops moving while playing', () => {
  const timers = createFakeTimers();
  let position = 0;
  let stalls = 0;
  const dog = createStallWatchdog({ timers, timeoutMs: 15000, intervalMs: 1000, getPosition: () => position, isPlaying: () => true, onStall: () => { stalls += 1; } });
  dog.start();
  for (let i = 0; i < 20; i++) { position += 1000; timers.advance(1000); }
  assert.equal(stalls, 0);
  timers.advance(16000);
  assert.equal(stalls, 1);
  timers.advance(60000);
  assert.equal(stalls, 1);
});

test('the watchdog ignores time spent paused', () => {
  const timers = createFakeTimers();
  let playing = false;
  let stalls = 0;
  const dog = createStallWatchdog({ timers, timeoutMs: 15000, intervalMs: 1000, getPosition: () => 5000, isPlaying: () => playing, onStall: () => { stalls += 1; } });
  dog.start();
  timers.advance(60000);
  playing = true;
  timers.advance(10000);
  assert.equal(stalls, 0);
  dog.stop();
  timers.advance(60000);
  assert.equal(stalls, 0);
  assert.equal(timers.pendingCount(), 0);
});
