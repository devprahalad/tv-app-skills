#!/usr/bin/env node
'use strict';
/*
 * Builds the demo app for both platforms: dist/tizen and dist/webos.
 *   node scripts/build-demo.js [--out <dir>]
 *
 * The modules are copied from skills/ and the manifests from templates/, so there is only one source for each.
 * LG's webOSTV.js is not part of this repository. Put it into examples/demo-app/vendor/ and it is included.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DEMO = path.join(ROOT, 'examples', 'demo-app');
const { version } = require('../package.json');

const SHARED = {
  'legacy-tv-support': ['polyfills', 'capabilities'],
  'remote-focus': ['tv-keys', 'focus-manager', 'back-handler', 'login-form'],
  'playback-drm': ['playback-recovery', 'network-monitor', 'app-lifecycle'],
  'tv-performance': ['cleanup-scope', 'image-loader', 'virtual-list', 'epg-grid'],
};
const LG_LIBRARY = path.join(DEMO, 'vendor', 'webOSTV.js');
const PLATFORMS = {
  tizen: {
    player: 'avplay-player',
    element: '<object id="av-player" type="application/avplayer"></object>',
    before: ['$WEBAPIS/webapis/webapis.js'],
    manifest(out) {
      const xml = fs.readFileSync(path.join(ROOT, 'templates/tizen/config.xml'), 'utf8')
        .replace(' version="1.0.0" viewmodes', ` version="${version}" viewmodes`)
        .replace('<name>My TV App</name>', '<name>TV App Skills Demo</name>')
        .replace('https://api.example.com', 'https://devstreaming-cdn.apple.com');
      fs.writeFileSync(path.join(out, 'config.xml'), xml);
      fs.copyFileSync(path.join(DEMO, 'icons/icon-512x423.png'), path.join(out, 'icon.png'));
    },
  },
  webos: {
    player: 'webos-player',
    element: '<video id="video"></video>',
    before: fs.existsSync(LG_LIBRARY) ? ['vendor/webOSTV.js'] : [],
    manifest(out) {
      const info = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/webos/appinfo.json'), 'utf8'));
      Object.assign(info, { id: 'com.example.tvappskills.demo', title: 'TV App Skills Demo', version, requiredACG: ['network.query'] });
      fs.writeFileSync(path.join(out, 'appinfo.json'), `${JSON.stringify(info, null, 2)}\n`);
      fs.copyFileSync(path.join(DEMO, 'icons/icon-80.png'), path.join(out, info.icon));
      fs.copyFileSync(path.join(DEMO, 'icons/icon-130.png'), path.join(out, info.largeIcon));
      if (fs.existsSync(LG_LIBRARY)) fs.cpSync(path.dirname(LG_LIBRARY), path.join(out, 'vendor'), { recursive: true });
    },
  },
};

function build(name, out) {
  const platform = PLATFORMS[name];
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'lib'), { recursive: true });
  for (const folder of ['css', 'js']) fs.cpSync(path.join(DEMO, folder), path.join(out, folder), { recursive: true });

  const modules = { ...SHARED, 'playback-drm': [...SHARED['playback-drm'], platform.player] };
  const scripts = [...platform.before];
  for (const [skill, names] of Object.entries(modules)) {
    for (const file of names) {
      fs.copyFileSync(path.join(ROOT, 'skills', skill, 'assets', `${file}.js`), path.join(out, 'lib', `${file}.js`));
      scripts.push(`lib/${file}.js`);
    }
  }
  const html = fs.readFileSync(path.join(DEMO, 'index.html'), 'utf8')
    .replace('<!-- build:player -->', () => platform.element)
    .replace('<!-- build:scripts -->', () => scripts.map((src) => `<script src="${src}"></script>`).join('\n  '));
  fs.writeFileSync(path.join(out, 'index.html'), html);
  platform.manifest(out);
  console.log(`${name}: ${path.relative(process.cwd(), out)}`);
}

const outIndex = process.argv.indexOf('--out');
const target = outIndex > 0 ? path.resolve(process.argv[outIndex + 1]) : path.join(ROOT, 'dist');
for (const name of Object.keys(PLATFORMS)) build(name, path.join(target, name));
if (!fs.existsSync(LG_LIBRARY)) console.log('webos: without webOSTV.js. Network status and Back on the first page need it on a TV.');
