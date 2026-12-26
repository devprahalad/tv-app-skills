/*
 * polyfills.js - the few ES2015-2016 methods that hand-written TV code uses most.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * Load it before any other script. It does not add Promise, Map, Set, Symbol or fetch.
 * If a library needs those, use core-js (MIT, https://github.com/zloirock/core-js) instead of this file.
 */
(function () {
  'use strict';

  function define(target, name, value) {
    if (typeof target[name] === 'function') { return; }
    // Non-enumerable, so for-in loops over arrays do not see the new method.
    Object.defineProperty(target, name, { value: value, configurable: true, writable: true, enumerable: false });
  }

  function findIndex(list, test, context) {
    for (var i = 0; i < list.length; i++) {
      if (test.call(context, list[i], i, list)) { return i; }
    }
    return -1;
  }

  define(Object, 'assign', function (target) {
    for (var i = 1; i < arguments.length; i++) {
      var source = arguments[i];
      for (var key in source) {
        if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; }
      }
    }
    return target;
  });

  define(Number, 'isFinite', function (value) { return typeof value === 'number' && isFinite(value); });

  define(Array, 'from', function (source, map, context) {
    var result = [];
    for (var i = 0; i < source.length; i++) { result.push(map ? map.call(context, source[i], i) : source[i]); }
    return result;
  });

  define(Array.prototype, 'findIndex', function (test, context) { return findIndex(this, test, context); });

  define(Array.prototype, 'find', function (test, context) {
    var index = findIndex(this, test, context);
    return index < 0 ? undefined : this[index];
  });

  define(Array.prototype, 'includes', function (value, from) {
    var start = from || 0;
    for (var i = start < 0 ? Math.max(0, this.length + start) : start; i < this.length; i++) {
      if (this[i] === value || (this[i] !== this[i] && value !== value)) { return true; }
    }
    return false;
  });

  define(String.prototype, 'includes', function (text, from) { return this.indexOf(text, from) !== -1; });

  define(String.prototype, 'startsWith', function (text, from) {
    var start = from || 0;
    return this.slice(start, start + text.length) === String(text);
  });

  define(String.prototype, 'endsWith', function (text, length) {
    var end = length === undefined ? this.length : Math.min(length, this.length);
    return this.slice(Math.max(0, end - text.length), end) === String(text);
  });
})();
