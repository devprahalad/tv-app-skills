'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ROOT } = require('../helpers/repo');
const { extractLinks, slugs, checkInternal } = require('../../scripts/check-links.js');

describe('extractLinks', () => {
  test('finds inline links, reference definitions and bare addresses', () => {
    const links = extractLinks('[a](one.md) and [b][x]\nhttps://example.com/bare.\n\n[x]: https://example.com/ref\n');
    assert.deepEqual(links.map((link) => link.target).sort(), ['https://example.com/bare', 'https://example.com/ref', 'one.md']);
  });
  test('ignores code', () => {
    assert.deepEqual(extractLinks('```js\n// [a](b.md) https://api.example.com\n```\n`[c](d.md)`'), []);
  });
  test('reports the line', () => assert.equal(extractLinks('\n\n[a](one.md)')[0].line, 3));
});

test('slugs follow GitHub: lower case, punctuation removed, duplicates numbered', () => {
  assert.deepEqual([...slugs('# What\'s new?\n## A `b` / c\n## Same\n## Same\n')], ['whats-new', 'a-b--c', 'same', 'same-1']);
});

test('checkInternal reports missing files and anchors', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'links-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'a.md'), '# Top\n[ok](b.md#title) [ok](#top) [bad](c.md) [bad](b.md#nope)');
  fs.writeFileSync(path.join(dir, 'b.md'), '# Title');
  assert.deepEqual(checkInternal(dir).map((problem) => problem.target), ['c.md', 'b.md#nope']);
});

test('all internal links of this repository work', () => {
  assert.deepEqual(checkInternal(ROOT).map((problem) => `${problem.file}:${problem.line} ${problem.target}`), []);
});
