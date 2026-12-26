'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAVPlayPlayer } = require('../../skills/playback-drm/assets/avplay-player.js');
const { createFakeAVPlay } = require('../helpers/fake-avplay.js');

function setup(fakeOptions, playerOptions) {
  const fake = createFakeAVPlay(fakeOptions);
  const log = { states: [], errors: [], buffering: [], saver: [], ended: 0, tracks: [], subtitles: [] };
  const player = createAVPlayPlayer(Object.assign({
    avplay: fake.avplay,
    setScreenSaver: (on) => log.saver.push(on),
    onState: (s) => log.states.push(s),
    onError: (e) => log.errors.push(e),
    onBuffering: (b, p) => log.buffering.push([b, p]),
    onEnded: () => { log.ended += 1; },
    onTracks: (t) => log.tracks.push(t),
    onSubtitle: (s) => log.subtitles.push(s),
  }, playerOptions));
  return { fake, player, log };
}
const URL_A = 'https://cdn.example.com/a.m3u8';
const URL_B = 'https://cdn.example.com/b.m3u8';

test('load follows the documented order: open, listener, DRM, display, prepare, play', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A, drm: { configure: (avplay) => avplay.setDrm('PLAYREADY', 'SetProperties', '{}') } });
  fake.completePrepare();
  const wanted = ['open', 'setListener', 'setDrm', 'setDisplayRect', 'prepareAsync', 'play'];
  assert.deepEqual(fake.names().filter((n) => wanted.includes(n)), wanted);
  assert.deepEqual(log.errors, []);
  assert.deepEqual(log.states, ['loading', 'playing']);
});

test('the display rect defaults to 1920x1080, which AVPlay uses whatever the app resolution', () => {
  const { fake, player } = setup();
  player.load({ url: URL_A });
  assert.deepEqual(fake.calls.find((c) => c[0] === 'setDisplayRect'), ['setDisplayRect', 0, 0, 1920, 1080]);
});

test('streaming properties are applied before prepare', () => {
  const { fake, player } = setup();
  player.load({ url: URL_A, streaming: { ADAPTIVE_INFO: 'STARTBITRATE=LOWEST' } });
  assert.ok(fake.names().indexOf('setStreamingProperty') < fake.names().indexOf('prepareAsync'));
  assert.ok(fake.names().indexOf('setStreamingProperty') > fake.names().indexOf('open'));
});

test('resume seeks after prepare and starts playing only when the seek has finished', () => {
  const { fake, player } = setup();
  player.load({ url: URL_A, startMs: 90000 });
  fake.completePrepare();
  assert.equal(fake.count('play'), 0);
  fake.completeSeek();
  assert.equal(fake.count('play'), 1);
  assert.deepEqual(fake.calls.find((c) => c[0] === 'seekTo'), ['seekTo', 90000]);
});

test('a failed resume seek still starts playback', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A, startMs: 90000 });
  fake.completePrepare();
  fake.failSeek({ name: 'UnknownError' });
  assert.equal(fake.count('play'), 1);
  assert.deepEqual(log.errors, []);
});

test('zapping: a late prepare from the previous channel is ignored', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  player.load({ url: URL_B });
  fake.completeStalePrepare(0);
  assert.equal(fake.count('play'), 0);
  fake.completePrepare(1);
  assert.equal(fake.count('play'), 1);
  assert.deepEqual(log.errors, []);
});

test('zapping: events from the previous listener are ignored', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  const old = fake.listener();
  player.load({ url: URL_B });
  old.onerror('PLAYER_ERROR_CONNECTION_FAILED');
  assert.deepEqual(log.errors, []);
});

test('pausing while the stream prepares keeps it paused once it is ready', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  player.pause();
  fake.completePrepare();
  assert.equal(fake.count('play'), 0);
  assert.equal(log.states[log.states.length - 1], 'paused');
  player.play();
  assert.equal(fake.avplay.getState(), 'PLAYING');
});

test('seeks made while another is pending collapse into the last one', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  player.seek(100000);
  player.seek(110000);
  player.seek(120000);
  assert.equal(fake.count('seekTo'), 1);
  fake.completeSeek();
  assert.equal(fake.count('seekTo'), 2);
  fake.completeSeek();
  assert.deepEqual(fake.calls.filter((c) => c[0] === 'seekTo').map((c) => c[1]), [100000, 120000]);
  assert.deepEqual(log.errors, []);
});

