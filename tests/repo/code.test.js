'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const acorn = require('acorn');
const { walk, read, codeBlocks } = require('../helpers/repo');

const browserCode = walk().filter((file) => /^(skills\/[^/]+\/assets|examples\/.*|templates\/.*)\/[^/]+\.js$/.test(file));

// Missing on at least one supported engine (WebKit of 2014-2016 TVs, Chromium 38).
const TOO_NEW = [
  /\bnew Promise\b|\bPromise\.(?!prototype)/, /\bfetch\(/, /\bnew (Map|Set|WeakMap|Proxy|URL|AbortController)\b/, /\bSymbol\(/,
  /\bObject\.(assign|entries|values)\(/, /\bArray\.from\(/, /\.(includes|startsWith|endsWith|padStart|repeat)\(/, /\.find(Index)?\(/,
  /\.(closest|append|prepend|replaceWith|matches)\(/, /[a-z]\.remove\(\)/, /\bnew (IntersectionObserver|ResizeObserver)\b/,
  /\bNumber\.(isFinite|isInteger|isNaN)\(/, /querySelectorAll\([^)]*\)\.forEach/, /classList\.toggle\([^)]*,/,
];
const ALLOWED = { 'skills/legacy-tv-support/assets/polyfills.js': 'defines these methods', 'skills/legacy-tv-support/assets/capabilities.js': 'tests for them' };

test('there is browser code to check', () => assert.ok(browserCode.length >= 17));

for (const file of browserCode) {
  describe(file, () => {
    test('is valid ES5', () => acorn.parse(read(file), { ecmaVersion: 5, sourceType: 'script' }));

    test('uses no API that old TVs lack', { skip: ALLOWED[file] }, () => {
      const code = read(file).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      for (const pattern of TOO_NEW) assert.doesNotMatch(code, pattern);
    });
  });
}

describe('code blocks in Markdown files', () => {
  for (const file of walk().filter((name) => name.endsWith('.md') && !name.startsWith('evals/'))) {
    const blocks = codeBlocks(read(file)).filter((block) => ['js', 'json', 'javascript'].includes(block.lang));
    if (blocks.length === 0) continue;
    test(file, () => {
      for (const block of blocks) {
        try {
          if (block.lang === 'json') JSON.parse(block.code);
          else parseAny(block.code);
        } catch (error) {
          assert.fail(`${file}:${block.line} ${error.message}`);
        }
      }
    });
  }
});

/** A block can be a script, a module or a single object. */
function parseAny(code) {
  const options = { ecmaVersion: 'latest', allowReturnOutsideFunction: true };
  const attempts = [
    () => acorn.parse(code, { ...options, sourceType: 'script' }),
    () => acorn.parse(code, { ...options, sourceType: 'module' }),
    () => acorn.parse(`(${code})`, options),
  ];
  let first;
  for (const attempt of attempts) {
    try { return attempt(); } catch (error) { first = first || error; }
  }
  throw first;
}
