#!/usr/bin/env node
'use strict';
/*
 * Copies the skills into the folder where an agent looks for them.
 *   node scripts/install-skills.js --target claude|codex|cursor|agents [--user | --project <dir>] [--skill <name>] [--force] [--dry-run]
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SOURCE = path.join(__dirname, '..', 'skills');
const FOLDERS = { claude: '.claude/skills', codex: '.agents/skills', cursor: '.cursor/skills', agents: '.agents/skills' };
const HELP = `Usage: node scripts/install-skills.js --target <agent> [options]

  --target <agent>   claude, codex, cursor, agents (generic .agents/skills folder)
  --project <dir>    install into this project (default: current folder)
  --user             install for all projects of the current user
  --skill <name>     only this skill; can be repeated
  --force            replace skills with the same name
  --dry-run          show what would happen
  --help             show this text
`;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function parseArguments(argv) {
  const options = { skills: [], project: process.cwd() };
  for (let i = 0; i < argv.length; i += 1) {
    const value = () => {
      i += 1;
      if (argv[i] === undefined || argv[i].startsWith('--')) fail(`${argv[i - 1]} needs a value.`);
      return argv[i];
    };
    switch (argv[i]) {
      case '--target': options.target = value(); break;
      case '--project': options.project = path.resolve(value()); break;
      case '--skill': options.skills.push(value()); break;
      case '--user': options.project = os.homedir(); break;
      case '--force': options.force = true; break;
      case '--dry-run': options.dryRun = true; break;
      case '--help': process.stdout.write(HELP); process.exit(0); break;
      default: fail(`Unknown option ${argv[i]}. Use --help.`);
    }
  }
  return options;
}

function main() {
  const options = parseArguments(process.argv.slice(2));
  if (!options.target) fail('--target is missing: claude, codex, cursor, agents.');
  if (!Object.hasOwn(FOLDERS, options.target)) fail(`Unknown target "${options.target}". Use claude, codex, cursor, agents.`);
  if (!fs.existsSync(options.project)) fail(`${options.project} does not exist.`);

  const available = fs.readdirSync(SOURCE).filter((name) => fs.existsSync(path.join(SOURCE, name, 'SKILL.md')));
  const names = options.skills.length > 0 ? options.skills : available;
  const unknown = names.filter((name) => !available.includes(name));
  if (unknown.length > 0) fail(`Unknown skill ${unknown.join(', ')}. Available: ${available.join(', ')}.`);

  const folder = path.join(options.project, FOLDERS[options.target]);
  // lstat, not exists: a broken link is also something that belongs to the user.
  const taken = names.filter((name) => fs.lstatSync(path.join(folder, name), { throwIfNoEntry: false }));
  if (taken.length > 0 && !options.force) {
    fail(`Already in ${folder}: ${taken.join(', ')}.\nNothing was written. Use --force to replace these folders.`);
  }

  for (const name of names) {
    const target = path.join(folder, name);
    process.stdout.write(`${options.dryRun ? 'would install' : 'installed'} ${name} -> ${target}\n`);
    if (options.dryRun) continue;
    fs.rmSync(target, { recursive: true, force: true });
    fs.cpSync(path.join(SOURCE, name), target, { recursive: true });
  }
}

main();
