/*
 * playback-recovery.js - decides whether, when and where to retry after a playback error.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * Works with the errors reported by avplay-player.js and webos-player.js:
 *   { source: 'avplay' | 'html5' | 'drm', code: string, positionMs: number }
 *
 *   var recovery = TVSkills.createRecovery({
 *     isOnline: monitor.isOnline,
 *     onRetry: function (positionMs) { player.load({ url: url, startMs: positionMs }); },
 *     onFatal: function (info) { showError(info.category); }
 *   });
 *   onError: recovery.handleError
 *   onState: function (s) { if (s === 'playing') { recovery.playbackStarted(); } }
 *
 * For live streams, restart at the live edge instead of passing positionMs.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createRecovery = factory().createRecovery;
    root.TVSkills.createStallWatchdog = factory().createStallWatchdog;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var CATEGORIES = {
    PLAYER_ERROR_CONNECTION_FAILED: 'network',
    InvalidAccessError: 'network',
    MEDIA_ERR_NETWORK: 'network',
    STALLED: 'network',
    PLAYER_ERROR_NO_SUCH_FILE: 'unsupported',
    PLAYER_ERROR_INVALID_URI: 'unsupported',
    PLAYER_ERROR_NOT_SUPPORTED_FILE: 'unsupported',
    PLAYER_ERROR_NOT_SUPPORTED_FORMAT: 'unsupported',
    NotSupportedError: 'unsupported',
    MEDIA_ERR_SRC_NOT_SUPPORTED: 'unsupported',
    MEDIA_ERR_DECODE: 'decode'
  };
  var RETRYABLE = { network: true, decode: true, unknown: true };

  var realTimers = {
    setTimeout: function (fn, ms) { return setTimeout(fn, ms); },
    clearTimeout: function (id) { clearTimeout(id); },
    now: function () { return new Date().getTime(); }
  };

  function classify(error) {
    if (error.source === 'drm') { return 'drm'; }
    return Object.prototype.hasOwnProperty.call(CATEGORIES, error.code) ? CATEGORIES[error.code] : 'unknown';
  }

  function createRecovery(options) {
    var timers = options.timers || realTimers;
    var maxRetries = options.maxRetries === undefined ? 4 : options.maxRetries;
    var baseDelayMs = options.baseDelayMs || 1000;
    var maxDelayMs = options.maxDelayMs || 15000;
    var stableAfterMs = options.stableAfterMs || 30000;
    var attempts = 0;
    var retryTimer = null;
    var stableTimer = null;
    var waiting = null;

    function clear(id) {
      if (id !== null) { timers.clearTimeout(id); }
      return null;
    }

    function scheduleRetry(error) {
      attempts += 1;
      retryTimer = clear(retryTimer);
      retryTimer = timers.setTimeout(function () {
        retryTimer = null;
        options.onRetry(error.positionMs, attempts);
      }, Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempts - 1)));
    }

    function handleError(error) {
      var category = classify(error);
      stableTimer = clear(stableTimer);
      if (!RETRYABLE[category] || attempts >= maxRetries) {
        options.onFatal({ category: category, error: error });
        return;
      }
      if (options.isOnline && !options.isOnline()) {
        waiting = error;
        if (options.onWaitingForNetwork) { options.onWaitingForNetwork(); }
        return;
      }
      scheduleRetry(error);
    }

    return {
      handleError: handleError,
      networkRestored: function () {
        var error = waiting;
        waiting = null;
        if (error) { scheduleRetry(error); }
      },
      // A stream that starts and dies again within seconds must not get a fresh budget each time.
      playbackStarted: function () {
        stableTimer = clear(stableTimer);
        stableTimer = timers.setTimeout(function () { stableTimer = null; attempts = 0; }, stableAfterMs);
      },
      cancel: function () {
        retryTimer = clear(retryTimer);
        stableTimer = clear(stableTimer);
        waiting = null;
        attempts = 0;
      }
    };
  }

  // Players do not always raise an error when a stream freezes. This notices that the position
  // has stopped moving. Report it as { source, code: 'STALLED', positionMs } to handleError().
  function createStallWatchdog(options) {
    var timers = options.timers || realTimers;
    var intervalMs = options.intervalMs || 1000;
    var timeoutMs = options.timeoutMs || 20000;
    var timer = null;
    var lastPosition = null;
    var lastMoveAt = 0;
    var reported = false;

    function check() {
      var position = options.getPosition();
      timer = timers.setTimeout(check, intervalMs);
      if (!options.isPlaying() || position !== lastPosition) {
        lastPosition = position;
        lastMoveAt = timers.now();
        reported = false;
        return;
      }
      if (!reported && timers.now() - lastMoveAt >= timeoutMs) {
        reported = true;
        options.onStall(position);
      }
    }

    function stop() {
      if (timer !== null) { timers.clearTimeout(timer); }
      timer = null;
    }

    return {
      start: function () {
        stop();
        lastPosition = null;
        lastMoveAt = timers.now();
        timer = timers.setTimeout(check, intervalMs);
      },
      stop: stop
    };
  }

  return { createRecovery: createRecovery, createStallWatchdog: createStallWatchdog, classify: classify };
});
