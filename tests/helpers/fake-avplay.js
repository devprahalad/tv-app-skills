'use strict';
// A contract fake for webapis.avplay. It throws InvalidStateError whenever a method is
// called in a state that Samsung's AVPlay API reference does not list for that method,
// and while a seekTo() callback is outstanding ("the other API would not be allowed").
// Source: https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
const LOADED = ['IDLE', 'READY', 'PLAYING', 'PAUSED'];
const ANY = ['NONE'].concat(LOADED);
const VALID = {
  open: ['NONE', 'IDLE'],
  close: ANY,
  stop: ANY,
  setListener: ANY,
  setDrm: ['IDLE'],
  setStreamingProperty: ['IDLE'],
  setDisplayRect: LOADED,
  setTimeoutForBuffering: LOADED,
  prepareAsync: ['IDLE', 'READY'],
  play: ['READY', 'PLAYING', 'PAUSED'],
  pause: ['PLAYING', 'PAUSED'],
  seekTo: LOADED,
  getTotalTrackInfo: ['PLAYING', 'PAUSED'],
  setSelectTrack: ['PLAYING'],
  suspend: ['READY', 'PLAYING', 'PAUSED'],
  restoreAsync: ['NONE', 'PLAYING', 'PAUSED'],
};

function invalidState(method, state) {
  const e = new Error(method + ' is not allowed in state ' + state);
  e.name = 'InvalidStateError';
  return e;
}

function createFakeAVPlay(options) {
  const opts = Object.assign({ duration: 600000, tracks: [] }, options);
  const calls = [];
  let state = 'NONE';
  let suspended = false;
  let position = 0;
  let listener = {};
  const prepares = [];
  let seek = null;

  function enter(method, args) {
    calls.push([method].concat(args));
    if (seek && method !== 'stop' && method !== 'close') {
      throw invalidState(method + ' (seek pending)', state);
    }
    if (suspended && ['play', 'pause', 'seekTo'].includes(method)) {
      throw invalidState(method + ' (suspended)', state);
    }
    if (!VALID[method].includes(state)) throw invalidState(method, state);
  }

  const avplay = {
    open(url) { enter('open', [url]); if (opts.openError) throw opts.openError; state = 'IDLE'; },
    close() { enter('close', []); state = 'NONE'; seek = null; suspended = false; listener = {}; position = 0; },
    stop() { enter('stop', []); if (state !== 'NONE') state = 'IDLE'; seek = null; position = 0; },
    setListener(l) { enter('setListener', []); listener = l; },
    setDrm(type, op, param) { enter('setDrm', [type, op, param]); return ''; },
    setStreamingProperty(k, v) { enter('setStreamingProperty', [k, v]); },
    setDisplayRect(x, y, w, h) { enter('setDisplayRect', [x, y, w, h]); },
    setTimeoutForBuffering(s) { enter('setTimeoutForBuffering', [s]); },
    prepareAsync(ok, fail) { enter('prepareAsync', []); prepares.push({ ok, fail }); },
    play() { enter('play', []); state = 'PLAYING'; },
    pause() { enter('pause', []); state = 'PAUSED'; },
    seekTo(ms, ok, fail) { enter('seekTo', [ms]); seek = { ms, ok, fail }; },
    getState: () => state,
    getCurrentTime: () => position,
    getDuration: () => opts.duration,
    getTotalTrackInfo() { enter('getTotalTrackInfo', []); return opts.tracks; },
    setSelectTrack(type, index) { enter('setSelectTrack', [type, index]); },
    suspend() { enter('suspend', []); suspended = true; },
    restoreAsync(url, time, prep, ok, fail) {
      enter('restoreAsync', [url, time, prep]);
      if (opts.restoreError) { fail(opts.restoreError); return; }
      suspended = false;
      ok();
    },
  };

  return {
    avplay,
    calls,
    names: () => calls.map((c) => c[0]),
    count: (name) => calls.filter((c) => c[0] === name).length,
    setPosition: (ms) => { position = ms; },
    completePrepare(i) { const p = prepares[i === undefined ? prepares.length - 1 : i]; state = 'READY'; p.ok(); },
    completeStalePrepare(i) { prepares[i].ok(); },
    failPrepare(err) { prepares[prepares.length - 1].fail(err); },
    completeSeek() { const s = seek; seek = null; position = s.ms; if (s.ok) s.ok(); },
    failSeek(err) { const s = seek; seek = null; if (s.fail) s.fail(err); },
    emit(name, ...args) { if (listener[name]) listener[name](...args); },
    listener: () => listener,
  };
}
module.exports = { createFakeAVPlay };
