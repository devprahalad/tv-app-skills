'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const epg = require('../../skills/tv-performance/assets/epg-grid.js');
const { FakeDocument } = require('../helpers/fake-dom.js');

const MIN = 60000;
const at = (h, m) => Date.UTC(2026, 0, 1, h, m || 0);
const show = (id, start, end) => ({ id, start, end });
const NEWS = [show('a', at(9, 30), at(10, 15)), show('b', at(10, 15), at(11)), show('c', at(11), at(13))];
const FILM = [show('film', at(8), at(14))];
const GAP = [show('x', at(10), at(10, 30)), show('y', at(12), at(13))];

test('programmes are clipped to the visible time window', () => {
  const cells = epg.layoutRow(NEWS, { windowStart: at(10), windowEnd: at(12), pxPerMinute: 10 });
  assert.deepEqual(cells.map((c) => [c.programme.id, c.left, c.width, c.startsBefore, c.endsAfter]), [
    ['a', 0, 150, true, false],
    ['b', 150, 450, false, false],
    ['c', 600, 600, false, true],
  ]);
});

test('programmes outside the window produce no cells', () => {
  assert.deepEqual(epg.layoutRow(NEWS, { windowStart: at(14), windowEnd: at(16), pxPerMinute: 10 }), []);
});

test('binary search finds the programme on air and returns -1 in gaps', () => {
  assert.equal(epg.findIndexAt(NEWS, at(10, 20)), 1);
  assert.equal(epg.findIndexAt(NEWS, at(10, 15)), 1);
  assert.equal(epg.findIndexAt(NEWS, at(13)), -1);
  assert.equal(epg.findIndexAt(GAP, at(11)), -1);
  assert.equal(epg.findIndexAt([], at(11)), -1);
});

function cursor(rows, time) {
  return epg.createCursor({ rows: (i) => rows[i], rowCount: rows.length, time, minTime: at(6), maxTime: at(23) });
}

test('right and left move programme by programme', () => {
  const c = cursor([NEWS], at(10, 20));
  assert.equal(c.current().programme.id, 'b');
  assert.equal(c.move('right'), true);
  assert.equal(c.current().programme.id, 'c');
  c.move('left');
  c.move('left');
  assert.equal(c.current().programme.id, 'a');
  assert.equal(c.move('left'), false);
});

test('moving through a row with one long programme does not lose the column', () => {
  const c = cursor([NEWS, FILM, NEWS], at(11, 30));
  c.move('down');
  assert.equal(c.current().programme.id, 'film');
  c.move('down');
  assert.equal(c.current().programme.id, 'c');
});

test('moving down into a gap picks the nearest programme but remembers the time', () => {
  const c = cursor([NEWS, GAP, NEWS], at(11, 50));
  c.move('down');
  assert.equal(c.current().programme.id, 'y');
  c.move('down');
  assert.equal(c.current().programme.id, 'c');
});

test('channels without any programme can still be focused', () => {
  const c = cursor([NEWS, []], at(10, 20));
  assert.equal(c.move('down'), true);
  assert.equal(c.current().programme, null);
  assert.equal(c.current().row, 1);
  assert.equal(c.move('down'), false);
});

test('the window follows the focused programme in whole steps', () => {
  const step = 30 * MIN;
  const opts = { windowMs: 120 * MIN, stepMs: step };
  assert.equal(epg.windowFor(show('p', at(10), at(10, 30)), at(10), opts), at(10));
  assert.equal(epg.windowFor(show('p', at(12), at(12, 30)), at(10), opts), at(10, 30));
  assert.equal(epg.windowFor(show('p', at(8, 40), at(9)), at(10), opts), at(8, 30));
});

test('a programme longer than the window aligns to its start when it is ahead', () => {
  const opts = { windowMs: 120 * MIN, stepMs: 30 * MIN };
  assert.equal(epg.windowFor(show('p', at(12), at(18)), at(10), opts), at(12));
  assert.equal(epg.windowFor(show('p', at(8), at(14)), at(10), opts), at(10));
});

test('drawing a row again reuses its cell nodes and hides the spare ones', () => {
  const doc = new FakeDocument();
  const row = doc.createElement('div');
  const drawn = [];
  const draw = epg.createRowRenderer({ rowNode: row, renderCell: (node, cell) => drawn.push(cell.programme.id) });
  draw(epg.layoutRow(NEWS, { windowStart: at(10), windowEnd: at(12), pxPerMinute: 10 }));
  const created = doc.created;
  draw(epg.layoutRow(FILM, { windowStart: at(10), windowEnd: at(12), pxPerMinute: 10 }));
  assert.equal(doc.created, created);
  assert.deepEqual(row.childNodes.map((n) => n.style.display), ['', 'none', 'none']);
  assert.equal(row.childNodes[0].style.width, '1200px');
  assert.deepEqual(drawn, ['a', 'b', 'c', 'film']);
});
