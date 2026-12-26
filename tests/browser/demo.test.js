'use strict';
const { test, describe, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { needsBrowser, launch } = require('../helpers/browser');
const { ROOT } = require('../helpers/repo');

const STREAM = 'https://stream.example.com/film.webm';

/** Records four seconds of video in the browser, so that no media file is needed in the repository. */
async function recordFilm(browser) {
  const page = await browser.newPage();
  const base64 = await page.evaluate(() => new Promise((resolve) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 180 });
    const context = canvas.getContext('2d');
    let step = 0;
    const paint = setInterval(() => { context.fillStyle = `hsl(${(step += 9) % 360} 60% 50%)`; context.fillRect(0, 0, 320, 180); }, 40);
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm' });
    recorder.ondataavailable = (event) => {
      clearInterval(paint);
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(event.data);
    };
    recorder.start();
    setTimeout(() => recorder.stop(), 4000);
  }));
  await page.close();
  return Buffer.from(base64, 'base64');
}

describe('demo app', needsBrowser, () => {
  let browser;
  let out;
  let film;
  let page;
  let problems;

  before(async () => {
    out = fs.mkdtempSync(path.join(os.tmpdir(), 'tvs-demo-'));
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-demo.js'), '--out', out]);
    browser = await launch();
    film = await recordFilm(browser);
  });
  after(async () => { await browser?.close(); fs.rmSync(out, { recursive: true, force: true }); });

  beforeEach(async () => {
    problems = [];
    page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', (error) => problems.push(error.message));
    await page.addInitScript((url) => { window.DEMO_STREAM = { url, mimeType: 'video/webm' }; }, STREAM);
  });
  afterEach(async () => { await page.close(); });

  const serveFilm = () => page.route(STREAM, (route) => route.fulfill({ contentType: 'video/webm', body: film }));
  const open = (platform) => page.goto(pathToFileURL(path.join(out, platform, 'index.html')).href);
  const press = async (...names) => { for (const name of names) await page.keyboard.press(name); };
  const focus = () => page.evaluate(() => document.activeElement.getAttribute('data-focus-key') || document.activeElement.getAttribute('aria-label'));
  const visible = (id) => page.locator(`#${id}`).isVisible();
  const waitText = (id, text) => page.waitForFunction(([i, t]) => document.getElementById(i).textContent.includes(t), [id, text]);

  test('rails: keeps the focused card visible, remembers the column, few nodes', async () => {
    await open('webos');
    await press('ArrowDown', ...Array(20).fill('ArrowRight'));
    const first = await focus();
    await page.waitForTimeout(300);
    const box = await page.evaluate(() => (({ left, right }) => ({ left, right }))(document.activeElement.getBoundingClientRect()));
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.rails, .rail-view')].map((node) => node.scrollLeft + node.scrollTop).filter(Boolean)), [], 'only transforms move the rails');
    assert.ok(box.left >= 80 && box.right <= 1920, JSON.stringify(box));
    await press('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp');
    assert.equal(await focus(), first, 'back in the first row on the same card');
    assert.ok(await page.evaluate(() => document.querySelectorAll('.card').length) <= 40);
    assert.deepEqual(problems, []);
  });

  test('details: Back returns to the card that was opened', async () => {
    await open('webos');
    await press('ArrowDown', 'ArrowRight', 'ArrowRight');
    const card = await focus();
    await press('Enter');
    assert.ok(await visible('details'));
    assert.equal(await focus(), 'details-play');
    await press('Escape');
    assert.ok(await visible('home'));
    assert.equal(await focus(), card);
  });

  test('exit dialog: keeps the focus inside, Back means stay', async () => {
    await open('webos');
    await press('ArrowDown', 'Escape');
    assert.ok(await visible('dialog'));
    await press('ArrowRight', 'ArrowRight', 'ArrowDown');
    assert.equal(await focus(), 'dialog-1');
    await press('Escape');
    assert.ok(!(await visible('dialog')));
    assert.match(await focus(), /min$/, 'the card has the focus again');
  });

  test('player: plays, pauses, hides and returns, continues at the old position', async () => {
    await serveFilm();
    await open('webos');
    await press('ArrowDown', 'Enter', 'Enter');
    await waitText('player-toggle', 'Pause');
    await page.waitForFunction(() => document.getElementById('video').currentTime > 0.5);
    await press('Enter');
    await waitText('player-toggle', 'Play');
    await press('Escape');
    assert.equal(await focus(), 'details-play');
    assert.equal(await page.evaluate(() => document.getElementById('video').getAttribute('src') || document.querySelectorAll('#video source').length), 0, 'the pipeline is released');
    assert.ok(await page.evaluate(() => Object.values(window.demoApp.positions)[0]) > 400);
    assert.deepEqual(problems, []);
  });

  test('player: a missing stream leads to a message, "Try again" works', async () => {
    await page.route(STREAM, (route) => route.fulfill({ status: 404, body: '' }));
    await open('webos');
    await press('ArrowDown', 'Enter', 'Enter');
    await page.waitForSelector('#dialog:not([hidden])', { timeout: 20000 });
    assert.equal(await focus(), 'dialog-0');
    await page.unroute(STREAM);
    await serveFilm();
    await press('Enter');
    await waitText('player-toggle', 'Pause');
    assert.ok(!(await visible('dialog')));
  });

  test('guide: moves in time and channels with few nodes', async () => {
    await open('webos');
    await press('ArrowRight', 'Enter');
    assert.ok(await visible('guide'));
    await press(...Array(40).fill('ArrowDown'), ...Array(8).fill('ArrowRight'));
    assert.match(await page.textContent('#guide-info'), /^Channel 41, /);
    assert.equal(await page.locator('.programme.focused').count(), 1);
    assert.ok(await page.locator('.programme.focused').isVisible());
    assert.ok(await page.evaluate(() => document.querySelectorAll('.programme').length) < 150);
    await press('Escape');
    assert.equal(await focus(), 'menu-guide');
  });

  test('login: arrows do not enter the fields, empty fields give a message', async () => {
    await open('webos');
    await press('ArrowRight', 'ArrowRight', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter');
    assert.match(await page.textContent('#login-message'), /both fields/);
    await page.evaluate(() => document.getElementById('email-box').focus());
    await press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'email');
    await page.keyboard.type('viewer@example.com');
    await press('Enter');
    await page.evaluate(() => document.getElementById('password').focus());
    await page.keyboard.type('secret');
    await press('Enter'); // Enter in the last field sends the form
    assert.ok(await visible('home'));
    assert.match(await page.textContent('#notice'), /viewer@example\.com/);
  });

  test('network: a message appears and disappears', async () => {
    await open('webos');
    await page.context().setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await waitText('notice', 'No network');
    await page.context().setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await waitText('notice', 'Connected');
  });

  test('no leak: 30 times details and guide leave no nodes behind', async () => {
    await open('webos');
    await press('ArrowDown');
    const count = () => page.evaluate(() => document.getElementsByTagName('*').length);
    await press('Enter', 'Escape', 'ArrowUp', 'ArrowRight', 'Enter', 'Escape', 'ArrowDown');
    const before = await count();
    for (let i = 0; i < 30; i += 1) await press('Enter', 'Escape', 'ArrowUp', 'ArrowRight', 'Enter', 'Escape', 'ArrowDown');
    assert.equal(await count(), before);
    assert.deepEqual(problems, []);
  });

  test('tizen build: uses AVPlay, registers keys, suspends and restores', async () => {
    await page.route('**/webapis.js', (route) => route.abort());
    await page.addInitScript(() => {
      // A stand-in that only records the calls. State rules are covered by the unit tests.
      const log = window.calls = [];
      let state = 'NONE';
      const next = { open: 'IDLE', prepareAsync: 'READY', play: 'PLAYING', pause: 'PAUSED', stop: 'IDLE', close: 'NONE' };
      const avplay = new Proxy({ getState: () => state, getCurrentTime: () => 5000, getDuration: () => 60000, getTotalTrackInfo: () => [] }, {
        get: (target, name) => target[name] || ((...args) => {
          log.push(name);
          if (next[name]) state = next[name];
          const done = args.find((argument) => typeof argument === 'function');
          if (done) setTimeout(done, 0);
        }),
      });
      window.webapis = { avplay,
        network: { NetworkState: {}, addNetworkStateChangeListener: () => 1, removeNetworkStateChangeListener() {}, getActiveConnectionType: () => 1 },
        appcommon: { AppCommonScreenSaverState: { SCREEN_SAVER_ON: 1, SCREEN_SAVER_OFF: 0 }, setScreenSaver: (value) => log.push(`saver${value}`) } };
      window.tizen = { tvinputdevice: { getSupportedKeys: () => [{ name: 'MediaPlayPause', code: 10252 }], registerKey: (name) => log.push(`key:${name}`), unregisterKey() {} } };
    });
    await open('tizen');
    await press('ArrowDown', 'Enter', 'Enter');
    await page.waitForFunction(() => window.calls.includes('play'));
    const calls = await page.evaluate(() => window.calls);
    assert.ok(calls.includes('key:MediaPlayPause'));
    assert.ok(calls.indexOf('open') < calls.indexOf('setDisplayRect') && calls.indexOf('setDisplayRect') < calls.indexOf('prepareAsync'));
    assert.ok(calls.includes('saver0'), 'the screen saver is off while playing');
    const hide = (hidden) => page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await hide(true);
    assert.ok((await page.evaluate(() => window.calls)).includes('suspend'));
    await hide(false);
    assert.ok((await page.evaluate(() => window.calls)).some((name) => /^restore/.test(name)));
    await press('Escape');
    assert.equal((await page.evaluate(() => window.calls)).filter((name) => /stop|close/.test(name)).pop(), 'close');
    assert.deepEqual(problems, []);
  });
});
