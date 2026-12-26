'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHttpClient } = require('../../skills/legacy-tv-support/assets/http-client.js');
const { createFakeTimers } = require('../helpers/fake-timers.js');

function setup(overrides) {
  const sent = [];
  class FakeXHR {
    constructor() { this.headers = {}; this.responseHeaders = {}; }
    open(method, url) { this.method = method; this.url = url; }
    setRequestHeader(k, v) { this.headers[k] = v; }
    getResponseHeader(k) { return this.responseHeaders[k] || null; }
    send(body) { this.body = body; sent.push(this); }
    abort() { this.aborted = true; if (this.onabort) this.onabort(); }
    respond(status, body, headers) {
      this.status = status;
      this.responseText = body === undefined ? '' : body;
      this.responseHeaders = headers || {};
      this.onload();
    }
  }
  const timers = createFakeTimers();
  const http = createHttpClient(Object.assign({ XMLHttpRequest: FakeXHR, timers, baseDelayMs: 1000, random: () => 1 }, overrides));
  const results = [];
  const done = (error, response) => results.push(error ? ['error', error.type, error.status] : ['ok', response.status, response.data]);
  return { http, sent, timers, results, done };
}

test('parses JSON and passes the status', () => {
  const { http, sent, results, done } = setup();
  http.request({ url: '/home' }, done);
  sent[0].respond(200, '{"rows":[1]}');
  assert.deepEqual(results, [['ok', 200, { rows: [1] }]]);
});

test('sends a JSON body with its content type', () => {
  const { http, sent, done } = setup();
  http.request({ method: 'POST', url: '/login', body: { a: 1 } }, done);
  assert.equal(sent[0].body, '{"a":1}');
  assert.equal(sent[0].headers['Content-Type'], 'application/json');
});

test('sets the timeout after open, which older engines require', () => {
  const { http, sent, done } = setup();
  http.request({ url: '/a', timeoutMs: 5000 }, done);
  assert.equal(sent[0].timeout, 5000);
});

test('a captive portal page instead of JSON is a parse error, not a crash', () => {
  const { http, sent, results, done } = setup();
  http.request({ url: '/a' }, done);
  sent[0].respond(200, '<html>Sign in to Wi-Fi</html>');
  assert.deepEqual(results, [['error', 'parse', 200]]);
});

test('204 responses have no data', () => {
  const { http, sent, results, done } = setup();
  http.request({ url: '/a' }, done);
  sent[0].respond(204, '');
  assert.deepEqual(results, [['ok', 204, null]]);
});

test('GET requests retry on network errors, timeouts and 503, then succeed', () => {
  const { http, sent, timers, results, done } = setup({ maxRetries: 3 });
  http.request({ url: '/a' }, done);
  sent[0].onerror();
  timers.advance(1000);
  sent[1].ontimeout();
  timers.advance(2000);
  sent[2].respond(503);
  timers.advance(4000);
  sent[3].respond(200, '1');
  assert.deepEqual(results, [['ok', 200, 1]]);
});

test('POST is never repeated, because it may have been processed', () => {
  const { http, sent, timers, results, done } = setup();
  http.request({ method: 'POST', url: '/purchase', body: {} }, done);
  sent[0].ontimeout();
  timers.advance(60000);
  assert.equal(sent.length, 1);
  assert.deepEqual(results, [['error', 'timeout', 0]]);
});

test('404 is reported at once', () => {
  const { http, sent, timers, results, done } = setup();
  http.request({ url: '/a' }, done);
  sent[0].respond(404, '{}');
  timers.advance(60000);
  assert.equal(sent.length, 1);
  assert.deepEqual(results, [['error', 'http', 404]]);
});

test('Retry-After overrides the backoff delay', () => {
  const { http, sent, timers, done } = setup();
  http.request({ url: '/a' }, done);
  sent[0].respond(429, '', { 'Retry-After': '7' });
  timers.advance(6999);
  assert.equal(sent.length, 1);
  timers.advance(1);
  assert.equal(sent.length, 2);
});

test('abort stops the request, any retry and the callback', () => {
  const { http, sent, timers, results, done } = setup();
  const first = http.request({ url: '/a' }, done);
  first.abort();
  assert.equal(sent[0].aborted, true);
  const second = http.request({ url: '/b' }, done);
  sent[1].onerror();
  second.abort();
  timers.advance(60000);
  assert.equal(sent.length, 2);
  assert.deepEqual(results, []);
});

test('expired tokens are refreshed once for all requests that failed together', () => {
  let token = 'old';
  const refreshes = [];
  const { http, sent, results, done } = setup({
    getToken: () => token,
    refreshToken: (cb) => refreshes.push(cb),
  });
  http.request({ url: '/a' }, done);
  http.request({ url: '/b' }, done);
  assert.equal(sent[0].headers.Authorization, 'Bearer old');
  sent[0].respond(401);
  sent[1].respond(401);
  assert.equal(refreshes.length, 1);
  token = 'new';
  refreshes[0](null);
  assert.equal(sent[2].headers.Authorization, 'Bearer new');
  sent[2].respond(200, '"a"');
  sent[3].respond(200, '"b"');
  assert.deepEqual(results, [['ok', 200, 'a'], ['ok', 200, 'b']]);
});

test('a second 401 after the refresh ends in an auth error, not a loop', () => {
  const refreshes = [];
  const { http, sent, results, done } = setup({ getToken: () => 't', refreshToken: (cb) => refreshes.push(cb) });
  http.request({ url: '/a' }, done);
  sent[0].respond(401);
  refreshes[0](null);
  sent[1].respond(401);
  assert.equal(refreshes.length, 1);
  assert.deepEqual(results, [['error', 'auth', 401]]);
});

test('a failed refresh rejects every waiting request', () => {
  const refreshes = [];
  const { http, sent, results, done } = setup({ getToken: () => 't', refreshToken: (cb) => refreshes.push(cb) });
  http.request({ url: '/a' }, done);
  http.request({ url: '/b' }, done);
  sent[0].respond(401);
  sent[1].respond(401);
  refreshes[0](new Error('expired'));
  assert.deepEqual(results, [['error', 'auth', 401], ['error', 'auth', 401]]);
});
