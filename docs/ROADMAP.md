# Roadmap

Plans can change. Reports from real TVs have priority over new features.

## 1.0.0

- Five skills: remote and focus, playback and DRM, old TVs, performance, stores
- 17 tested ES5 modules, twelve examples, demo app
- Claude Code, Codex, Cursor and other agents from one source

## 1.1.0

- Corrections from real TV tests, with a table of tested models
- Skill for sign-in on TV: device code, QR code, token storage, several profiles
- Skill for OTT features: continue watching, next episode, advertising breaks, deep links, previews on the Home screen
- Programme guide as its own skill: catch-up, recording, reminders, time zones
- React: focus with virtual lists, state updates on key press, error boundaries
- More examples for subtitles, audio tracks and trick play

## 2.0.0

- Analyzer: `tv-skills analyze`, see [ANALYZER_DESIGN.md](ANALYZER_DESIGN.md)
- Checks for the rules that already have IDs in the skills
- Output for people, JSON and code review tools

## 3.0.0

- MCP server with the same checks for agents
- Reading logs from `ares-inspect` and `sdb`
- More platforms, if people with devices help: Android TV web apps, VIDAA, Titan OS, Vizio

## Not planned

- A replacement for the vendors' SDKs. For the Tizen SDK there are Samsung's own [agent skills](https://github.com/Samsung/tizen-agent-skills)
- A user interface library
- Help with bypassing DRM or store rules