test('pause and play pressed during a seek are applied when it finishes', () => {
  const { fake, player } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  player.seek(100000);
  player.pause();
  assert.equal(fake.count('pause'), 0);
  fake.completeSeek();
  assert.equal(fake.avplay.getState(), 'PAUSED');
});

test('seek targets stay clear of the very start and the very end', () => {
  const { fake, player } = setup({ duration: 60000 });
  player.load({ url: URL_A });
  fake.completePrepare();
  player.seek(0);
  fake.completeSeek();
  player.seek(60000);
  assert.deepEqual(fake.calls.filter((c) => c[0] === 'seekTo').map((c) => c[1]), [1000, 59000]);
});

test('live streams have no duration, so only the lower bound applies', () => {
  const { fake, player } = setup({ duration: 0 });
  player.load({ url: URL_A });
  fake.completePrepare();
  player.seek(5000000);
  assert.deepEqual(fake.calls.filter((c) => c[0] === 'seekTo').map((c) => c[1]), [5000000]);
});

test('going to the background suspends and coming back restores, without pause or play', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  player.suspend();
  player.restore();
  assert.equal(fake.count('suspend'), 1);
  assert.equal(fake.count('restoreAsync'), 1);
  assert.equal(fake.count('pause'), 0);
  assert.deepEqual(log.states.slice(-2), ['suspended', 'playing']);
});

test('restoring keeps a paused video paused', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  player.pause();
  player.suspend();
  player.restore();
  assert.equal(log.states[log.states.length - 1], 'paused');
});

test('being hidden while preparing stops the load, and restore starts it again', () => {
  const { fake, player } = setup();
  player.load({ url: URL_A });
  player.suspend();
  fake.completeStalePrepare(0);
  assert.equal(fake.count('play'), 0);
  player.restore();
  fake.completePrepare(1);
  assert.equal(fake.avplay.getState(), 'PLAYING');
});

test('when restore fails the source is loaded again at the last position', () => {
  const { fake, player } = setup({ restoreError: { name: 'InvalidStateError' } });
  player.load({ url: URL_A });
  fake.completePrepare();
  fake.emit('oncurrentplaytime', 45000);
  player.suspend();
  player.restore();
  assert.equal(fake.count('open'), 2);
  fake.completePrepare();
  assert.deepEqual(fake.calls.filter((c) => c[0] === 'seekTo').pop(), ['seekTo', 45000]);
});

test('restore with a new source reloads instead of restoring an expired session', () => {
  const { fake, player } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  fake.emit('oncurrentplaytime', 45000);
  player.suspend();
  player.restore({ url: URL_B });
  assert.equal(fake.count('restoreAsync'), 0);
  assert.equal(fake.calls.filter((c) => c[0] === 'open').pop()[1], URL_B);
});

test('stream completion stops the player and reports the end once', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  fake.emit('onstreamcompleted');
  assert.equal(log.ended, 1);
  assert.equal(fake.avplay.getState(), 'NONE');
  assert.equal(log.states[log.states.length - 1], 'ended');
});

test('a playback error is reported with the last known position and the player is closed', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  fake.emit('oncurrentplaytime', 61000);
  fake.emit('onerror', 'PLAYER_ERROR_CONNECTION_FAILED');
  assert.deepEqual(log.errors, [{ source: 'avplay', code: 'PLAYER_ERROR_CONNECTION_FAILED', positionMs: 61000 }]);
  assert.equal(fake.avplay.getState(), 'NONE');
  assert.equal(log.states[log.states.length - 1], 'error');
});

test('an error during a resumed load reports the requested position, not zero', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A, startMs: 90000 });
  fake.failPrepare({ name: 'InvalidAccessError' });
  assert.deepEqual(log.errors, [{ source: 'avplay', code: 'InvalidAccessError', positionMs: 90000 }]);
});

test('an exception thrown by open is reported, not thrown at the caller', () => {
  const err = Object.assign(new Error('x'), { name: 'InvalidValuesError' });
  const { player, log } = setup({ openError: err });
  player.load({ url: 'nonsense' });
  assert.equal(log.errors[0].code, 'InvalidValuesError');
});

test('the screen saver is off only while the video is actually playing', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  assert.deepEqual(log.saver, []);
  fake.completePrepare();
  player.pause();
  player.play();
  fake.emit('onstreamcompleted');
  assert.deepEqual(log.saver, [false, true, false, true]);
});

