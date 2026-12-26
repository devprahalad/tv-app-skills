/*
 * tv-keys.js - one vocabulary of remote-control actions for Tizen TV, webOS TV and desktop.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   var keyMap = TVSkills.keys.createKeyMap({ platform: TVSkills.keys.detectPlatform(window), tizen: window.tizen });
 *   keyMap.register(['MediaPlayPause', 'ColorF0Red']);
 *   document.addEventListener('keydown', function (e) { var action = keyMap.actionFor(e); });
 *
 * Key codes:
 *   Samsung  https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
 *   LG       https://webostv.developer.lge.com/develop/guides/magic-remote
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.keys = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  // Tizen key name -> [action, documented key code]. Codes can differ between models, so
  // register() replaces the documented code with the one the TV reports.
  var TIZEN_KEYS = {
    MediaPlayPause: ['playpause', 10252],
    MediaPlay: ['play', 415],
    MediaPause: ['pause', 19],
    MediaStop: ['stop', 413],
    MediaRewind: ['rewind', 412],
    MediaFastForward: ['fastforward', 417],
    MediaTrackPrevious: ['previous', 10232],
    MediaTrackNext: ['next', 10233],
    ColorF0Red: ['red', 403],
    ColorF1Green: ['green', 404],
    ColorF2Yellow: ['yellow', 405],
    ColorF3Blue: ['blue', 406],
    ChannelUp: ['channelup', 427],
    ChannelDown: ['channeldown', 428],
    PreviousChannel: ['previouschannel', 10190],
    Info: ['info', 457],
    Guide: ['guide', 458],
    Caption: ['caption', 10221],
    Search: ['search', 10225]
  };

  var ARROWS_AND_OK = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'enter' };
  var WEBOS = {
    461: 'back', 415: 'play', 19: 'pause', 413: 'stop', 412: 'rewind', 417: 'fastforward',
    403: 'red', 404: 'green', 405: 'yellow', 406: 'blue'
  };
  var BROWSER = { 27: 'back', 32: 'playpause' };
  var TIZEN_FIXED = { 10009: 'back', 65376: 'ime-done', 65385: 'ime-cancel' };

  function copy(target, source) {
    for (var key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; }
    }
    return target;
  }

  function detectPlatform(win) {
    var ua = (win.navigator && win.navigator.userAgent) || '';
    if (win.tizen) { return 'tizen'; }
    if (win.webOSSystem || win.PalmSystem || /Web0S/.test(ua)) { return 'webos'; }
    return 'browser';
  }

  function createKeyMap(options) {
    var platform = options.platform;
    var input = options.tizen && options.tizen.tvinputdevice;
    var codes = copy({}, ARROWS_AND_OK);
    var registered = [];
    var digit;
    var name;

    for (digit = 0; digit <= 9; digit++) {
      codes[48 + digit] = String(digit);
      TIZEN_KEYS[String(digit)] = [String(digit), 48 + digit];
    }
    if (platform === 'tizen') {
      copy(codes, TIZEN_FIXED);
      for (name in TIZEN_KEYS) {
        if (Object.prototype.hasOwnProperty.call(TIZEN_KEYS, name)) {
          codes[TIZEN_KEYS[name][1]] = TIZEN_KEYS[name][0];
        }
      }
    } else {
      copy(codes, platform === 'webos' ? WEBOS : BROWSER);
    }

    function supportedCodes() {
      var result = {};
      var list = input.getSupportedKeys();
      for (var i = 0; i < list.length; i++) { result[list[i].name] = list[i].code; }
      return result;
    }

    // Registering a key takes it away from the TV (volume, for example, stops working by
    // default), so pass only the keys the current app handles.
    function register(names) {
      var result = { registered: [], skipped: [] };
      var supported = platform === 'tizen' && input ? supportedCodes() : {};
      for (var i = 0; i < names.length; i++) {
        var key = names[i];
        // Exit must keep its system behaviour; registering it fails Samsung certification.
        if (key === 'Exit' || !Object.prototype.hasOwnProperty.call(supported, key)) {
          result.skipped.push(key);
          continue;
        }
        try {
          input.registerKey(key);
          if (TIZEN_KEYS[key]) { codes[supported[key]] = TIZEN_KEYS[key][0]; }
          registered.push(key);
          result.registered.push(key);
        } catch (error) {
          result.skipped.push(key);
        }
      }
      return result;
    }

    function unregisterAll() {
      while (registered.length) {
        try { input.unregisterKey(registered.pop()); } catch (error) { /* already released */ }
      }
    }

    return {
      platform: platform,
      register: register,
      unregisterAll: unregisterAll,
      actionFor: function (event) {
        return Object.prototype.hasOwnProperty.call(codes, event.keyCode) ? codes[event.keyCode] : null;
      }
    };
  }

  return { detectPlatform: detectPlatform, createKeyMap: createKeyMap };
});
