/*
 * network-monitor.js - online/offline state on Tizen TV, webOS TV and desktop browsers.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   var monitor = TVSkills.createNetworkMonitor({ platform: platform, win: window,
 *     onChange: function (online) { online ? hideOfflineDialog() : showOfflineDialog(); } });
 *   monitor.start();
 *
 * Samsung  needs http://developer.samsung.com/privilege/network.public in config.xml
 *          https://developer.samsung.com/smarttv/develop/guides/fundamentals/checking-network-status.html
 * LG       needs webOSTV.js for webOS.service.request, and "requiredACG": ["network.query"] in appinfo.json
 *          https://webostv.developer.lge.com/develop/references/connection-manager
 *
 * "Online" means the TV has a connection. Your API can still be down, so handle request errors too.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createNetworkMonitor = factory().createNetworkMonitor;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var realTimers = {
    setTimeout: function (fn, ms) { return setTimeout(fn, ms); },
    clearTimeout: function (id) { clearTimeout(id); }
  };

  function createNetworkMonitor(options) {
    var win = options.win;
    var timers = options.timers || realTimers;
    var debounceMs = options.debounceMs === undefined ? 1500 : options.debounceMs;
    var online = true;
    var timer = null;
    var disconnect = null;

    // Wi-Fi roaming causes short drops. Wait before telling the user.
    function report(next) {
      if (timer !== null) { timers.clearTimeout(timer); timer = null; }
      if (next === online) { return; }
      timer = timers.setTimeout(function () {
        timer = null;
        online = next;
        if (options.onChange) { options.onChange(next); }
      }, debounceMs);
    }

    function startTizen() {
      var network = win.webapis.network;
      var states = network.NetworkState;
      var id;
      online = network.isConnectedToGateway();
      id = network.addNetworkStateChangeListener(function (state) {
        if (state === states.GATEWAY_DISCONNECTED || state === states.INTERNET_DISCONNECTED) { report(false); }
        if (state === states.GATEWAY_CONNECTED || state === states.INTERNET_CONNECTED) { report(true); }
      });
      return function () { network.removeNetworkStateChangeListener(id); };
    }

    function startWebOS() {
      // On webOS TV 3.x (Chromium 38) subscriptions do not work on the default service URI.
      var is3x = /Chrome\/38\./.test(win.navigator.userAgent);
      var uri = is3x ? 'luna://com.webos.service.connectionmanager' : 'luna://com.palm.connectionmanager';
      var request = win.webOS.service.request(uri, {
        method: 'getStatus',
        parameters: { subscribe: true },
        onSuccess: function (response) {
          if (typeof response.isInternetConnectionAvailable === 'boolean') {
            report(response.isInternetConnectionAvailable);
          }
        },
        onFailure: function () {}
      });
      return function () { request.cancel(); };
    }

    function startBrowser() {
      function goOnline() { report(true); }
      function goOffline() { report(false); }
      online = win.navigator.onLine !== false;
      win.addEventListener('online', goOnline, false);
      win.addEventListener('offline', goOffline, false);
      return function () {
        win.removeEventListener('online', goOnline, false);
        win.removeEventListener('offline', goOffline, false);
      };
    }

    function start() {
      if (disconnect) { return; }
      try {
        if (options.platform === 'tizen') { disconnect = startTizen(); }
        if (options.platform === 'webos') { disconnect = startWebOS(); }
      } catch (error) {
        // Missing privilege or library. Fall back rather than stop the app from starting.
        disconnect = null;
      }
      if (!disconnect) { disconnect = startBrowser(); }
    }

    return {
      start: start,
      stop: function () {
        if (timer !== null) { timers.clearTimeout(timer); timer = null; }
        if (disconnect) { disconnect(); disconnect = null; }
      },
      isOnline: function () { return online; }
    };
  }

  return { createNetworkMonitor: createNetworkMonitor };
});
