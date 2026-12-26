/*
 * avplay-player.js - a safe wrapper around Samsung webapis.avplay.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * What it takes care of:
 *   - calls each AVPlay method only in the states the API reference allows
 *   - ignores callbacks from a stream the user already left (fast channel zapping)
 *   - never calls AVPlay while a seek is pending, and collapses repeated seeks into the last one
 *   - uses suspend/restore for multitasking, and reloads when the session cannot be restored
 *   - keeps the screen saver off only while video is playing (checked by Samsung QA)
 *
 * The page needs:
 *   <script src="$WEBAPIS/webapis/webapis.js"></script>
 *   <object id="av-player" type="application/avplayer"></object>
 *
 *   var player = TVSkills.createAVPlayPlayer({ avplay: webapis.avplay, setScreenSaver: ..., onError: ... });
 *   player.load({ url: url, startMs: 90000 });
 *
 * Reference: https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createAVPlayPlayer = factory().createAVPlayPlayer;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var SEEK_MARGIN_MS = 1000; // AVPlay cannot seek to exactly 0 or to the very end.

  function codeOf(error) {
    return typeof error === 'string' ? error : (error && (error.name || error.message)) || 'UnknownError';
  }

  function parseInfo(info) {
    if (info && typeof info === 'object') { return info; }
    try { return JSON.parse(info) || {}; } catch (error) { return {}; }
  }

  function createAVPlayPlayer(options) {
    var avplay = options.avplay;
    var state = 'idle'; // idle | loading | playing | paused | suspended | ended | error
    var session = 0;    // Changes on every load and stop; callbacks from older sessions are dropped.
    var source = null;
    var positionMs = 0;
    var playWhenReady = true;
    var seeking = false;
    var queuedSeek = null;
    var reloadOnRestore = false;
    var tracksReported = false;
    var screenSaverOff = false;

    function notify(name, a, b) {
      if (options[name]) { options[name](a, b); }
    }

    function setState(next) {
      var wantOff = next === 'playing';
      state = next;
      if (wantOff !== screenSaverOff) {
        screenSaverOff = wantOff;
        notify('setScreenSaver', !wantOff);
      }
      notify('onState', next);
    }

    function attempt(call) {
      try { call(); return true; } catch (error) { return false; }
    }

    function teardown() {
      session += 1;
      seeking = false;
      queuedSeek = null;
      if (source && source.drm && source.drm.cancel) { source.drm.cancel(); }
      attempt(function () { avplay.stop(); });
      attempt(function () { avplay.close(); });
    }

    function fail(error) {
      var report = { source: 'avplay', code: codeOf(error), positionMs: positionMs };
      teardown();
      setState('error');
      notify('onError', report);
    }

    function reportTracks() {
      var result = { audio: [], text: [] };
      var tracks;
      if (tracksReported || !options.onTracks) { return; }
      if (!attempt(function () { tracks = avplay.getTotalTrackInfo(); })) { return; }
      for (var i = 0; i < tracks.length; i++) {
        var info = parseInfo(tracks[i].extra_info);
        if (tracks[i].type === 'AUDIO') { result.audio.push({ index: tracks[i].index, language: info.language || '' }); }
        if (tracks[i].type === 'TEXT') { result.text.push({ index: tracks[i].index, language: info.track_lang || '' }); }
      }
      tracksReported = true;
      options.onTracks(result);
    }

    // Makes the player match what the user last asked for.
    function applyIntent() {
      try {
        if (playWhenReady) {
          avplay.play();
          setState('playing');
          reportTracks();
        } else {
          if (avplay.getState() === 'PLAYING') { avplay.pause(); }
          setState('paused');
        }
      } catch (error) {
        fail(error);
      }
    }

    function clampSeek(ms) {
      var duration = 0;
      attempt(function () { duration = avplay.getDuration(); });
      if (duration > 2 * SEEK_MARGIN_MS) { ms = Math.min(ms, duration - SEEK_MARGIN_MS); }
      return Math.max(SEEK_MARGIN_MS, Math.floor(ms));
    }

    function runSeek(ms) {
      var id = session;
      var target = clampSeek(ms);
      function finished() {
        var next = queuedSeek;
        if (id !== session) { return; }
        seeking = false;
        queuedSeek = null;
        if (next !== null) { runSeek(next); } else { applyIntent(); }
      }
      seeking = true;
      positionMs = target;
      try {
        avplay.seekTo(target, finished, finished);
      } catch (error) {
        finished();
      }
    }

    function createListener(id) {
      function guarded(handler) {
        return function () {
          if (id === session) { handler.apply(null, arguments); }
        };
      }
      return {
        onbufferingstart: guarded(function () { notify('onBuffering', true, 0); }),
        onbufferingprogress: guarded(function (percent) { notify('onBuffering', true, percent); }),
        onbufferingcomplete: guarded(function () { notify('onBuffering', false, 100); }),
        oncurrentplaytime: guarded(function (ms) {
          if (seeking) { return; }
          positionMs = ms;
          notify('onTime', ms);
        }),
        onstreamcompleted: guarded(function () {
          teardown();
          setState('ended');
          notify('onEnded');
        }),
        onsubtitlechange: guarded(function (duration, content, type) {
          notify('onSubtitle', { durationMs: Number(duration), content: content, isImage: String(type) === '1' });
        }),
        ondrmevent: guarded(function (type, data) {
          if (source.drm && source.drm.onDrmEvent) { source.drm.onDrmEvent(type, data); }
        }),
        onerror: guarded(fail)
      };
    }

    // source: { url, startMs, paused, streaming: { ADAPTIVE_INFO: '...' }, drm, bufferingTimeoutSec, rect }
    function load(next) {
      var id;
      var rect = next.rect || [0, 0, 1920, 1080]; // Always 1920x1080 coordinates, whatever the app resolution.
      teardown();
      id = session;
      source = next;
      positionMs = next.startMs || 0;
      playWhenReady = !next.paused;
      tracksReported = false;
      reloadOnRestore = false;
      setState('loading');
      try {
        avplay.open(next.url);
        avplay.setListener(createListener(id));
        for (var key in next.streaming) {
          if (Object.prototype.hasOwnProperty.call(next.streaming, key)) {
            avplay.setStreamingProperty(key, next.streaming[key]);
          }
        }
        if (next.drm) { next.drm.configure(avplay); }
        avplay.setDisplayRect(rect[0], rect[1], rect[2], rect[3]);
        if (next.bufferingTimeoutSec) { avplay.setTimeoutForBuffering(next.bufferingTimeoutSec); }
        avplay.prepareAsync(function () {
          if (id !== session) { return; }
          if (positionMs > 0) { runSeek(positionMs); } else { applyIntent(); }
        }, function (error) {
          if (id === session) { fail(error); }
        });
      } catch (error) {
        fail(error);
      }
    }

    function setIntent(play) {
      playWhenReady = play;
      if (!seeking && (state === 'playing' || state === 'paused')) { applyIntent(); }
    }

    function seek(ms) {
      if (state === 'loading' && !seeking) { positionMs = ms; return; }
      if (seeking) { queuedSeek = ms; return; }
      if (state === 'playing' || state === 'paused') { runSeek(ms); }
    }

    // Call when the app is hidden. Do not call pause() as well.
    function suspend() {
      if (state !== 'loading' && state !== 'playing' && state !== 'paused') { return; }
      if (queuedSeek !== null) { positionMs = queuedSeek; }
      if (state === 'loading' || seeking || !attempt(function () { avplay.suspend(); })) {
        teardown();
        reloadOnRestore = true;
      }
      setState('suspended');
    }

    // Call when the app is visible again. Pass a new source if the URL or DRM session expired.
    function restore(newSource) {
      var id = session;
      function reload() {
        var again = {};
        var from = newSource || source;
        for (var key in from) {
          if (Object.prototype.hasOwnProperty.call(from, key)) { again[key] = from[key]; }
        }
        again.startMs = positionMs;
        again.paused = !playWhenReady;
        load(again);
      }
      function restored() {
        if (id === session) { setState(playWhenReady ? 'playing' : 'paused'); }
      }
      if (state !== 'suspended') { return; }
      if (newSource || reloadOnRestore) { reload(); return; }
      try {
        if (avplay.restoreAsync) {
          avplay.restoreAsync(null, null, null, restored, function () {
            if (id === session) { reload(); }
          });
        } else {
          avplay.restore();
          restored();
        }
      } catch (error) {
        reload();
      }
    }

    return {
      load: load,
      play: function () { setIntent(true); },
      pause: function () { setIntent(false); },
      seek: seek,
      suspend: suspend,
      restore: restore,
      selectTrack: function (type, index) {
        return !seeking && attempt(function () { avplay.setSelectTrack(type, index); });
      },
      stop: function () {
        if (state === 'idle') { return; }
        teardown();
        setState('idle');
      },
      getState: function () { return state; },
      getPosition: function () { return positionMs; }
    };
  }

  return { createAVPlayPlayer: createAVPlayPlayer };
});
