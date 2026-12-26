#!/usr/bin/env node
'use strict';
/*
 * Checks the links in all Markdown files.
 *   node scripts/check-links.js            files and headings in this repository
 *   node scripts/check-links.js --online   web addresses too
 */
const fs = require('node:fs');
const path = require('node:path');

const SKIP = new Set(['node_modules', '.git', 'dist', 'results', 'vendor']);

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name) || entry.isSymbolicLink()) return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return entry.name.endsWith('.md') ? [full] : [];
  });
}

/** Replaces code by spaces, so that line numbers stay the same. */
function withoutCode(markdown) {
  const blank = (text) => text.replace(/[^\n]/g, ' ');
  return markdown.replace(/^([ \t]*)(```+)[\s\S]*?^[ \t]*\2[ \t]*$/gm, blank).replace(/`[^`\n]*`/g, blank);
}

function extractLinks(markdown) {
  const text = withoutCode(markdown);
  const links = [];
  const seen = new Set();
  const add = (index, target) => {
    const line = text.slice(0, index).split('\n').length;
    const key = `${line} ${target}`;
    if (!seen.has(key)) links.push({ line, target });
    seen.add(key);
  };
  for (const match of text.matchAll(/\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g)) add(match.index, match[1]);
  for (const match of text.matchAll(/^\s*\[[^\]]+\]:\s*(\S+)/gm)) add(match.index + match[0].length, match[1]);
  for (const match of text.matchAll(/https?:\/\/[^\s)<>"\]|]+/g)) add(match.index, match[0].replace(/[.,;:]+$/, ''));
  return links;
}

/** Heading anchors as GitHub creates them. */
function slugs(markdown) {
  const result = new Set();
  const counts = {};
  const text = markdown.replace(/^([ \t]*)(```+)[\s\S]*?^[ \t]*\2[ \t]*$/gm, '');
  for (const [, heading] of text.matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const base = heading.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const count = counts[base] || 0;
    counts[base] = count + 1;
    result.add(count === 0 ? base : `${base}-${count}`);
  }
  return result;
}

function checkInternal(root) {
  const problems = [];
  for (const file of markdownFiles(root)) {
    for (const { line, target } of extractLinks(fs.readFileSync(file, 'utf8'))) {
      if (/^[a-z][a-z+.-]*:/i.test(target)) continue;
      const [relative, anchor] = target.split('#');
      const destination = relative ? path.resolve(path.dirname(file), decodeURIComponent(relative)) : file;
      const report = (reason) => problems.push({ file: path.relative(root, file), line, target, reason });
      if (!fs.existsSync(destination)) report('file not found');
      else if (anchor && destination.endsWith('.md') && !slugs(fs.readFileSync(destination, 'utf8')).has(anchor)) report('heading not found');
    }
  }
  return problems;
}

async function status(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(20000) });
      await response.body?.cancel();
      if (response.status < 500 && response.status !== 429) return response.status;
      if (attempt === 2) return response.status;
    } catch (error) {
      if (attempt === 2) return error.cause?.code || error.name;
    }
    await new Promise((resolve) => { setTimeout(resolve, 1500); });
  }
}

/** Broken: 404 or 410, or a redirect target that does not exist. Everything else that is not 2xx could not be checked. */
async function checkOnline(root) {
  const where = new Map();
  for (const file of markdownFiles(root)) {
    for (const { line, target } of extractLinks(fs.readFileSync(file, 'utf8'))) {
      if (!/^https?:/.test(target) || /example\.(com|org)|\/\/localhost/.test(target)) continue;
      const url = target.split('#')[0];
      if (!where.has(url)) where.set(url, `${path.relative(root, file)}:${line}`);
    }
  }
  const queue = [...where.keys()];
  const results = { ok: 0, broken: [], unchecked: [] };
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const code = await status(url);
      if (code >= 200 && code < 400) results.ok += 1;
      else results[code === 404 || code === 410 ? 'broken' : 'unchecked'].push(`${where.get(url)} ${url} (${code})`);
    }
  }));
  return results;
}

async function main() {
  const root = path.join(__dirname, '..');
  const problems = checkInternal(root);
  for (const item of problems) console.error(`${item.file}:${item.line} ${item.target} (${item.reason})`);
  console.log(`Internal links: ${problems.length} broken`);
  let failed = problems.length > 0;
  if (process.argv.includes('--online')) {
    const { ok, broken, unchecked } = await checkOnline(root);
    for (const line of broken) console.error(`BROKEN ${line}`);
    for (const line of unchecked) console.warn(`NOT CHECKED ${line}`);
    console.log(`Web links: ${ok} ok, ${broken.length} broken, ${unchecked.length} not checked`);
    failed = failed || broken.length > 0;
  }
  process.exitCode = failed ? 1 : 0;
}

module.exports = { extractLinks, slugs, checkInternal };
if (require.main === module) main();
