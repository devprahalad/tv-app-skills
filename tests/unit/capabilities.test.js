'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseEngine, detect } = require('../../skills/legacy-tv-support/assets/capabilities.js');

// User agents published by the manufacturers:
//   https://developer.samsung.com/smarttv/develop/guides/fundamentals/retrieving-platform-information.html
//   https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
const TIZEN = 'Mozilla/5.0 (SMART-TV; LINUX; Tizen ';
const WEBOS = 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/';
const KHTML = ' (KHTML, like Gecko) ';
const OFFICIAL = [
  ['Mozilla/5.0 (SMART-TV; Linux; Tizen 2.3) AppleWebkit/538.1' + KHTML + 'SamsungBrowser/1.0 TV Safari/538.1', 'webkit', 538, '2.3'],
  ['Mozilla/5.0 (SMART-TV; Linux; Tizen 2.4.0) AppleWebKit/538.1' + KHTML + 'Version/2.4.0 TV Safari/538.1', 'webkit', 538, '2.4'],
  [TIZEN + '3.0) AppleWebKit/538.1' + KHTML + 'Version/3.0 TV Safari/538.1', 'chromium', 47, '3.0'],
  [TIZEN + '4.0) AppleWebKit/537.36' + KHTML + 'Version/4.0 TV Safari/537.36', 'chromium', 56, '4.0'],
  [TIZEN + '5.0) AppleWebKit/537.36' + KHTML + 'Version/5.0 TV Safari/537.36', 'chromium', 63, '5.0'],
  [TIZEN + '5.5) AppleWebKit/537.36' + KHTML + '69.0.3497.106.1/5.5 TV Safari/537.36', 'chromium', 69, '5.5'],
  [TIZEN + '6.5) AppleWebKit/537.36' + KHTML + '85.0.4183.93/6.5 TV Safari/537.36', 'chromium', 85, '6.5'],
  [TIZEN + '10.0) AppleWebKit/537.36' + KHTML + '130.0.6723.116/10.0 TV Safari/537.36', 'chromium', 130, '10.0'],
  [WEBOS + '537.41' + KHTML + 'Large Screen WebAppManager Safari/537.41', 'webkit', 537, null],
  [WEBOS + '538.2' + KHTML + 'Large Screen WebAppManager Safari/538.2', 'webkit', 538, null],
  [WEBOS + '537.36' + KHTML + 'QtWebEngine/5.2.1 Chrome/38.0.2125.122 Safari/537.36 WebAppManager', 'chromium', 38, null],
  [WEBOS + '537.36' + KHTML + 'Chrome/132.0.6834.207 Safari/537.36 WebAppManager', 'chromium', 132, null],
];

test('reads the engine from the user agents Samsung and LG publish', () => {
  for (const [ua, name, major, tizen] of OFFICIAL) {
    assert.deepEqual(parseEngine(ua), { name, major, tizen }, ua);
  }
  assert.deepEqual(parseEngine(''), { name: 'unknown', major: 0, tizen: null });
});

const base = () => ({ navigator: { userAgent: '' }, document: { createElement: () => ({ style: {} }) } });

test('features come from the objects that exist, never from the user agent', () => {
  const win = base();
  win.navigator.userAgent = 'Chrome/120.0';
  assert.equal(detect(win).features.promise, false);
  win.Promise = Promise;
  win.fetch = () => {};
  win.MediaSource = function MediaSource() {};
  const f = detect(win).features;
  assert.deepEqual([f.promise, f.fetch, f.mse, f.eme], [true, true, true, false]);
});

test('CSS support is read from style properties when CSS.supports is missing', () => {
  const win = base();
  win.document.createElement = () => ({ style: { webkitFlex: '', transform: '' } });
  const css = detect(win).css;
  assert.equal(css.flex, 'prefixed');
  assert.equal(css.transform, 'standard');
  assert.equal(css.grid, 'none');
});

test('custom properties need CSS.supports to confirm them', () => {
  const win = base();
  assert.equal(detect(win).css.customProperties, false);
  win.CSS = { supports: (p) => p === '--a' };
  assert.equal(detect(win).css.customProperties, true);
});

test('the tier follows from missing features, not from the model year', () => {
  const legacy = base();
  assert.equal(detect(legacy).tier, 'legacy');
  const modern = base();
  modern.Promise = Promise;
  modern.fetch = () => {};
  modern.IntersectionObserver = function IO() {};
  modern.CSS = { supports: () => true };
  modern.document.createElement = () => ({ style: { flex: '', gridTemplateColumns: '', transform: '' } });
  assert.equal(detect(modern).tier, 'modern');
  delete modern.IntersectionObserver;
  assert.equal(detect(modern).tier, 'basic');
});
