'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ROOT, read } = require('../helpers/repo');

let out;
before(() => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), 'tvs-demo-'));
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-demo.js'), '--out', out]);
});
after(() => fs.rmSync(out, { recursive: true, force: true }));

const html = (platform) => fs.readFileSync(path.join(out, platform, 'index.html'), 'utf8');

for (const platform of ['tizen', 'webos']) {
  test(`${platform}: every local file in index.html exists`, () => {
    const files = [...html(platform).matchAll(/(?:src|href)="([^"$]+)"/g)].map((match) => match[1]).filter((file) => !/^(https?|data):|^#/.test(file));
    assert.ok(files.length > 5);
    for (const file of files) assert.ok(fs.existsSync(path.join(out, platform, file)), file);
  });
  test(`${platform}: modules are copies of the canonical files`, () => {
    for (const file of fs.readdirSync(path.join(out, platform, 'lib'))) {
      const source = ['remote-focus', 'playback-drm', 'legacy-tv-support', 'tv-performance'].map((skill) => path.join(ROOT, 'skills', skill, 'assets', file)).find(fs.existsSync);
      assert.equal(fs.readFileSync(path.join(out, platform, 'lib', file), 'utf8'), fs.readFileSync(source, 'utf8'));
    }
  });
  test(`${platform}: no ES modules, no placeholders`, () => assert.doesNotMatch(html(platform), /type="module"|crossorigin|<!-- *build:/));
}

test('each platform gets only its own manifest and player', () => {
  assert.ok(fs.existsSync(path.join(out, 'tizen/config.xml')) && !fs.existsSync(path.join(out, 'tizen/appinfo.json')));
  assert.ok(fs.existsSync(path.join(out, 'webos/appinfo.json')) && !fs.existsSync(path.join(out, 'webos/config.xml')));
  assert.match(html('tizen'), /\$WEBAPIS\/webapis\/webapis\.js/);
  assert.match(html('tizen'), /application\/avplayer/);
  assert.doesNotMatch(html('webos'), /webapis|avplayer/);
  assert.match(html('webos'), /<video/);
});

test('manifests come from the templates with the version of the project', () => {
  const { version } = JSON.parse(read('package.json'));
  const app = JSON.parse(fs.readFileSync(path.join(out, 'webos/appinfo.json'), 'utf8'));
  assert.equal(app.version, version);
  assert.deepEqual(app.requiredACG, ['network.query'], 'network-monitor.js asks the connection manager');
  assert.match(fs.readFileSync(path.join(out, 'tizen/config.xml'), 'utf8'), new RegExp(` version="${version}"`));
  for (const icon of [app.icon, app.largeIcon]) assert.ok(fs.existsSync(path.join(out, 'webos', icon)));
  assert.ok(fs.existsSync(path.join(out, 'tizen/icon.png')));
});
