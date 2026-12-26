/*
 * virtual-list.js - a rail or list of any length with a constant number of DOM nodes.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   var list = TVSkills.createVirtualList({
 *     track: trackElement, count: 5000, itemSize: 300, visible: 6, buffer: 2, axis: 'x',
 *     render: function (node, index) { ... },      // fill a new or recycled node
 *     release: function (node) { images.unload(node.firstChild); }
 *   });
 *   list.show(42);                                 // scrolls only as far as needed
 *   list.focus(42);                                // shows the item and gives it the DOM focus
 *
 * CSS: the viewport needs overflow:hidden, the track position:relative, items position:absolute.
 * Only the track is moved with translate3d. One GPU layer per rail is cheap; one per card is not.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createVirtualList = factory().createVirtualList;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  // The half-open range of items that should have a node.
  function computeRange(view) {
    return {
      start: Math.max(0, view.first - view.buffer),
      end: Math.min(view.count, view.first + view.visible + view.buffer)
    };
  }

  function createVirtualList(options) {
    var track = options.track;
    var buffer = options.buffer === undefined ? 2 : options.buffer;
    var offset = options.axis === 'y' ? 'top' : 'left';
    var count = options.count;
    var first = 0;
    var nodes = {}; // item index -> node
    var pool = [];

    function recycle(index) {
      var node = nodes[index];
      delete nodes[index];
      if (options.release) { options.release(node, Number(index)); }
      track.removeChild(node);
      pool.push(node);
    }

    function mount(index) {
      var node = pool.pop() || track.ownerDocument.createElement('div');
      node.style[offset] = index * options.itemSize + 'px';
      nodes[index] = node;
      options.render(node, index);
      track.appendChild(node);
    }

    function update() {
      var range = computeRange({ first: first, visible: options.visible, buffer: buffer, count: count });
      var shift = -first * options.itemSize + 'px';
      var transform = offset === 'top' ? 'translate3d(0,' + shift + ',0)' : 'translate3d(' + shift + ',0,0)';
      for (var index in nodes) {
        if (index < range.start || index >= range.end) { recycle(index); }
      }
      for (var i = range.start; i < range.end; i++) {
        if (!nodes[i]) { mount(i); }
      }
      track.style.webkitTransform = transform; // Tizen 2.x and webOS TV 1.x-2.x
      track.style.transform = transform;
    }

    function clampFirst(value) {
      return Math.max(0, Math.min(value, count - options.visible));
    }

    function recycleAll() {
      for (var index in nodes) { recycle(index); }
    }

    function show(index) {
      var next = first;
      if (index < first) { next = index; }
      if (index >= first + options.visible) { next = index - options.visible + 1; }
      first = clampFirst(next);
      update();
    }

    // node.focus() makes the browser scroll the overflow:hidden parents, because the node is still outside
    // while the CSS transition runs. Then the rail stays shifted. Old engines ignore { preventScroll: true }.
    function focusNode(index) {
      var parents = [];
      var node;
      show(index);
      if (!nodes[index]) { return false; }
      for (node = track; node && node.nodeType === 1; node = node.parentNode) {
        parents.push({ node: node, left: node.scrollLeft, top: node.scrollTop });
      }
      nodes[index].focus();
      for (var i = 0; i < parents.length; i++) {
        parents[i].node.scrollLeft = parents[i].left;
        parents[i].node.scrollTop = parents[i].top;
      }
      return true;
    }

    update();

    return {
      show: show,
      focus: focusNode,
      nodeAt: function (index) { return nodes[index] || null; },
      firstVisible: function () { return first; },
      // Also use this when the data changed: every node is rendered again.
      setCount: function (value) {
        count = value;
        first = clampFirst(first);
        recycleAll();
        update();
      },
      destroy: function () {
        recycleAll();
        pool = [];
      }
    };
  }

  return { createVirtualList: createVirtualList, computeRange: computeRange };
});
