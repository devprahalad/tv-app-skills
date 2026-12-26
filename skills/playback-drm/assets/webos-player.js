/*
 * webos-player.js - HTML5 video wrapper for LG webOS TV (also runs in desktop browsers).
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * What it takes care of:
 *   - one reused <video>: webOS TV plays only one media element at a time
 *   - releasing the pipeline before switching streams (needed since webOS TV 3.0)
 *   - errors on <source>, which never reach the <video> error handler
 *   - resume position through mediaOption, so the first segment is not downloaded twice
 *   - addEventListener only: onloadeddata-style properties do not fire on webOS TV 1.x and 2.x
 *
 *   var player = TVSkills.createWebOSPlayer({ video: document.getElementById('video'), onError: ... });
 *   player.load({ url: url, mimeType: 'application/vnd.apple.mpegurl', startMs: 90000 });
 *
 * For MSE/EME playback (DASH, Widevine) attach a player such as Shaka Player to the element instead.
 *   https://webostv.developer.lge.com/develop/guides/mediaoption-parameter
 *   https://webostv.developer.lge.com/develop/guides/backward-compatibility
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createWebOSPlayer = factory().createWebOSPlayer;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var MEDIA_ERRORS = {
    1: 'MEDIA_ERR_ABORTED',
    2: 'MEDIA_ERR_NETWORK',
    3: 'MEDIA_ERR_DECODE',
    4: 'MEDIA_ERR_SRC_NOT_SUPPORTED'
  };

  function sourceType(mimeType, mediaOption) {
    if (!mediaOption) { return mimeType; }
    return mimeType + ';mediaOption=' + encodeURIComponent(JSON.stringify(mediaOption));
  }

  function createWebOSPlayer(options) {
    var video = options.video;
    var useMediaOption = options.useMediaOption !== false;
    var state = 'idle'; // idle | loading | playing | paused | suspended | ended | error
    var source = null;
    var positionMs = 0;
    var pendingStartMs = 0;
    var active = false; // false while the element is being released; its events are then ignored
    var bound = [];

    function notify(name, value) {
      if (options[name]) { options[name](value); }
    }

    function setState(next) {
      if (state === next) { return; }
      state = next;
      notify('onState', next);
    }

    // Frees the hardware decoder. Removing the source alone does not.
    function release() {
      active = false;
      video.pause();
      while (video.firstChild) { video.removeChild(video.firstChild); }
      video.removeAttribute('src');
      video.load();
    }

    function fail(code) {
      var report = { source: 'html5', code: code, positionMs: positionMs };
      if (!active) { return; }
      release();
      setState('error');
      notify('onError', report);
    }

    function startPlayback() {
      var promise = video.play();
      // Older engines return undefined. A rejection here is followed by an error or pause event.
      if (promise && promise.then) { promise.then(null, function () {}); }
    }

    function buildMediaOption(next) {
      var mediaOption = next.mediaOption ? JSON.parse(JSON.stringify(next.mediaOption)) : {};
      var option = mediaOption.option = mediaOption.option || {};
      if (!next.startMs) { return next.mediaOption ? mediaOption : null; }
      option.transmission = option.transmission || {};
      option.transmission.playTime = { start: next.startMs };
      return mediaOption;
    }

    // source: { url, mimeType, startMs, paused, mediaOption }
    function load(next) {
      var element;
      release();
      source = next;
      positionMs = next.startMs || 0;
      pendingStartMs = useMediaOption ? 0 : positionMs;
      element = video.ownerDocument.createElement('source');
      element.addEventListener('error', function () {
        if (element === video.firstChild) { fail('MEDIA_ERR_SRC_NOT_SUPPORTED'); }
      }, false);
      element.setAttribute('src', next.url);
      element.setAttribute('type', sourceType(next.mimeType, useMediaOption ? buildMediaOption(next) : null));
      video.appendChild(element);
      active = true;
      setState('loading');
      video.load();
      if (!next.paused) { startPlayback(); }
    }

    function seek(ms) {
      var seconds = ms / 1000;
      var ranges = video.seekable;
      if (!active) { return; }
      if (ranges && ranges.length) {
        seconds = Math.max(ranges.start(0), Math.min(seconds, ranges.end(ranges.length - 1)));
      }
      video.currentTime = seconds;
    }

    function on(type, handler) {
      function guarded() { if (active) { handler(); } }
      video.addEventListener(type, guarded, false);
      bound.push([type, guarded]);
    }

    on('loadedmetadata', function () {
      if (pendingStartMs) { video.currentTime = pendingStartMs / 1000; }
      pendingStartMs = 0;
    });
    on('timeupdate', function () {
      if (pendingStartMs) { return; }
      positionMs = Math.round(video.currentTime * 1000);
      notify('onTime', positionMs);
    });
    on('waiting', function () { notify('onBuffering', true); });
    on('playing', function () { notify('onBuffering', false); setState('playing'); });
    on('pause', function () { if (!video.ended) { setState('paused'); } });
    on('ended', function () { setState('ended'); notify('onEnded'); });
    on('error', function () { fail(MEDIA_ERRORS[video.error && video.error.code] || 'MEDIA_ERR_UNKNOWN'); });

    function stop() {
      release();
      setState('idle');
    }

    return {
      load: load,
      play: function () { if (active) { startPlayback(); } },
      pause: function () { if (active) { video.pause(); } },
      seek: seek,
      stop: stop,
      // The TV may give the decoder to another app while this one is hidden, so release it.
      suspend: function () {
        if (!active) { return; }
        source = {
          url: source.url, mimeType: source.mimeType, mediaOption: source.mediaOption,
          startMs: positionMs, paused: state === 'paused'
        };
        release();
        setState('suspended');
      },
      restore: function (newSource) {
        var next = newSource || source;
        if (state !== 'suspended') { return; }
        load({
          url: next.url, mimeType: next.mimeType, mediaOption: next.mediaOption,
          startMs: positionMs, paused: source.paused
        });
      },
      getState: function () { return state; },
      getPosition: function () { return positionMs; },
      destroy: function () {
        stop();
        while (bound.length) {
          var entry = bound.pop();
          video.removeEventListener(entry[0], entry[1], false);
        }
      }
    };
  }

  return { createWebOSPlayer: createWebOSPlayer, sourceType: sourceType };
});
