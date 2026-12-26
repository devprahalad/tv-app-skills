'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createLifecycle } = require('../../skills/playback-drm/assets/app-lifecycle.js');
const { FakeDocument } = require('../helpers/fake-dom.js');

test('reports hidden and visible with the real time spent away', () => {
  const doc = new FakeDocument();
  let now = 1000;
  const log = [];
  createLifecycle({ win: { document: doc }, now: () => now, onHidden: () => log.push('hidden'), onVisible: (ms) => log.push(ms) }).start();
  doc.hidden = true;
  doc.emit('visibilitychange');
  now += 3600000;
  doc.hidden = false;
  doc.emit('visibilitychange');
  assert.deepEqual(log, ['hidden', 3600000]);
});

test('uses the webkit-prefixed event when that is all the engine has', () => {
  const doc = new FakeDocument();
  delete doc.hidden;
  doc.webkitHidden = false;
  const log = [];
  createLifecycle({ win: { document: doc }, onHidden: () => log.push('hidden') }).start();
  doc.webkitHidden = true;
  doc.emit('webkitvisibilitychange');
  assert.deepEqual(log, ['hidden']);
});

test('duplicate events do not repeat the callbacks', () => {
  const doc = new FakeDocument();
  const log = [];
  createLifecycle({ win: { document: doc }, onHidden: () => log.push('hidden'), onVisible: () => log.push('visible') }).start();
  doc.emit('visibilitychange');
  doc.hidden = true;
  doc.emit('visibilitychange');
  doc.emit('visibilitychange');
  assert.deepEqual(log, ['hidden']);
});

test('webOS launch and relaunch deliver their parameters; relaunch then activates the app', () => {
  const doc = new FakeDocument();
  const log = [];
  const win = { document: doc, webOSSystem: { activate: () => log.push('activate') } };
  createLifecycle({ win, handlesRelaunch: true, onLaunch: (p) => log.push(['launch', p]), onRelaunch: (p) => log.push(['relaunch', p]) }).start();
  doc.emit('webOSLaunch', { detail: { contentId: '1' } });
  doc.emit('webOSRelaunch', { detail: { contentId: '2' } });
  assert.deepEqual(log, [['launch', { contentId: '1' }], ['relaunch', { contentId: '2' }], 'activate']);
});

test('webOS 4.x and older activate through PalmSystem', () => {
  const doc = new FakeDocument();
  let activated = 0;
  createLifecycle({ win: { document: doc, PalmSystem: { activate: () => { activated += 1; } } }, handlesRelaunch: true }).start();
  doc.emit('webOSRelaunch', {});
  assert.equal(activated, 1);
});

test('stop removes the listeners', () => {
  const doc = new FakeDocument();
  const lifecycle = createLifecycle({ win: { document: doc } });
  lifecycle.start();
  lifecycle.stop();
  assert.equal(doc.listenerCount(), 0);
});
