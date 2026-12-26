'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const drm = require('../../skills/playback-drm/assets/avplay-drm.js');
const { createFakeAVPlay } = require('../helpers/fake-avplay.js');

function opened() {
  const fake = createFakeAVPlay();
  fake.avplay.open('https://cdn.example.com/a.mpd');
  return fake;
}

test('PlayReady properties are sent once, as JSON, and omit what was not given', () => {
  const fake = opened();
  drm.playReady({ licenseUrl: 'https://license.example.com/pr', customData: 'abc' }).configure(fake.avplay);
  const [, type, op, param] = fake.calls.pop();
  assert.equal(type, 'PLAYREADY');
  assert.equal(op, 'SetProperties');
  assert.deepEqual(JSON.parse(param), { LicenseServer: 'https://license.example.com/pr', CustomData: 'abc' });
});

test('Widevine sends app session and data type together through SetProperties', () => {
  const fake = opened();
  drm.widevine({ appSession: 's1', dataType: 'MPEG-DASH', requestLicense() {} }).configure(fake.avplay);
  const [, type, op, param] = fake.calls.pop();
  assert.equal(type, 'WIDEVINE_CDM');
  assert.equal(op, 'SetProperties');
  assert.deepEqual(JSON.parse(param), { AppSession: 's1', DataType: 'MPEG-DASH' });
});

test('a Widevine challenge is answered with the license wrapped in PARAM_START_POSITION markers', () => {
  const fake = opened();
  let asked;
  const wv = drm.widevine({
    appSession: 's1', dataType: 'MPEG-DASH',
    requestLicense(challenge, reply) { asked = challenge; reply(null, 'TElDRU5TRQ=='); },
  });
  wv.configure(fake.avplay);
  wv.onDrmEvent('WIDEVINE_CDM', { name: 'Challenge', session_id: 'sess-9', challenge: 'Q0hBTA==' });
  assert.equal(asked, 'Q0hBTA==');
  assert.deepEqual(fake.calls.pop(), ['setDrm', 'WIDEVINE_CDM', 'widevine_license_data',
    'sess-9PARAM_START_POSITIONTElDRU5TRQ==PARAM_START_POSITION']);
});

test('a refused license is reported as a DRM error and nothing is installed', () => {
  const fake = opened();
  const errors = [];
  const wv = drm.widevine({
    appSession: 's1', dataType: 'MPEG-DASH',
    requestLicense(challenge, reply) { reply({ status: 403 }); },
    onError: (e) => errors.push(e),
  });
  wv.configure(fake.avplay);
  const before = fake.calls.length;
  wv.onDrmEvent('WIDEVINE_CDM', { name: 'Challenge', session_id: 'x', challenge: 'eA==' });
  assert.equal(fake.calls.length, before);
  assert.deepEqual(errors, [{ source: 'drm', code: 'LICENSE_REQUEST_FAILED', status: 403 }]);
});

test('DrmError events are reported with the code from the TV', () => {
  const errors = [];
  const wv = drm.widevine({ appSession: 's', dataType: 'MPEG-DASH', requestLicense() {}, onError: (e) => errors.push(e) });
  wv.configure(opened().avplay);
  wv.onDrmEvent('WIDEVINE_CDM', { name: 'DrmError', code: '6035', message: 'denied' });
  assert.deepEqual(errors, [{ source: 'drm', code: '6035', message: 'denied' }]);
});

test('base64 helpers round-trip binary data', () => {
  const bytes = new Uint8Array([0, 1, 250, 255]);
  assert.deepEqual(Array.from(drm.base64ToBytes(drm.bytesToBase64(bytes))), [0, 1, 250, 255]);
});

test('before Tizen 5.0 Widevine is set up with the three separate operations', () => {
  const fake = opened();
  drm.widevine({ appSession: 's1', dataType: 'MPEG-DASH', beforeTizen5: true, requestLicense() {} }).configure(fake.avplay);
  assert.deepEqual(fake.calls.slice(-3), [
    ['setDrm', 'WIDEVINE_CDM', 'Initialize', ''],
    ['setDrm', 'WIDEVINE_CDM', 'widevine_app_session', 's1'],
    ['setDrm', 'WIDEVINE_CDM', 'widevine_data_type', 'MPEG-DASH'],
  ]);
});

test('a license that arrives after the session was cancelled is not installed', () => {
  const fake = opened();
  let reply;
  const wv = drm.widevine({ appSession: 's1', dataType: 'MPEG-DASH', requestLicense(c, r) { reply = r; } });
  wv.configure(fake.avplay);
  wv.onDrmEvent('WIDEVINE_CDM', { name: 'Challenge', session_id: 'x', challenge: 'eA==' });
  wv.cancel();
  const before = fake.calls.length;
  reply(null, 'TElD');
  assert.equal(fake.calls.length, before);
});
