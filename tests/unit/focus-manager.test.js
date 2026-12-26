'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { pickNext } = require('../../skills/remote-focus/assets/focus-manager.js');

const rect = (left, top, width = 100, height = 100) => ({ left, top, right: left + width, bottom: top + height });
const pick = (from, rects, direction) => pickNext(from, rects, direction);

test('returns -1 when nothing lies in that direction', () => {
  assert.equal(pick(rect(0, 0), [rect(200, 0)], 'left'), -1);
  assert.equal(pick(rect(0, 0), [], 'right'), -1);
});

test('right picks the nearest neighbour in the same row', () => {
  assert.equal(pick(rect(0, 0), [rect(400, 0), rect(200, 0)], 'right'), 1);
});

test('right prefers a farther element in the same row over a nearer one in another row', () => {
  assert.equal(pick(rect(0, 0), [rect(110, 150), rect(300, 0)], 'right'), 1);
});

test('down goes to the nearest row, then the closest column', () => {
  const rows = [rect(600, 200), rect(20, 200), rect(0, 400)];
  assert.equal(pick(rect(0, 0), rows, 'down'), 1);
});

test('left reaches a side menu whose items do not line up with the current row', () => {
  const menu = [rect(0, 0, 80, 40), rect(0, 60, 80, 40)];
  assert.equal(pick(rect(200, 300), menu, 'left'), 1);
});

test('elements that overlap by a focus-scale transform still count as neighbours', () => {
  // A focused card scaled up by 10% overlaps the next card by 10px.
  assert.equal(pick(rect(0, 0, 220, 100), [rect(210, 0, 200, 100)], 'right'), 0);
});

test('an element that contains the current one is not a move target', () => {
  assert.equal(pick(rect(100, 100), [rect(0, 0, 400, 400)], 'right'), -1);
});

test('zero-size rects are ignored because they belong to hidden elements', () => {
  assert.equal(pick(rect(0, 0), [rect(200, 0, 0, 0), rect(400, 0)], 'right'), 1);
});
