/*
 * cleanup-scope.js - owns everything a page creates, so leaving the page frees it.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   var scope = TVSkills.createScope();
 *   scope.on(document, 'keydown', onKey);
 *   scope.setInterval(updateClock, 1000);
 *   var request = http.request({ url: url }, scope.guard(render));
 *   scope.add(request.abort);
 *   scope.dispose();   // when the page closes
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createScope = factory().createScope;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var realTimers = {
    setTimeout: function (fn, ms) { return setTimeout(fn, ms); },
    clearTimeout: function (id) { clearTimeout(id); }
  };

  function createScope(options) {
    var config = options || {};
    var timers = config.timers || realTimers;
    var disposers = [];
    var disposed = false;

    function run(disposer) {
      try { disposer(); } catch (error) {
        if (config.onError) { config.onError(error); }
      }
    }

    // Registers a clean-up function and returns a function that forgets it again.
    function add(disposer) {
      if (disposed) { run(disposer); return function () {}; }
      disposers.push(disposer);
      return function forget() {
        var index = disposers.indexOf(disposer);
        if (index >= 0) { disposers.splice(index, 1); }
      };
    }

    function startTimeout(fn, ms) {
      var forget;
      var id = timers.setTimeout(function () { forget(); fn(); }, ms);
      forget = add(function () { timers.clearTimeout(id); });
    }

    function startInterval(fn, ms) {
      var id;
      function tick() { id = timers.setTimeout(tick, ms); fn(); }
      id = timers.setTimeout(tick, ms);
      return add(function () { timers.clearTimeout(id); });
    }

    function dispose() {
      if (disposed) { return; }
      disposed = true;
      while (disposers.length) { run(disposers.pop()); }
    }

    return {
      add: add,
      on: function (target, type, handler, capture) {
        target.addEventListener(type, handler, !!capture);
        return add(function () { target.removeEventListener(type, handler, !!capture); });
      },
      setTimeout: startTimeout,
      setInterval: startInterval,
      // Wraps a callback so that it does nothing once the page is gone.
      guard: function (fn) {
        return function () { return disposed ? undefined : fn.apply(this, arguments); };
      },
      child: function () {
        var scope = createScope(config);
        var forget = add(scope.dispose);
        scope.add(forget);
        return scope;
      },
      dispose: dispose,
      size: function () { return disposers.length; }
    };
  }

  return { createScope: createScope };
});
