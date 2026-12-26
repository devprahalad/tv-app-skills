# TV App Skills

[![Validate](https://github.com/devprahalad/tv-app-skills/actions/workflows/validate.yml/badge.svg)](https://github.com/devprahalad/tv-app-skills/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-3fa7a3.svg)](https://agentskills.io/specification)

**Skills that teach your AI coding agent how Samsung Tizen TV and LG webOS TV apps really work.**

AI agents write good web code. TV apps break in places that web code does not reach: a remote with ten keys, a video player with strict states, a browser engine from 2015, and a
store that rejects the app for one wrong popup. These skills give the agent the facts, tested code and checks for exactly those places. They are tested with Claude Code. They
install in OpenAI Codex, and they use the open [Agent Skills](https://agentskills.io/specification) format that Cursor and other agents read.

![Demo app: rails with a focused card](docs/images/demo-home.png)

*The demo app in this repository. It is built from the same modules the skills use.*

## The skills

| Skill | Helps with |
|---|---|
| [remote-focus](skills/remote-focus/SKILL.md) | Remote keys, focus, dialogs, Back and Exit, on-screen keyboard, login, pointer, screen readers |
| [playback-drm](skills/playback-drm/SKILL.md) | AVPlay, webOS video, HLS and DASH, Widevine and PlayReady, resume, errors, network loss, multitasking |
| [legacy-tv-support](skills/legacy-tv-support/SKILL.md) | TVs from 2014 to 2020, ES5 builds with Vite or webpack, polyfills, CSS fallbacks, TLS |
| [tv-performance](skills/tv-performance/SKILL.md) | Slow start, laggy focus, long lists, programme guide (EPG), images, memory leaks, profiling |
| [store-checklist](skills/store-checklist/SKILL.md) | Packaging, signing, Samsung Seller Office, LG Seller Lounge, test cases, rejected apps, updates |

Each skill contains facts that are often wrong with a link to the official source, ES5 modules without dependencies that you can copy into your app, rules with stable IDs, and
troubleshooting tables.

## Install

### Claude Code

```text
/plugin marketplace add devprahalad/tv-app-skills
/plugin install tv-app-skills@tv-app-skills
```

### OpenAI Codex

```bash
codex plugin marketplace add devprahalad/tv-app-skills
```

```bash
codex plugin add tv-app-skills@tv-app-skills
```

### Cursor and other agents

```bash
git clone https://github.com/devprahalad/tv-app-skills.git
```

```bash
node tv-app-skills/scripts/install-skills.js --target cursor --project /path/to/your/app
```

Use `--target agents` for tools that read `.agents/skills`. More ways to install, update and remove: [docs/INSTALL.md](docs/INSTALL.md).

## Use

Ask as usual. The agent picks the skill by itself:

- "Back closes our LG app on every page. Fix it."
- "The film is black after the user comes back from the Home screen on a Samsung TV."
- "Our React app shows only a black screen on a 2016 Samsung TV."
- "The programme guide with 300 channels lags. Make it fast."
- "Check this project before we submit it to Samsung and LG."

You can also name a skill: `/tv-app-skills:remote-focus` in Claude Code or `$tv-app-skills:remote-focus` in Codex.

## Does it help?

We gave 13 tasks to Claude Sonnet, twice with the plugin and twice without it. A run counts only if the answer meets every criterion.

| | Without | With |
|---|---|---|
| Runs that met every criterion | 12 of 26 | 26 of 26 |
| Tasks solved in both runs | 4 of 13 | 13 of 13 |

The biggest differences: DRM by model year, AVPlay calls during a seek, ES5 builds, event listeners on LG and the LG manifest for webOS TV 27. The model already knew other topics well,
for example the programme guide.

This is a small test, and we wrote both the tasks and the skills. The tasks also helped us to improve the skills. All results and limits are in [docs/VALIDATION.md](docs/VALIDATION.md).

## What is verified and what is not

| | Status |
|---|---|
| Modules | automated tests, valid ES5, tested in desktop Chromium |
| Facts about platforms | compared with the official documentation in December 2026, each with a link |
| webOS demo package | built with LG's `ares-package` |
| **Real TVs** | **not tested yet** |
| Tizen package, signing, DRM | not tested: they need a certificate, a TV or a license server |

If you have a TV, you can help: send a [TV test report](https://github.com/devprahalad/tv-app-skills/issues/new/choose).

## Examples and demo

- [Twelve examples](examples/README.md): remote keys, AVPlay, webOS video, error recovery, focus, requests, login, guide, network, memory, lifecycle
- [Demo app](examples/demo-app/README.md): runs in a desktop browser with the arrow keys, Enter and Esc
- [Templates](templates/README.md): `config.xml`, `appinfo.json`

```bash
npm run build:demo
```

Then open `dist/webos/index.html` in a browser.

## Documentation

[Installation](docs/INSTALL.md) ·
[Compatibility](docs/COMPATIBILITY.md) ·
[Validation](docs/VALIDATION.md) ·
[Architecture](docs/ARCHITECTURE.md) ·
[Adding a skill](docs/ADDING_A_SKILL.md) ·
[Versioning](docs/VERSIONING.md) ·
[Roadmap](docs/ROADMAP.md) ·
[Analyzer design](docs/ANALYZER_DESIGN.md) ·
[Related projects](docs/PRIOR_ART.md)

## Contributing

Corrections of facts are the most valuable contribution. Read [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Created by [Prahalad Singh Ranawat](https://github.com/devprahalad).

This is an independent project. It is not affiliated with or endorsed by Samsung or LG. Tizen, webOS and all other names are trademarks of their owners. The official
documentation always has priority over this repository.
