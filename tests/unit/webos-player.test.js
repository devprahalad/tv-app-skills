'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createWebOSPlayer, sourceType } = require('../../skills/playback-drm/assets/webos-player.js');
const { FakeDocument } = require('../helpers/fake-dom.js');

function setup(playerOptions) {
  const doc = new FakeDocument();
  const video = doc.createElement('video');
  const log = { states: [], errors: [], buffering: [], ended: 0 };
  Object.assign(video, {
    currentTime: 0, duration: 600, paused: true, loads: [],
    seekable: { length: 0 },
    play() { video.paused = false; return video.playResult; },
    pause() { video.paused = true; },
    load() { video.loads.push(video.childNodes.length); },
  });
  const player = createWebOSPlayer(Object.assign({
    video,
    onState: (s) => log.states.push(s),
    onError: (e) => log.errors.push(e),
    onBuffering: (b) => log.buffering.push(b),
    onEnded: () => { log.ended += 1; },
  }, playerOptions));
  return { doc, video, player, log };
}
const HLS = { url: 'https://cdn.example.com/a.m3u8', mimeType: 'application/vnd.apple.mpegurl' };

test('mediaOption is encoded into the source type attribute', () => {
  const type = sourceType('application/vnd.apple.mpegurl', { option: { transmission: { playTime: { start: 90000 } } } });
  const [mime, encoded] = type.split(';mediaOption=');
  assert.equal(mime, 'application/vnd.apple.mpegurl');
  assert.deepEqual(JSON.parse(decodeURIComponent(encoded)), { option: { transmission: { playTime: { start: 90000 } } } });
  assert.ok(!/["{}\s]/.test(encoded));
});

test('a source without options keeps a plain MIME type', () => {
  assert.equal(sourceType('video/mp4', null), 'video/mp4');
});

test('resume uses mediaOption on webOS so the start position applies before the first segment loads', () => {
  const { video, player } = setup();
  player.load(Object.assign({ startMs: 90000 }, HLS));
  assert.match(video.firstChild.getAttribute('type'), /mediaOption=/);
  video.emit('loadedmetadata');
  assert.equal(video.currentTime, 0);
});

test('without mediaOption support resume sets currentTime once metadata is known', () => {
  const { video, player } = setup({ useMediaOption: false });
  player.load(Object.assign({ startMs: 90000 }, HLS));
  assert.equal(video.firstChild.getAttribute('type'), HLS.mimeType);
  video.emit('loadedmetadata');
  assert.equal(video.currentTime, 90);
});

test('switching streams removes the old source and calls load before adding the new one', () => {
  const { video, player } = setup();
  player.load(HLS);
  video.loads.length = 0;
  player.load({ url: 'https://cdn.example.com/b.m3u8', mimeType: HLS.mimeType });
  assert.deepEqual(video.loads, [0, 1]);
  assert.equal(video.childNodes.length, 1);
  assert.equal(video.firstChild.getAttribute('src'), 'https://cdn.example.com/b.m3u8');
});

test('an error on the source element is reported, because it does not reach the video element', () => {
  const { video, player, log } = setup();
  player.load(HLS);
  video.firstChild.emit('error');
  assert.deepEqual(log.errors, [{ source: 'html5', code: 'MEDIA_ERR_SRC_NOT_SUPPORTED', positionMs: 0 }]);
});

test('media errors are named and carry the last position', () => {
  const { video, player, log } = setup();
  player.load(HLS);
  video.currentTime = 61.5;
  video.emit('timeupdate');
  video.error = { code: 2 };
  video.currentTime = 0;
  video.emit('error');
  assert.deepEqual(log.errors, [{ source: 'html5', code: 'MEDIA_ERR_NETWORK', positionMs: 61500 }]);
});

test('an error before playback starts reports the requested resume position', () => {
  const { video, player, log } = setup();
  player.load(Object.assign({ startMs: 90000 }, HLS));
  video.error = { code: 2 };
  video.emit('error');
  assert.equal(log.errors[0].positionMs, 90000);
});

test('errors raised by releasing the element are ignored', () => {
  const { video, player, log } = setup();
  player.load(HLS);
  player.stop();
  video.error = { code: 4 };
  video.emit('error');
  assert.deepEqual(log.errors, []);
  assert.equal(log.states[log.states.length - 1], 'idle');
});

test('stop releases the decoder: no source, no src, load called', () => {
  const { video, player } = setup();
  player.load(HLS);
  player.stop();
  assert.equal(video.childNodes.length, 0);
  assert.equal(video.getAttribute('src'), null);
  assert.equal(video.loads[video.loads.length - 1], 0);
});

test('events drive state and buffering', () => {
  const { video, player, log } = setup();
  player.load(HLS);
  video.emit('waiting');
  video.emit('playing');
  video.emit('pause');
  assert.deepEqual(log.states, ['loading', 'playing', 'paused']);
  assert.deepEqual(log.buffering, [true, false]);
});

test('the pause event that precedes ended does not flash a paused state', () => {
  const { video, player, log } = setup();
  player.load(HLS);
  video.emit('playing');
  video.ended = true;
  video.emit('pause');
  video.emit('ended');
  assert.deepEqual(log.states, ['loading', 'playing', 'ended']);
  assert.equal(log.ended, 1);
});

test('live seeks are kept inside the seekable window', () => {
  const { video, player } = setup();
  player.load(HLS);
  video.duration = Infinity;
  video.seekable = { length: 1, start: () => 100, end: () => 400 };
  player.seek(50000);
  assert.equal(video.currentTime, 100);
  player.seek(900000);
  assert.equal(video.currentTime, 400);
});

test('a rejected play promise is not left unhandled, and old engines without promises work', async () => {
  const { video, player } = setup();
  video.playResult = Promise.reject(new Error('AbortError'));
  player.load(HLS);
  video.playResult = undefined;
  player.play();
  await new Promise((resolve) => setImmediate(resolve));
});

test('suspend releases the pipeline and restore reloads at the same position', () => {
  const { video, player, log } = setup();
  player.load(HLS);
  video.emit('playing');
  video.currentTime = 45;
  video.emit('timeupdate');
  player.suspend();
  assert.equal(video.childNodes.length, 0);
  assert.equal(log.states[log.states.length - 1], 'suspended');
  player.restore();
  assert.match(decodeURIComponent(video.firstChild.getAttribute('type')), /"start":45000/);
});

test('loading a paused source does not start playback', () => {
  const { video, player } = setup();
  player.load(Object.assign({ paused: true }, HLS));
  assert.equal(video.paused, true);
});

test('destroy removes every listener from the shared video element', () => {
  const { video, player } = setup();
  player.destroy();
  assert.equal(video.listenerCount(), 0);
});
