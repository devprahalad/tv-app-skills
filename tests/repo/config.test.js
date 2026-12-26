'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const { ROOT, walk, read, exists, skillNames } = require('../helpers/repo');

const json = (file) => JSON.parse(read(file));
const IDENTITY = { name: 'Prahalad Singh Ranawat', email: 'dev.prahaladsingh@gmail.com' };

test('files of a healthy open-source project exist', () => {
  for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md', 'AGENTS.md', '.gitignore',
    'docs/ARCHITECTURE.md', 'docs/COMPATIBILITY.md', 'docs/INSTALL.md', 'docs/VALIDATION.md', 'docs/ROADMAP.md', 'docs/PRIOR_ART.md',
    'docs/ANALYZER_DESIGN.md', 'docs/PUBLISHING.md', 'docs/ADDING_A_SKILL.md', 'docs/VERSIONING.md',
    '.github/PULL_REQUEST_TEMPLATE.md', '.github/workflows/validate.yml', '.github/ISSUE_TEMPLATE/config.yml']) {
    assert.ok(exists(file), `${file} is missing`);
  }
  assert.match(read('LICENSE'), /^MIT License/);
});

test('plugin and marketplace files are complete and agree', () => {
  const plugin = json('.claude-plugin/plugin.json');
  const market = json('.claude-plugin/marketplace.json');
  assert.equal(plugin.name, 'tv-app-skills');
  assert.deepEqual({ name: plugin.author.name, email: plugin.author.email }, IDENTITY);
  assert.equal(plugin.license, 'MIT');
  const entry = market.plugins.find((item) => item.name === plugin.name);
  assert.ok(entry, 'the marketplace lists the plugin');
  assert.ok(exists(path.posix.join(entry.source, '.claude-plugin/plugin.json')));
});

test('one version number everywhere', () => {
  const { version } = json('package.json');
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(json('.claude-plugin/plugin.json').version, version);
  assert.equal(json('package-lock.json').version, version);
  assert.match(read('CHANGELOG.md'), new RegExp(`^## \\[${version.replaceAll('.', '\\.')}\\] - \\d{4}-\\d{2}-\\d{2}$`, 'm'));
});

test('.agents/skills points to the canonical skills and copies nothing', () => {
  const dir = path.join(ROOT, '.agents/skills');
  assert.deepEqual(fs.readdirSync(dir).sort(), skillNames().sort());
  for (const name of skillNames()) {
    assert.ok(fs.lstatSync(path.join(dir, name)).isSymbolicLink(), `${name} is a link`);
    assert.equal(fs.readlinkSync(path.join(dir, name)), `../../skills/${name}`);
    assert.ok(fs.existsSync(path.join(dir, name, 'SKILL.md')));
  }
});

test('SKILL.md files exist only in skills/ and as template', () => {
  assert.deepEqual(walk().filter((file) => path.basename(file) === 'SKILL.md' && !file.startsWith('skills/')), ['templates/skill/SKILL.md']);
});

test('YAML files of GitHub parse', () => {
  for (const file of walk('.github').filter((name) => /\.ya?ml$/.test(name))) assert.ok(YAML.parse(read(file)), file);
});

test('workflows have minimal permissions and pinned actions', () => {
  for (const file of walk('.github/workflows')) {
    const workflow = YAML.parse(read(file));
    assert.deepEqual(workflow.permissions, { contents: 'read' }, file);
    for (const [, action] of read(file).matchAll(/uses:\s*(\S+)/g)) assert.match(action, /@(v\d+|[0-9a-f]{40})$/, action);
  }
});

test('platform templates are valid', () => {
  const app = json('templates/webos/appinfo.json');
  assert.match(app.version, /^\d+\.\d+\.\d+$/);
  assert.match(app.id, /^[a-z0-9.-]+$/);
  assert.doesNotMatch(app.id, /^com\.(palm|webos|lge|palmdts)/);
  assert.equal(app.type, 'web');
  assert.equal(app.disableBackHistoryAPI, true);
  assert.ok(Array.isArray(app.requiredACG), 'mandatory from webOS TV 27, also when it is empty');
  const config = read('templates/tizen/config.xml');
  assert.match(config, /required_version="\d+\.\d+"/);
  assert.match(config, /<tizen:profile name="tv-samsung"\/>/);
  assert.match(config, /screen\.size/);
  assert.doesNotMatch(config, /<access origin="\*"/);
  assert.doesNotMatch(config, /privilege\/avplay/);
});

test('no secrets, certificates or private data in the repository', () => {
  const allowedMail = /(dev\.prahaladsingh@gmail\.com|@example\.(com|org)|git@github\.com|noreply@)/;
  for (const file of walk()) {
    assert.doesNotMatch(file, /\.(p12|pfx|pem|key|keystore|wgt|ipk|crt)$/);
    if (!/\.(md|js|json|ya?ml|xml|html|css|txt|svg)$/.test(file) || file === 'package-lock.json') continue;
    const text = read(file);
    assert.doesNotMatch(text, /-----BEGIN (RSA |EC )?PRIVATE KEY-----\n/, file);
    assert.doesNotMatch(text, /\b(ghp_|github_pat_|sk-ant-|AKIA)[A-Za-z0-9_-]{16,}/, file);
    for (const [mail] of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) assert.match(mail, allowedMail, `${file}: ${mail}`);
  }
});

test('dependencies have permissive licences', () => {
  for (const [name, item] of Object.entries(json('package-lock.json').packages)) {
    if (name) assert.match(item.license, /^(MIT|ISC|BSD-[23]-Clause|Apache-2\.0)$/, name);
  }
});
