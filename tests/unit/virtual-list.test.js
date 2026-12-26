'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { computeRange, createVirtualList } = require('../../skills/tv-performance/assets/virtual-list.js');
const { FakeDocument } = require('../helpers/fake-dom.js');

test('the range covers the visible items plus a buffer on both sides, clamped to the list', () => {
  assert.deepEqual(computeRange({ first: 10, visible: 6, buffer: 2, count: 1000 }), { start: 8, end: 18 });
  assert.deepEqual(computeRange({ first: 0, visible: 6, buffer: 2, count: 1000 }), { start: 0, end: 8 });
  assert.deepEqual(computeRange({ first: 996, visible: 6, buffer: 2, count: 1000 }), { start: 994, end: 1000 });
  assert.deepEqual(computeRange({ first: 0, visible: 6, buffer: 2, count: 3 }), { start: 0, end: 3 });
});

function setup(count, overrides) {
  const doc = new FakeDocument();
  const track = doc.createElement('div');
  const renders = [];
  const list = createVirtualList(Object.assign({
    track, count, itemSize: 300, visible: 6, buffer: 2,
    render: (node, index) => { node.index = index; renders.push(index); },
    release: () => {},
  }, overrides));
  return { doc, track, list, renders };
}

test('a list of 5000 items keeps a constant number of nodes while scrolling end to end', () => {
  const { doc, track, list } = setup(5000);
  const before = doc.created;
  for (let i = 0; i < 5000; i++) list.show(i);
  assert.ok(track.childNodes.length <= 10);
  assert.ok(doc.created <= 11, 'created ' + doc.created);
  assert.ok(before > 1);
});

test('moving by one renders one new item and leaves the others alone', () => {
  const { list, renders } = setup(1000);
  list.show(20);
  renders.length = 0;
  list.show(21);
  assert.equal(renders.length, 1);
});

test('only the track is a GPU layer; items are placed with plain offsets', () => {
  const { track, list } = setup(1000);
  list.show(20);
  const node = list.nodeAt(20);
  assert.equal(node.style.left, '6000px');
  assert.equal(node.style.transform, undefined);
  assert.equal(track.style.transform, 'translate3d(' + -list.firstVisible() * 300 + 'px,0,0)');
});

test('the target item ends up inside the visible window, also at both ends', () => {
  const { list } = setup(50);
  for (const i of [0, 7, 49, 3, 25]) {
    list.show(i);
    assert.ok(i >= list.firstVisible() && i < list.firstVisible() + 6, 'item ' + i);
    assert.equal(list.nodeAt(i).index, i);
  }
  list.show(49);
  assert.equal(list.firstVisible(), 44);
});

test('vertical lists move on the Y axis', () => {
  const { list } = setup(100, { axis: 'y' });
  list.show(10);
  assert.equal(list.nodeAt(10).style.top, '3000px');
});

test('release is called for recycled nodes so images can be unloaded', () => {
  const released = [];
  const { list } = setup(100, { release: (node, index) => released.push(index) });
  list.show(0);
  list.show(50);
  assert.ok(released.includes(0));
});

test('setCount shrinks the list and keeps the position valid', () => {
  const { list, track } = setup(100);
  list.show(99);
  list.setCount(3);
  assert.equal(list.firstVisible(), 0);
  assert.equal(track.childNodes.length, 3);
});

test('destroy removes and releases every node', () => {
  const released = [];
  const { list, track } = setup(100, { release: (node, index) => released.push(index) });
  list.destroy();
  assert.equal(track.childNodes.length, 0);
  assert.equal(released.length, 8);
});
