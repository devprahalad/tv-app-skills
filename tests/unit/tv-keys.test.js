'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const keys = require('../../skills/remote-focus/assets/tv-keys.js');

function fakeTizen(supported) {
  const registered = [];
  return {
    registered,
    tizen: {
      tvinputdevice: {
        getSupportedKeys: () => supported,
        registerKey(name) {
          if (name === 'Broken') throw new Error('UnknownError');
          registered.push(name);
        },
        unregisterKey(name) { registered.splice(registered.indexOf(name), 1); },
      },
    },
  };
}

test('detects Tizen from the tizen global, webOS from either system object or the user agent', () => {
  assert.equal(keys.detectPlatform({ tizen: {}, navigator: { userAgent: '' } }), 'tizen');
  assert.equal(keys.detectPlatform({ webOSSystem: {}, navigator: { userAgent: '' } }), 'webos');
  assert.equal(keys.detectPlatform({ PalmSystem: {}, navigator: { userAgent: '' } }), 'webos');
  assert.equal(keys.detectPlatform({ navigator: { userAgent: 'Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/79' } }), 'webos');
  assert.equal(keys.detectPlatform({ navigator: { userAgent: 'Mozilla/5.0 Chrome/130' } }), 'browser');
});

test('maps the back key per platform: 10009 on Tizen, 461 on webOS', () => {
  const tizen = keys.createKeyMap({ platform: 'tizen' });
  const webos = keys.createKeyMap({ platform: 'webos' });
  assert.equal(tizen.actionFor({ keyCode: 10009 }), 'back');
  assert.equal(tizen.actionFor({ keyCode: 461 }), null);
  assert.equal(webos.actionFor({ keyCode: 461 }), 'back');
  assert.equal(webos.actionFor({ keyCode: 10009 }), null);
});

test('maps arrows and OK on every platform', () => {
  for (const platform of ['tizen', 'webos', 'browser']) {
    const map = keys.createKeyMap({ platform });
    assert.deepEqual([37, 38, 39, 40, 13].map((c) => map.actionFor({ keyCode: c })), ['left', 'up', 'right', 'down', 'enter']);
  }
});

test('desktop browsers use Escape for back so the app can be developed without a TV', () => {
  assert.equal(keys.createKeyMap({ platform: 'browser' }).actionFor({ keyCode: 27 }), 'back');
  assert.equal(keys.createKeyMap({ platform: 'tizen' }).actionFor({ keyCode: 27 }), null);
});

test('registers only keys the TV reports as supported and lists the rest as skipped', () => {
  const f = fakeTizen([{ name: 'MediaPlayPause', code: 10252 }, { name: 'ColorF0Red', code: 403 }]);
  const map = keys.createKeyMap({ platform: 'tizen', tizen: f.tizen });
  const result = map.register(['MediaPlayPause', 'ColorF0Red', 'MediaTrackNext']);
  assert.deepEqual(f.registered, ['MediaPlayPause', 'ColorF0Red']);
  assert.deepEqual(result, { registered: ['MediaPlayPause', 'ColorF0Red'], skipped: ['MediaTrackNext'] });
});

test('never registers Exit, even when asked to and supported', () => {
  const f = fakeTizen([{ name: 'Exit', code: 10182 }]);
  const result = keys.createKeyMap({ platform: 'tizen', tizen: f.tizen }).register(['Exit']);
  assert.deepEqual(f.registered, []);
  assert.deepEqual(result.skipped, ['Exit']);
});

test('uses the code reported by the TV when it differs from the documented one', () => {
  const f = fakeTizen([{ name: 'MediaPlayPause', code: 99999 }]);
  const map = keys.createKeyMap({ platform: 'tizen', tizen: f.tizen });
  map.register(['MediaPlayPause']);
  assert.equal(map.actionFor({ keyCode: 99999 }), 'playpause');
});

test('a key that fails to register does not stop the others', () => {
  const f = fakeTizen([{ name: 'Broken', code: 1 }, { name: 'Info', code: 457 }]);
  const result = keys.createKeyMap({ platform: 'tizen', tizen: f.tizen }).register(['Broken', 'Info']);
  assert.deepEqual(result, { registered: ['Info'], skipped: ['Broken'] });
});

test('register is a no-op on webOS, where keys are delivered without registration', () => {
  const map = keys.createKeyMap({ platform: 'webos' });
  assert.deepEqual(map.register(['MediaPlay']), { registered: [], skipped: ['MediaPlay'] });
  assert.equal(map.actionFor({ keyCode: 415 }), 'play');
});

test('unregisterAll releases every key this map registered', () => {
  const f = fakeTizen([{ name: 'Info', code: 457 }, { name: 'Guide', code: 458 }]);
  const map = keys.createKeyMap({ platform: 'tizen', tizen: f.tizen });
  map.register(['Info', 'Guide']);
  map.unregisterAll();
  assert.deepEqual(f.registered, []);
});

test('digits map to digit actions on the TV platforms', () => {
  const map = keys.createKeyMap({ platform: 'webos' });
  assert.equal(map.actionFor({ keyCode: 48 }), '0');
  assert.equal(map.actionFor({ keyCode: 57 }), '9');
});

test('IME done and cancel are distinct from enter and back on Tizen', () => {
  const map = keys.createKeyMap({ platform: 'tizen' });
  assert.equal(map.actionFor({ keyCode: 65376 }), 'ime-done');
  assert.equal(map.actionFor({ keyCode: 65385 }), 'ime-cancel');
});
