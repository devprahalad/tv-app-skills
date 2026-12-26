'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '../../skills/legacy-tv-support/assets/polyfills.js'), 'utf8');

// A realm with the ES2015+ methods removed, like the engines in the oldest TVs.
function oldRealm() {
  const context = vm.createContext({});
  vm.runInContext(`
    delete Object.assign; delete Array.prototype.find; delete Array.prototype.findIndex;
    delete Array.prototype.includes; delete Array.from; delete String.prototype.includes;
    delete String.prototype.startsWith; delete String.prototype.endsWith; delete Number.isFinite;
  `, context);
  assert.equal(vm.runInContext('typeof Object.assign', context), 'undefined');
  vm.runInContext(code, context);
  return (expression) => vm.runInContext('JSON.stringify(' + expression + ')', context);
}

test('missing methods are added and behave like the standard ones', () => {
  const run = oldRealm();
  assert.equal(run('Object.assign({a:1}, null, {b:2}, {a:3})'), '{"a":3,"b":2}');
  assert.equal(run('[1,2,3].find(function (x) { return x > 1; })'), '2');
  assert.equal(run('[1,2,3].findIndex(function (x) { return x > 5; })'), '-1');
  assert.equal(run('[1,NaN].includes(NaN)'), 'true');
  assert.equal(run('[1,2].includes(2, 2)'), 'false');
  assert.equal(run('Array.from({length:2, 0:"a", 1:"b"}, function (x) { return x + x; })'), '["aa","bb"]');
  assert.equal(run('"tizen".includes("ize")'), 'true');
  assert.equal(run('"tizen".startsWith("zen", 2)'), 'true');
  assert.equal(run('"tizen".endsWith("tiz", 3)'), 'true');
  assert.equal(run('[Number.isFinite("5"), Number.isFinite(5)]'), '[false,true]');
});

test('added methods are not enumerable, so for-in over arrays stays clean', () => {
  const run = oldRealm();
  assert.equal(run('(function () { var keys = []; for (var k in ["x"]) { keys.push(k); } return keys; })()'), '["0"]');
});

test('native implementations are left alone', () => {
  const context = vm.createContext({});
  assert.equal(vm.runInContext('var before = Object.assign;' + code + '; before === Object.assign', context), true);
});
