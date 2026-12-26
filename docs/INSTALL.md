# Installation

| Agent | How it finds the skills | Status |
|---|---|---|
| Claude Code | plugin from this repository | tested with 2.1.358 |
| OpenAI Codex CLI | plugin, or `.agents/skills` in the project | installation and discovery tested with 0.180.0 |
| Cursor | `.cursor/skills` or `.agents/skills` | follows Cursor's documentation, not tested |
| Others | `.agents/skills`, or read `AGENTS.md` | depends on the agent |

## Claude Code

```text
/plugin marketplace add devprahalad/tv-app-skills
/plugin install tv-app-skills@tv-app-skills
```

The same from the shell:

```bash
claude plugin marketplace add devprahalad/tv-app-skills
```

```bash
claude plugin install tv-app-skills@tv-app-skills
```

Check it with `claude plugin details tv-app-skills`: it must list five skills. The plugin has no hooks, no MCP server and runs nothing by itself.

| Task | Command |
|---|---|
| Update | `claude plugin marketplace update tv-app-skills`, then `claude plugin update tv-app-skills@tv-app-skills` |
| Remove | `claude plugin uninstall tv-app-skills@tv-app-skills` |

For a team, add this to `.claude/settings.json` of the project:

```json
{
  "extraKnownMarketplaces": {
    "tv-app-skills": { "source": { "source": "github", "repo": "devprahalad/tv-app-skills" } }
  },
  "enabledPlugins": { "tv-app-skills@tv-app-skills": true }
}
```

## OpenAI Codex

```bash
codex plugin marketplace add devprahalad/tv-app-skills
```

```bash
codex plugin add tv-app-skills@tv-app-skills
```

Or copy the skills into one project:

```bash
node scripts/install-skills.js --target codex --project /path/to/your/app
```

To be sure that Codex uses a skill, name it in your request: `$tv-app-skills:remote-focus` for the plugin, `$remote-focus` for copied skills. We did not test whether Codex chooses the
skills without this.

If you open this repository itself in Codex, it finds the skills through the links in `.agents/skills`.

## Cursor

```bash
node scripts/install-skills.js --target cursor --project /path/to/your/app
```

The skills are then in `.cursor/skills`. Restart Cursor and look for them in the settings under Rules. Cursor also reads `.agents/skills`, so one installation with
`--target agents` is enough for a team that uses several agents.

A separate `.mdc` rule is not needed. If your version of Cursor does not know skills yet, create one rule that points to the files:

```text
---
description: Samsung Tizen TV and LG webOS TV development
alwaysApply: false
---
Read the matching file in .agents/skills/*/SKILL.md before you change remote control, playback, build or packaging code.
```

## Any other agent

```bash
node scripts/install-skills.js --target agents --project /path/to/your/app
```

Then add one line to the instruction file of your agent: "For TV topics read `.agents/skills/<name>/SKILL.md` first." All skills are plain Markdown.

## The installer

```bash
node scripts/install-skills.js --help
```

- `--user` installs for all your projects, `--skill remote-focus` only one skill, `--dry-run` shows what would happen.
- It never replaces an existing folder without `--force`.
- It copies files, so run it again with `--force` after an update.
- It needs Node.js 22 or later and no packages. It was tested on Linux.

**Windows:** the links in `.agents/skills` need `git config core.symlinks true` and developer mode. The installer and the Claude Code plugin do not use these links.

## Without an agent

The modules are normal ES5 files. Copy what you need from `skills/*/assets` and read the comment at the top of each file.
