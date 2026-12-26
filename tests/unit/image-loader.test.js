'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createImageLoader } = require('../../skills/tv-performance/assets/image-loader.js');
const { FakeDocument } = require('../helpers/fake-dom.js');

const doc = new FakeDocument();
const image = () => doc.createElement('img');

test('starts only a few downloads at once and continues as they finish', () => {
  const loader = createImageLoader({ maxConcurrent: 2 });
  const imgs = [image(), image(), image()];
  imgs.forEach((img, i) => loader.load(img, 'p' + i + '.jpg'));
  assert.deepEqual(imgs.map((i) => i.getAttribute('src')), ['p0.jpg', 'p1.jpg', null]);
  imgs[0].emit('load');
  assert.equal(imgs[2].getAttribute('src'), 'p2.jpg');
});

test('a failed image frees its slot and gets the placeholder', () => {
  const loader = createImageLoader({ maxConcurrent: 1, placeholder: 'blank.png' });
  const [a, b] = [image(), image()];
  loader.load(a, 'broken.jpg');
  loader.load(b, 'ok.jpg');
  a.emit('error');
  assert.equal(a.getAttribute('src'), 'blank.png');
  assert.equal(b.getAttribute('src'), 'ok.jpg');
});

test('unload clears src so the decoded bitmap can be freed, and cancels a queued load', () => {
  const loader = createImageLoader({ maxConcurrent: 1 });
  const [a, b] = [image(), image()];
  loader.load(a, 'a.jpg');
  loader.load(b, 'b.jpg');
  loader.unload(b);
  loader.unload(a);
  assert.equal(a.getAttribute('src'), null);
  assert.equal(b.getAttribute('src'), null);
  assert.equal(loader.stats().active, 0);
});

test('reusing an element for another image ignores the first request', () => {
  const loader = createImageLoader({ maxConcurrent: 1 });
  const a = image();
  loader.load(a, 'old.jpg');
  loader.load(a, 'new.jpg');
  assert.equal(a.getAttribute('src'), 'new.jpg');
  assert.equal(loader.stats().active, 1);
  a.emit('load');
  assert.equal(loader.stats().active, 0);
});

test('loading the same URL into the same element again does nothing', () => {
  const loader = createImageLoader({ maxConcurrent: 1 });
  const a = image();
  loader.load(a, 'a.jpg');
  a.emit('load');
  loader.load(a, 'a.jpg');
  assert.equal(loader.stats().active, 0);
});

test('newest requests go first, because the user has already scrolled past the older ones', () => {
  const loader = createImageLoader({ maxConcurrent: 1 });
  const imgs = [image(), image(), image()];
  imgs.forEach((img, i) => loader.load(img, 'p' + i + '.jpg'));
  imgs[0].emit('load');
  assert.equal(imgs[1].getAttribute('src'), null);
  assert.equal(imgs[2].getAttribute('src'), 'p2.jpg');
});

test('listeners do not pile up on recycled elements', () => {
  const loader = createImageLoader({ maxConcurrent: 4 });
  const a = image();
  for (let i = 0; i < 10; i++) { loader.load(a, i + '.jpg'); a.emit('load'); }
  loader.unload(a);
  assert.equal(a.listenerCount(), 0);
});
