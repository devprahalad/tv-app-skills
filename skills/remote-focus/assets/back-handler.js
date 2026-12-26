/*
 * back-handler.js - a stack of Back handlers with the correct root behaviour per platform.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   var back = TVSkills.createBackHandler({ platform: 'tizen', win: window, onRootBack: showExitPopup });
 *   var remove = back.push(closeDialog);   // when a dialog or page opens
 *   remove();                              // when it closes for any other reason
 *   if (action === 'back') { back.handle(); }
 *
 * Root behaviour:
 *   Samsung  show your own exit confirmation, then call back.exit()
 *            https://developer.samsung.com/smarttv/develop/guides/fundamentals/terminating-applications.html
 *   LG       webOS.platformBack() (needs webOSTV.js) shows Home or the system exit popup
 *            https://webostv.developer.lge.com/develop/guides/back-button
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createBackHandler = factory().createBackHandler;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function createBackHandler(options) {
    var win = options.win || {};
    var stack = [];

    function push(handler) {
      var entry = { handler: handler };
      stack.push(entry);
      return function remove() {
        for (var i = stack.length - 1; i >= 0; i--) {
          if (stack[i] === entry) { stack.splice(i, 1); }
        }
      };
    }

    function handleRoot() {
      if (options.onRootBack) {
        options.onRootBack();
        return true;
      }
      if (options.platform === 'webos' && win.webOS && win.webOS.platformBack) {
        win.webOS.platformBack();
        return true;
      }
      return false;
    }

    // Runs the newest handler. A handler that returns false lets the one below try.
    function handle() {
      var snapshot = stack.slice();
      for (var i = snapshot.length - 1; i >= 0; i--) {
        if (snapshot[i].handler() !== false) { return true; }
      }
      return handleRoot();
    }

    function exit() {
      if (options.platform === 'tizen') {
        win.tizen.application.getCurrentApplication().exit();
      } else if (win.close) {
        win.close();
      }
    }

    return { push: push, handle: handle, exit: exit };
  }

  return { createBackHandler: createBackHandler };
});
