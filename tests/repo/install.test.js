'use strict';
const { test, describe, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ROOT, skillNames } = require('../helpers/repo');

const SCRIPT = path.join(ROOT, 'scripts', 'install-skills.js');
let home;
let project;
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: project, env: { ...process.env, HOME: home, USERPROFILE: home }, encoding: 'utf8' });
const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);

describe('install-skills', () => {
  beforeEach(() => {
    home = fs.mkdtempSync(path.join(os.tmpdir(), 'tvs-home-'));
    project = fs.mkdtempSync(path.join(os.tmpdir(), 'tvs-project-'));
  });
  afterEach(() => { for (const dir of [home, project]) fs.rmSync(dir, { recursive: true, force: true }); });

  for (const [target, folder] of [['claude', '.claude/skills'], ['codex', '.agents/skills'], ['cursor', '.cursor/skills'], ['agents', '.agents/skills']]) {
    test(`${target}: copies all skills into ${folder} of the project`, () => {
      const result = run('--target', target);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(list(path.join(project, folder)), skillNames().sort());
      assert.ok(fs.existsSync(path.join(project, folder, 'remote-focus/assets/tv-keys.js')));
      assert.ok(fs.existsSync(path.join(project, folder, 'remote-focus/references')));
    });
  }

  test('--user installs into the home folder', () => {
    assert.equal(run('--target', 'claude', '--user').status, 0);
    assert.deepEqual(list(path.join(home, '.claude/skills')), skillNames().sort());
    assert.deepEqual(list(project), []);
  });

  test('--project chooses another folder', () => {
    const other = path.join(project, 'app');
    fs.mkdirSync(other);
    assert.equal(run('--target', 'cursor', '--project', other).status, 0);
    assert.deepEqual(list(path.join(other, '.cursor/skills')), skillNames().sort());
  });

  test('--skill installs only the named skill', () => {
    assert.equal(run('--target', 'claude', '--skill', 'remote-focus').status, 0);
    assert.deepEqual(list(path.join(project, '.claude/skills')), ['remote-focus']);
  });

  test('a second run updates its own files and removes old ones', () => {
    run('--target', 'claude');
    const stale = path.join(project, '.claude/skills/remote-focus/references/old.md');
    fs.writeFileSync(stale, 'old');
    assert.equal(run('--target', 'claude', '--force').status, 0);
    assert.ok(!fs.existsSync(stale));
  });

  test('never overwrites an existing skill without --force', () => {
    const own = path.join(project, '.claude/skills/remote-focus');
    fs.mkdirSync(own, { recursive: true });
    fs.writeFileSync(path.join(own, 'SKILL.md'), 'mine');
    const result = run('--target', 'claude');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /remote-focus.*--force/s);
    assert.equal(fs.readFileSync(path.join(own, 'SKILL.md'), 'utf8'), 'mine');
    assert.deepEqual(list(path.join(project, '.claude/skills')), ['remote-focus'], 'nothing else was written');
  });

  test('leaves other skills alone', () => {
    const other = path.join(project, '.claude/skills/other');
    fs.mkdirSync(other, { recursive: true });
    assert.equal(run('--target', 'claude', '--force').status, 0);
    assert.ok(fs.existsSync(other));
  });

  test('--dry-run writes nothing', () => {
    const result = run('--target', 'claude', '--dry-run');
    assert.equal(result.status, 0);
    assert.match(result.stdout, /remote-focus/);
    assert.deepEqual(list(project), []);
  });

  test('wrong arguments give a clear error', () => {
    for (const [args, message] of [[[], /--target/], [['--target', 'vim'], /claude, codex, cursor, agents/], [['--target', 'claude', '--skill', 'nope'], /nope/],
      [['--target', 'claude', '--wrong'], /--wrong/], [['--target', 'claude', '--project', '/does/not/exist'], /does not exist/]]) {
      const result = run(...args);
      assert.equal(result.status, 1, args.join(' '));
      assert.match(result.stderr, message);
    }
  });

  test('--help explains the options', () => {
    const result = run('--help');
    assert.equal(result.status, 0);
    assert.match(result.stdout, /--target/);
  });
});
