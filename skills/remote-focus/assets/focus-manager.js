/*
 * focus-manager.js - spatial navigation, focus memory, modal trapping and focus restoration.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * Markup contract:
 *   data-focusable            the element can receive focus (give it tabindex="-1")
 *   data-focus-key="movie-42" stable identity; focus survives a re-render of the element
 *   data-focus-section="row1" elements in the same section share focus memory
 *
 *   var focus = TVSkills.createFocusManager({ root: document.body, onFocus: scrollToCard });
 *   focus.focusFirst();
 *   focus.move('right');                  // returns false at an edge
 *   var close = focus.trap(dialogElement);
 *   close();                              // focus returns to where it was
 *
 * pickNext() is a pure function, so the geometry can be unit tested without a TV.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createFocusManager = factory().createFocusManager;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  // Focused cards are usually scaled up and overlap their neighbours a little.
  var OVERLAP_TOLERANCE = 0.5;

  function measure(from, to, direction) {
    var horizontal = direction === 'left' || direction === 'right';
    var forward = direction === 'right' || direction === 'down';
    var near = horizontal ? 'left' : 'top';
    var far = horizontal ? 'right' : 'bottom';
    var sideNear = horizontal ? 'top' : 'left';
    var sideFar = horizontal ? 'bottom' : 'right';
    var fromCentre = (from[near] + from[far]) / 2;
    var toCentre = (to[near] + to[far]) / 2;
    var gap = forward ? to[near] - from[far] : from[near] - to[far];
    var allowed = Math.min(from[far] - from[near], to[far] - to[near]) * OVERLAP_TOLERANCE;

    if (forward ? toCentre <= fromCentre : toCentre >= fromCentre) { return null; }
    if (gap < -allowed) { return null; }
    return {
      gap: Math.max(0, gap),
      sideGap: Math.max(0, to[sideNear] - from[sideFar], from[sideNear] - to[sideFar]),
      sideOffset: Math.abs((to[sideNear] + to[sideFar]) - (from[sideNear] + from[sideFar])) / 2
    };
  }

  function contains(outer, inner) {
    return outer.left <= inner.left && outer.right >= inner.right &&
      outer.top <= inner.top && outer.bottom >= inner.bottom;
  }

  // Returns the index of the best candidate rect, or -1.
  // Left/right stay in the current row whenever it has a candidate. Up/down take the nearest
  // row first and then the closest column.
  function pickNext(from, rects, direction) {
    var horizontal = direction === 'left' || direction === 'right';
    var best = -1;
    var bestScore = Infinity;
    for (var i = 0; i < rects.length; i++) {
      var rect = rects[i];
      if (rect.right <= rect.left || rect.bottom <= rect.top || contains(rect, from)) { continue; }
      var m = measure(from, rect, direction);
      if (!m) { continue; }
      var score = horizontal
        ? (m.sideGap > 0 ? 100000 : 0) + m.gap + m.sideGap * 2 + m.sideOffset * 0.1
        : m.gap * 10 + m.sideGap + m.sideOffset;
      if (score < bestScore) { best = i; bestScore = score; }
    }
    return best;
  }

  function createFocusManager(options) {
    var root = options.root;
    var focusClass = options.focusClass || 'is-focused';
    var scopes = [root];
    var current = null;
    var currentIndex = 0;
    var lastInSection = {};

    function scope() { return scopes[scopes.length - 1]; }

    function isUsable(element) {
      var rect;
      if (element.disabled || element.getAttribute('aria-disabled') === 'true') { return false; }
      rect = element.getBoundingClientRect();
      return rect.right > rect.left && rect.bottom > rect.top;
    }

    function candidates() {
      var nodes = scope().querySelectorAll('[data-focusable]');
      var result = [];
      for (var i = 0; i < nodes.length; i++) {
        if (isUsable(nodes[i])) { result.push(nodes[i]); }
      }
      return result;
    }

    function sectionOf(element) {
      while (element && element !== root.parentNode) {
        if (element.getAttribute && element.getAttribute('data-focus-section')) { return element; }
        element = element.parentNode;
      }
      return null;
    }

    function sectionName(section) { return section && section.getAttribute('data-focus-section'); }

    function keyOf(element) { return element && element.getAttribute('data-focus-key'); }

    function findByKey(key, list) {
      for (var i = 0; key && i < list.length; i++) {
        if (keyOf(list[i]) === key) { return list[i]; }
      }
      return null;
    }

    // element.focus() scrolls overflow:hidden parents, which fights transform-based scrolling.
    // preventScroll is not supported by older TV engines, so put the scroll offsets back.
    function focusWithoutScrolling(element) {
      var parents = [];
      var node = element.parentNode;
      while (node && node.nodeType === 1) {
        parents.push([node, node.scrollLeft, node.scrollTop]);
        node = node.parentNode;
      }
      element.focus();
      for (var i = 0; i < parents.length; i++) {
        if (parents[i][0].scrollLeft !== parents[i][1]) { parents[i][0].scrollLeft = parents[i][1]; }
        if (parents[i][0].scrollTop !== parents[i][2]) { parents[i][0].scrollTop = parents[i][2]; }
      }
    }

    function focus(element) {
      var previous = current;
      var section;
      if (!element) { return false; }
      if (previous && previous !== element) { previous.classList.remove(focusClass); }
      current = element;
      currentIndex = Math.max(0, candidates().indexOf(element));
      section = sectionName(sectionOf(element));
      if (section) { lastInSection[section] = keyOf(element) || element; }
      element.classList.add(focusClass);
      focusWithoutScrolling(element);
      if (options.onFocus) { options.onFocus(element, previous); }
      return true;
    }

    function inDocument(element) {
      return !!element && (element.ownerDocument.documentElement || element).contains(element);
    }

    // Call after the DOM changed. If the focused element was replaced or removed, focus moves to
    // the element with the same data-focus-key, or else to the one now at the same position.
    function refresh() {
      var list;
      if (current && inDocument(current) && scope().contains(current) && isUsable(current)) { return true; }
      list = candidates();
      return focus(findByKey(keyOf(current), list) || list[Math.min(currentIndex, list.length - 1)]);
    }

    function remembered(section) {
      var value = lastInSection[sectionName(section)];
      var list;
      if (!value) { return null; }
      if (typeof value !== 'string') { return inDocument(value) && isUsable(value) ? value : null; }
      list = section.querySelectorAll('[data-focus-key]');
      value = findByKey(value, list);
      return value && isUsable(value) ? value : null;
    }

    // The element with the real focus. It can be one that other code focused: a card of a virtual
    // list, or an element under the pointer.
    function activeElement() {
      var active = root.ownerDocument && root.ownerDocument.activeElement;
      return active && active !== root && root.contains(active) ? active : current;
    }

    function move(direction) {
      var list;
      var rects = [];
      var next;
      var section;
      var active = activeElement();
      if (active !== current && candidates().indexOf(active) >= 0) { focus(active); }
      if (!current || !inDocument(current)) { return refresh(); }
      list = candidates();
      for (var i = 0; i < list.length; i++) {
        rects.push(list[i] === current ? { left: 0, right: 0, top: 0, bottom: 0 } : list[i].getBoundingClientRect());
      }
      next = list[pickNext(current.getBoundingClientRect(), rects, direction)];
      if (!next) { return false; }
      section = sectionOf(next);
      if (section && section !== sectionOf(current)) { next = remembered(section) || next; }
      return focus(next);
    }

    function focusFirst() { return focus(candidates()[0]); }

    // Keeps focus inside the element until the returned function is called, then restores it.
    function trap(element, initial) {
      var returnTo = activeElement();
      var returnKey = keyOf(returnTo);
      var managed = !!returnTo && returnTo.hasAttribute('data-focusable');
      scopes.push(element);
      if (!focus(initial || candidates()[0]) && returnTo) { returnTo.classList.remove(focusClass); }
      return function release() {
        var index = scopes.lastIndexOf(element);
        var wasActive = index === scopes.length - 1;
        if (index < 0) { return; }
        scopes.splice(index, 1);
        if (!wasActive) { return; }
        if (inDocument(returnTo) && isUsable(returnTo)) {
          if (managed) { focus(returnTo); } else { focusWithoutScrolling(returnTo); }
          return;
        }
        focus(findByKey(returnKey, candidates()) || candidates()[0]);
      };
    }

    return {
      move: move,
      focus: focus,
      focusFirst: focusFirst,
      refresh: refresh,
      trap: trap,
      current: function () { return current; }
    };
  }

  return { createFocusManager: createFocusManager, pickNext: pickNext };
});
