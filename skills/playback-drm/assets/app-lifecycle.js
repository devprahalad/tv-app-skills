/*
 * app-lifecycle.js - foreground/background and launch events on Tizen TV and webOS TV.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   TVSkills.createLifecycle({ win: window,
 *     onHidden: function () { player.suspend(); },
 *     onVisible: function (awayMs) { if (awayMs > 3600000) { refreshSession(); } player.restore(); }
 *   }).start();
 *
 * JavaScript timers stop while the app is hidden, so measure the time away with the clock
 * (awayMs) and never with setInterval counters.
 *   https://developer.samsung.com/smarttv/develop/guides/fundamentals/multitasking.html
 *   https://webostv.developer.lge.com/develop/guides/app-lifecycle-management
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createLifecycle = factory().createLifecycle;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function createLifecycle(options) {
    var win = options.win;
    var doc = win.document;
    var prefixed = typeof doc.hidden === 'undefined' && typeof doc.webkitHidden !== 'undefined';
    var property = prefixed ? 'webkitHidden' : 'hidden';
    var now = options.now || function () { return new Date().getTime(); };
    var hidden = false;
    var hiddenAt = 0;
    var bound = [];

    function notify(name, value) {
      if (options[name]) { options[name](value); }
    }

    function onVisibility() {
      if (!!doc[property] === hidden) { return; }
      hidden = !hidden;
      if (hidden) {
        hiddenAt = now();
        notify('onHidden');
      } else {
        notify('onVisible', now() - hiddenAt);
      }
    }

    function onRelaunch(event) {
      // With "handlesRelaunch": true in appinfo.json the app stays in the background until it
      // calls activate(). PalmSystem is the only name available on webOS TV 4.x and older.
      var system = win.webOSSystem || win.PalmSystem;
      notify('onRelaunch', event.detail || {});
      if (options.handlesRelaunch && system && system.activate) { system.activate(); }
    }

    function listen(type, handler) {
      doc.addEventListener(type, handler, true);
      bound.push([type, handler]);
    }

    return {
      start: function () {
        if (bound.length) { return; }
        hidden = !!doc[property];
        listen(prefixed ? 'webkitvisibilitychange' : 'visibilitychange', onVisibility);
        listen('webOSLaunch', function (event) { notify('onLaunch', event.detail || {}); });
        listen('webOSRelaunch', onRelaunch);
      },
      stop: function () {
        while (bound.length) {
          var entry = bound.pop();
          doc.removeEventListener(entry[0], entry[1], true);
        }
      }
    };
  }

  return { createLifecycle: createLifecycle };
});
