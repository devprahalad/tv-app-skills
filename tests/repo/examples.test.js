'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read, exists } = require('../helpers/repo');

const SECTIONS = ['## Problem', '## Implementation', '## Explanation', '## Platform compatibility', '## Common mistakes', '## Testing', '## Verification status'];
const folders = exists('examples') ? fs.readdirSync(path.join(ROOT, 'examples')).filter((name) => /^\d\d-/.test(name)).sort() : [];

test('there are twelve numbered examples', () => {
  assert.deepEqual(folders.map((name) => name.slice(0, 2)), Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')));
});

for (const name of folders) {
  describe(name, () => {
    const text = read(`examples/${name}/README.md`);
    test('has all sections in the same order', () => {
      const found = text.split('\n').filter((line) => line.startsWith('## '));
      assert.deepEqual(found.filter((line) => SECTIONS.includes(line)), SECTIONS);
    });
    test('uses a canonical module and links an official source', () => {
      assert.match(text, /\]\(\.\.\/\.\.\/skills\/[a-z-]+\/assets\/[a-z-]+\.js\)/);
      assert.match(text, /https:\/\/(developer\.samsung\.com|webostv\.developer\.lge\.com)/);
    });
    test('says what was verified and does not claim a TV test', () => {
      const status = text.split('## Verification status')[1];
      assert.match(status, /not (been )?tested on a (real )?TV/i);
    });
  });
}

test('the list of examples links all of them', () => {
  const list = read('examples/README.md');
  for (const name of folders) assert.ok(list.includes(`](${name}/README.md)`), name);
});
