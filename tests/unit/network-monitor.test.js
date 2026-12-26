'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createNetworkMonitor } = require('../../skills/playback-drm/assets/network-monitor.js');
const { FakeEventTarget } = require('../helpers/fake-dom.js');
const { createFakeTimers } = require('../helpers/fake-timers.js');

function tizenWindow(connected) {
  const net = { listener: null, removed: [] };
  return {
    net,
    win: {
      webapis: {
        network: {
          NetworkState: { LAN_CABLE_ATTACHED: 1, GATEWAY_DISCONNECTED: 5, GATEWAY_CONNECTED: 4 },
          isConnectedToGateway: () => connected,
          addNetworkStateChangeListener(fn) { net.listener = fn; return 7; },
          removeNetworkStateChangeListener(id) { net.removed.push(id); },
        },
      },
    },
  };
}

test('Tizen: gateway events change the state and unrelated events do not', () => {
  const timers = createFakeTimers();
  const { net, win } = tizenWindow(true);
  const seen = [];
  const monitor = createNetworkMonitor({ platform: 'tizen', win, timers, debounceMs: 0, onChange: (o) => seen.push(o) });
  monitor.start();
  assert.equal(monitor.isOnline(), true);
  net.listener(1);
  net.listener(5);
  timers.advance(0);
  assert.equal(monitor.isOnline(), false);
  net.listener(4);
  timers.advance(0);
  assert.deepEqual(seen, [false, true]);
  monitor.stop();
  assert.deepEqual(net.removed, [7]);
});

test('Tizen: starts offline when the gateway is not reachable', () => {
  const { win } = tizenWindow(false);
  const monitor = createNetworkMonitor({ platform: 'tizen', win, timers: createFakeTimers() });
  monitor.start();
  assert.equal(monitor.isOnline(), false);
});

test('Tizen: a missing privilege falls back to browser events instead of breaking startup', () => {
  const win = new FakeEventTarget();
  win.navigator = { onLine: true };
  win.webapis = { network: { isConnectedToGateway() { throw Object.assign(new Error(), { name: 'SecurityError' }); } } };
  const monitor = createNetworkMonitor({ platform: 'tizen', win, timers: createFakeTimers() });
  monitor.start();
  assert.equal(monitor.isOnline(), true);
  assert.equal(win.listenerCount('offline'), 1);
});

function webosWindow(userAgent) {
  const luna = { requests: [], cancelled: 0 };
  const win = {
    navigator: { userAgent: userAgent || 'Web0S Chrome/94.0', onLine: true },
    webOS: { service: { request(uri, params) { luna.requests.push([uri, params]); return { cancel() { luna.cancelled += 1; } }; } } },
  };
  return { luna, win };
}

test('webOS: subscribes to connection manager and reads isInternetConnectionAvailable', () => {
  const timers = createFakeTimers();
  const { luna, win } = webosWindow();
  const seen = [];
  const monitor = createNetworkMonitor({ platform: 'webos', win, timers, debounceMs: 0, onChange: (o) => seen.push(o) });
  monitor.start();
  const [uri, params] = luna.requests[0];
  assert.equal(uri, 'luna://com.palm.connectionmanager');
  assert.equal(params.method, 'getStatus');
  assert.deepEqual(params.parameters, { subscribe: true });
  params.onSuccess({ isInternetConnectionAvailable: false });
  timers.advance(0);
  assert.deepEqual(seen, [false]);
  monitor.stop();
  assert.equal(luna.cancelled, 1);
});

test('webOS 3.x uses the other service URI because subscriptions fail on the default one', () => {
  const { luna, win } = webosWindow('Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/38.0.2125.122');
  createNetworkMonitor({ platform: 'webos', win, timers: createFakeTimers() }).start();
  assert.equal(luna.requests[0][0], 'luna://com.webos.service.connectionmanager');
});

test('browser: uses online and offline events', () => {
  const timers = createFakeTimers();
  const win = new FakeEventTarget();
  win.navigator = { onLine: true };
  const seen = [];
  const monitor = createNetworkMonitor({ platform: 'browser', win, timers, debounceMs: 0, onChange: (o) => seen.push(o) });
  monitor.start();
  win.emit('offline');
  timers.advance(0);
  win.emit('online');
  timers.advance(0);
  assert.deepEqual(seen, [false, true]);
  monitor.stop();
  assert.equal(win.listenerCount(), 0);
});

test('a drop shorter than the debounce time is not reported', () => {
  const timers = createFakeTimers();
  const { net, win } = tizenWindow(true);
  const seen = [];
  createNetworkMonitor({ platform: 'tizen', win, timers, debounceMs: 2000, onChange: (o) => seen.push(o) }).start();
  net.listener(5);
  timers.advance(500);
  net.listener(4);
  timers.advance(5000);
  assert.deepEqual(seen, []);
});

test('Tizen: losing the internet behind a working router also counts as offline', () => {
  const timers = createFakeTimers();
  const { net, win } = tizenWindow(true);
  win.webapis.network.NetworkState.INTERNET_CONNECTED = 0;
  win.webapis.network.NetworkState.INTERNET_DISCONNECTED = 9;
  const seen = [];
  createNetworkMonitor({ platform: 'tizen', win, timers, debounceMs: 0, onChange: (o) => seen.push(o) }).start();
  net.listener(9);
  timers.advance(0);
  net.listener(0);
  timers.advance(0);
  assert.deepEqual(seen, [false, true]);
});
