'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const { ROOT, walk, read, exists, skillNames } = require('../helpers/repo');

const CORE = ['remote-focus', 'playback-drm', 'legacy-tv-support', 'tv-performance', 'store-checklist'];
const PREFIX = { 'remote-focus': 'RF', 'playback-drm': 'PB', 'legacy-tv-support': 'LG', 'tv-performance': 'PF', 'store-checklist': 'ST' };
const ALLOWED_FIELDS = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];

function frontmatter(name) {
  const match = read(`skills/${name}/SKILL.md`).match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, `${name}: SKILL.md must start with YAML frontmatter`);
  return YAML.parse(match[1]);
}

test('all five core skills exist and every folder in skills/ is a skill', () => {
  for (const name of CORE) assert.ok(exists(`skills/${name}/SKILL.md`), name);
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'skills')).sort(), skillNames().sort());
});

for (const name of skillNames()) {
  describe(`skill ${name}`, () => {
    const body = read(`skills/${name}/SKILL.md`);
    const files = walk(`skills/${name}`).map((file) => file.slice(`skills/${name}/`.length));
    const references = files.filter((file) => file.startsWith('references/'));

    test('has metadata that follows the Agent Skills specification', () => {
      const meta = frontmatter(name);
      assert.equal(meta.name, name, 'name equals the folder');
      assert.match(meta.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
      assert.ok(meta.name.length <= 64);
      assert.ok(meta.description.length > 50 && meta.description.length <= 1024, `description: ${meta.description.length}`);
      assert.match(meta.description, /^Use when /);
      assert.ok(meta.compatibility.length <= 500);
      assert.equal(meta.license, 'MIT');
      assert.deepEqual(Object.keys(meta).filter((key) => !ALLOWED_FIELDS.includes(key)), []);
      for (const value of Object.values(meta.metadata)) assert.equal(typeof value, 'string');
    });

    test('has the version of the package and a valid last-verified date', () => {
      const { metadata } = frontmatter(name);
      assert.equal(metadata.version, JSON.parse(read('package.json')).version);
      assert.match(metadata['last-verified'], /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(!Number.isNaN(Date.parse(metadata['last-verified'])));
    });

    test('names the supported platform versions', () => {
      assert.match(frontmatter(name).compatibility, /Tizen|Samsung/);
      assert.match(frontmatter(name).compatibility, /webOS|LG/);
    });

    test('stays below 500 lines', () => assert.ok(body.split('\n').length < 500));

    test('has only documented file types in known folders', () => {
      for (const file of files) assert.match(file, /^(SKILL\.md|references\/[a-z-]+\.md|assets\/[a-z-]+\.js)$/);
    });

    test('links every reference and asset, so that an agent can find them', () => {
      for (const file of files) if (file !== 'SKILL.md') assert.ok(body.includes(`](${file})`), `${file} is not linked`);
    });

    test('has references with date and sources', () => {
      assert.ok(references.length > 0);
      for (const file of references) {
        const text = read(`skills/${name}/${file}`);
        assert.match(text, /^Last verified: \d{4}-\d{2}-\d{2}/m, file);
        assert.match(text, /https:\/\/(developer\.samsung\.com|webostv\.developer\.lge\.com|developer\.mozilla\.org|www\.w3\.org)/, `${file}: official source`);
      }
    });

    test('has numbered rules without gaps or duplicates', () => {
      const ids = [...body.matchAll(/^\| (TVS-[A-Z]+-\d{3}) \|/gm)].map((match) => match[1]);
      assert.ok(ids.length > 0);
      if (PREFIX[name]) assert.deepEqual(ids, ids.map((_, i) => `TVS-${PREFIX[name]}-${String(i + 1).padStart(3, '0')}`));
    });

    test('defines every link reference that it uses', () => {
      const prose = body.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
      const defined = new Set([...prose.matchAll(/^\[([\w-]+)\]:/gm)].map((match) => match[1]));
      const used = [...prose.matchAll(/\]\[([\w-]+)\]/g)].map((match) => match[1]);
      assert.deepEqual(used.filter((id) => !defined.has(id)), []);
      assert.deepEqual([...defined].filter((id) => !used.includes(id)), [], 'unused definitions');
    });
  });
}

test('rule IDs used anywhere exist in a skill', () => {
  const known = new Set(skillNames().flatMap((name) =>
    [...read(`skills/${name}/SKILL.md`).matchAll(/^\| (TVS-[A-Z]+-\d{3}) \|/gm)].map((match) => match[1])));
  for (const file of walk().filter((name) => name.endsWith('.md') && !name.startsWith('templates/'))) {
    for (const [id] of read(file).matchAll(/TVS-[A-Z]{2}-\d{3}/g)) assert.ok(known.has(id), `${file}: ${id}`);
  }
});
