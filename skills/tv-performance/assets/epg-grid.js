/*
 * epg-grid.js - layout, navigation and drawing for a programme guide.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * A guide of 500 channels x 7 days holds over 100,000 programmes. Only the cells of the visible
 * channels and hours may exist in the DOM. Combine this file with virtual-list.js (axis: 'y')
 * for the channel rows.
 *
 * Programmes are { start, end, ... } in epoch milliseconds, sorted by start, without overlaps.
 * Focus is a point in time plus a row, not a DOM position. That is why moving down through a
 * three-hour film and out again returns to the same column.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.epg = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  // Index of the first programme that ends after the given time (binary search).
  function firstEndingAfter(programmes, time) {
    var low = 0;
    var high = programmes.length;
    while (low < high) {
      var middle = (low + high) >> 1;
      if (programmes[middle].end > time) { high = middle; } else { low = middle + 1; }
    }
    return low;
  }

  function findIndexAt(programmes, time) {
    var index = firstEndingAfter(programmes, time);
    return index < programmes.length && programmes[index].start <= time ? index : -1;
  }

  function findNearest(programmes, time) {
    var index = firstEndingAfter(programmes, time);
    if (!programmes.length) { return -1; }
    if (index === programmes.length) { return index - 1; }
    if (index > 0 && programmes[index].start > time &&
        time - programmes[index - 1].end < programmes[index].start - time) { return index - 1; }
    return index;
  }

  // view: { windowStart, windowEnd, pxPerMinute }. Returns the cells to draw for one channel.
  function layoutRow(programmes, view) {
    var cells = [];
    var pxPerMs = view.pxPerMinute / 60000;
    for (var i = firstEndingAfter(programmes, view.windowStart); i < programmes.length; i++) {
      var programme = programmes[i];
      if (programme.start >= view.windowEnd) { break; }
      var start = Math.max(programme.start, view.windowStart);
      var end = Math.min(programme.end, view.windowEnd);
      cells.push({
        programme: programme,
        left: Math.round((start - view.windowStart) * pxPerMs),
        width: Math.round((end - start) * pxPerMs),
        startsBefore: programme.start < view.windowStart,
        endsAfter: programme.end > view.windowEnd
      });
    }
    return cells;
  }

  // options: { rows: function (index) -> programmes, rowCount, time, minTime }
  function createCursor(options) {
    var row = options.row || 0;
    var time = options.time;

    function index() { return findNearest(options.rows(row), time); }

    function current() {
      var i = index();
      return { row: row, index: i, programme: i < 0 ? null : options.rows(row)[i] };
    }

    function move(direction) {
      var step = direction === 'right' || direction === 'down' ? 1 : -1;
      var programme;
      if (direction === 'up' || direction === 'down') {
        if (row + step < 0 || row + step >= options.rowCount) { return false; }
        row += step; // time stays, so the column is remembered
        return true;
      }
      programme = index() < 0 ? null : options.rows(row)[index() + step];
      if (!programme) { return false; }
      time = Math.max(programme.start, options.minTime || 0);
      return true;
    }

    return { current: current, move: move };
  }

  // Start of the visible window after focusing a programme. options: { windowMs, stepMs }
  function windowFor(programme, windowStart, options) {
    var step = options.stepMs;
    var windowEnd = windowStart + options.windowMs;
    if (programme.end - programme.start >= options.windowMs) {
      if (programme.start < windowEnd && programme.end > windowStart) { return windowStart; }
      return Math.floor(programme.start / step) * step;
    }
    if (programme.start < windowStart) { return Math.floor(programme.start / step) * step; }
    if (programme.end > windowEnd) { return Math.ceil((programme.end - options.windowMs) / step) * step; }
    return windowStart;
  }

  // Draws the cells of one row and reuses its nodes on every redraw.
  function createRowRenderer(options) {
    var rowNode = options.rowNode;
    var nodes = [];
    return function draw(cells) {
      for (var i = 0; i < cells.length; i++) {
        if (!nodes[i]) {
          nodes[i] = rowNode.ownerDocument.createElement('div');
          rowNode.appendChild(nodes[i]);
        }
        nodes[i].style.display = '';
        nodes[i].style.left = cells[i].left + 'px';
        nodes[i].style.width = cells[i].width + 'px';
        options.renderCell(nodes[i], cells[i]);
      }
      for (; i < nodes.length; i++) { nodes[i].style.display = 'none'; }
    };
  }

  return {
    layoutRow: layoutRow,
    findIndexAt: findIndexAt,
    createCursor: createCursor,
    windowFor: windowFor,
    createRowRenderer: createRowRenderer
  };
});
