'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const SKIP = new Set(['node_modules', '.git', 'dist', 'results', 'vendor']);

/** All files below dir, as paths relative to the repository. Symlinks are not followed. */
function walk(dir = '.') {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const relative = path.posix.join(dir, entry.name);
    if (SKIP.has(entry.name) || entry.isSymbolicLink()) return [];
    return entry.isDirectory() ? walk(relative) : [relative];
  });
}

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(ROOT, file));
const skillNames = () => fs.readdirSync(path.join(ROOT, 'skills')).filter((name) => exists(`skills/${name}/SKILL.md`));

/** Fenced code blocks of a Markdown text: [{ lang, code, line }]. Indented fences are dedented. */
function codeBlocks(markdown) {
  const blocks = [];
  let open = null;
  markdown.split('\n').forEach((text, index) => {
    const fence = text.match(/^(\s*)(```+)\s*([\w-]*)/);
    if (open) {
      if (fence && fence[2].length >= open.ticks && !fence[3]) {
        blocks.push({ lang: open.lang, code: open.lines.join('\n'), line: open.line });
        open = null;
      } else {
        open.lines.push(text.startsWith(open.indent) ? text.slice(open.indent.length) : text);
      }
    } else if (fence) {
      open = { indent: fence[1], ticks: fence[2].length, lang: fence[3], lines: [], line: index + 2 };
    }
  });
  return blocks;
}

module.exports = { ROOT, walk, read, exists, skillNames, codeBlocks };