test('buffering is reported with progress', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.emit('onbufferingstart');
  fake.emit('onbufferingprogress', 40);
  fake.emit('onbufferingcomplete');
  assert.deepEqual(log.buffering, [[true, 0], [true, 40], [false, 100]]);
});

test('tracks are parsed whether extra_info is a JSON string, an object or garbage', () => {
  const { fake, player, log } = setup({
    tracks: [
      { index: 0, type: 'VIDEO', extra_info: '{"Width":"1920"}' },
      { index: 1, type: 'AUDIO', extra_info: '{"language":"en"}' },
      { index: 2, type: 'AUDIO', extra_info: { language: 'hi' } },
      { index: 3, type: 'TEXT', extra_info: '{"track_lang":"fr"}' },
      { index: 4, type: 'TEXT', extra_info: '{broken' },
    ],
  });
  player.load({ url: URL_A });
  fake.completePrepare();
  assert.deepEqual(log.tracks[0], {
    audio: [{ index: 1, language: 'en' }, { index: 2, language: 'hi' }],
    text: [{ index: 3, language: 'fr' }, { index: 4, language: '' }],
  });
});

test('selecting a track the TV refuses returns false', () => {
  const { fake, player } = setup();
  player.load({ url: URL_A });
  assert.equal(player.selectTrack('AUDIO', 1), false);
  fake.completePrepare();
  assert.equal(player.selectTrack('AUDIO', 1), true);
});

test('stop closes the player and a later prepare callback does nothing', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  player.stop();
  fake.completeStalePrepare(0);
  assert.equal(fake.count('play'), 0);
  assert.equal(log.states[log.states.length - 1], 'idle');
});

test('controls before any load do nothing and do not throw', () => {
  const { player, log } = setup();
  player.play(); player.pause(); player.seek(1000); player.suspend(); player.restore(); player.stop();
  assert.deepEqual(log.errors, []);
});

test('DRM events reach the DRM session of the current load, which is cancelled on stop', () => {
  const { fake, player } = setup();
  const seen = [];
  const drm = { configure() {}, onDrmEvent: (type, data) => seen.push([type, data.name]), cancel: () => seen.push('cancel') };
  player.load({ url: URL_A, drm });
  fake.emit('ondrmevent', 'WIDEVINE_CDM', { name: 'Challenge' });
  player.stop();
  assert.deepEqual(seen, [['WIDEVINE_CDM', 'Challenge'], 'cancel']);
});

test('being hidden in the middle of a seek reloads at the seek target on return', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.completePrepare();
  player.seek(200000);
  player.suspend();
  player.restore();
  assert.equal(fake.count('suspend'), 0);
  fake.completePrepare();
  assert.deepEqual(fake.calls.filter((c) => c[0] === 'seekTo').pop(), ['seekTo', 200000]);
  assert.deepEqual(log.errors, []);
});

test('TVs without restoreAsync use the synchronous restore', () => {
  const { fake, player, log } = setup();
  let restored = 0;
  delete fake.avplay.restoreAsync;
  fake.avplay.restore = () => { restored += 1; };
  player.load({ url: URL_A });
  fake.completePrepare();
  player.suspend();
  player.restore();
  assert.equal(restored, 1);
  assert.equal(log.states[log.states.length - 1], 'playing');
});

test('image subtitles are passed on as images and text subtitles as text', () => {
  const { fake, player, log } = setup();
  player.load({ url: URL_A });
  fake.emit('onsubtitlechange', '2000', 'Hello', '0', []);
  fake.emit('onsubtitlechange', '1500', 'data', '1', []);
  assert.deepEqual(log.subtitles, [
    { durationMs: 2000, content: 'Hello', isImage: false },
    { durationMs: 1500, content: 'data', isImage: true },
  ]);
});

test('an error handler that loads another source is not undone by the failing load', () => {
  const fake = createFakeAVPlay();
  let player;
  let reloaded = false;
  player = createAVPlayPlayer({
    avplay: fake.avplay,
    onError() { if (!reloaded) { reloaded = true; player.load({ url: URL_B }); } },
  });
  player.load({ url: URL_A });
  fake.failPrepare({ name: 'InvalidAccessError' });
  fake.completePrepare(1);
  assert.equal(fake.avplay.getState(), 'PLAYING');
});
