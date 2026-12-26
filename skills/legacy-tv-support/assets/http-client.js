/*
 * http-client.js - XMLHttpRequest client with timeout, retry, abort and token refresh.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * fetch() is missing on Samsung 2015-2016 and LG webOS TV 1.x-3.x, and it has no timeout of its
 * own. XMLHttpRequest works on every TV.
 *
 *   var http = TVSkills.createHttpClient({ getToken: readToken, refreshToken: refresh });
 *   var request = http.request({ url: '/home', timeoutMs: 10000 }, function (error, response) {
 *     if (error) { show(error.type); return; }   // network | timeout | http | auth | parse
 *     render(response.data);
 *   });
 *   request.abort();                             // when the user leaves the page
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createHttpClient = factory().createHttpClient;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var RETRY_STATUS = { 408: true, 429: true, 500: true, 502: true, 503: true, 504: true };
  var realTimers = {
    setTimeout: function (fn, ms) { return setTimeout(fn, ms); },
    clearTimeout: function (id) { clearTimeout(id); }
  };

  function createHttpClient(options) {
    var config = options || {};
    var XHR = config.XMLHttpRequest || XMLHttpRequest;
    var timers = config.timers || realTimers;
    var random = config.random || Math.random;
    var baseDelayMs = config.baseDelayMs || 1000;
    var defaultRetries = config.maxRetries === undefined ? 2 : config.maxRetries;
    var refreshWaiters = null;

    // Several requests usually fail with 401 together. They share one refresh.
    function refresh(callback) {
      if (refreshWaiters) { refreshWaiters.push(callback); return; }
      refreshWaiters = [callback];
      config.refreshToken(function (error) {
        var waiters = refreshWaiters;
        refreshWaiters = null;
        for (var i = 0; i < waiters.length; i++) { waiters[i](error); }
      });
    }

    function request(spec, callback) {
      var method = (spec.method || 'GET').toUpperCase();
      // Repeating a POST can buy something twice, so only safe methods retry by default.
      var repeatable = spec.retry !== undefined ? spec.retry : method === 'GET' || method === 'HEAD';
      var maxRetries = repeatable ? defaultRetries : 0;
      var attempts = 0;
      var refreshed = false;
      var finished = false;
      var xhr = null;
      var timer = null;

      function finish(error, response) {
        if (finished) { return; }
        finished = true;
        callback(error, response);
      }

      function failOrRetry(type, status, retryAfterSec) {
        var delay;
        if (finished) { return; }
        if (attempts >= maxRetries || (type === 'http' && !RETRY_STATUS[status])) {
          finish({ type: type, status: status });
          return;
        }
        attempts += 1;
        // Jitter keeps a million TVs from retrying in the same second after an outage.
        delay = baseDelayMs * Math.pow(2, attempts - 1) * (0.5 + random() / 2);
        if (retryAfterSec > 0) { delay = retryAfterSec * 1000; }
        timer = timers.setTimeout(send, delay);
      }

      function handleUnauthorized() {
        if (!config.refreshToken || refreshed) { finish({ type: 'auth', status: 401 }); return; }
        refreshed = true;
        refresh(function (error) {
          if (finished) { return; }
          if (error) { finish({ type: 'auth', status: 401 }); } else { send(); }
        });
      }

      function handleLoad() {
        var data = null;
        if (xhr.status === 401) { handleUnauthorized(); return; }
        if (xhr.status < 200 || xhr.status >= 300) {
          failOrRetry('http', xhr.status, parseInt(xhr.getResponseHeader('Retry-After'), 10));
          return;
        }
        if (xhr.responseText) {
          // Hotel and campus Wi-Fi answers with an HTML sign-in page and status 200.
          try { data = JSON.parse(xhr.responseText); } catch (error) { finish({ type: 'parse', status: xhr.status }); return; }
        }
        finish(null, { status: xhr.status, data: data });
      }

      function send() {
        var token = config.getToken && config.getToken();
        var headers = spec.headers || {};
        timer = null;
        xhr = new XHR();
        xhr.open(method, spec.url, true);
        xhr.timeout = spec.timeoutMs || 15000; // Older engines throw when this is set before open().
        xhr.onload = handleLoad;
        xhr.onerror = function () { failOrRetry('network', 0); };
        xhr.ontimeout = function () { failOrRetry('timeout', 0); };
        if (token) { xhr.setRequestHeader('Authorization', 'Bearer ' + token); }
        if (spec.body !== undefined) { xhr.setRequestHeader('Content-Type', 'application/json'); }
        for (var name in headers) {
          if (Object.prototype.hasOwnProperty.call(headers, name)) { xhr.setRequestHeader(name, headers[name]); }
        }
        xhr.send(spec.body === undefined ? null : JSON.stringify(spec.body));
      }

      send();
      return {
        abort: function () {
          finished = true;
          if (timer !== null) { timers.clearTimeout(timer); timer = null; }
          if (xhr) { xhr.abort(); }
        }
      };
    }

    return { request: request };
  }

  return { createHttpClient: createHttpClient };
});
