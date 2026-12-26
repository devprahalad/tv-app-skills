# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Version numbers follow [docs/VERSIONING.md](docs/VERSIONING.md).

## [Unreleased]

## [1.0.0] - 2026-12-26

### Added

- Skills `remote-focus`, `playback-drm`, `legacy-tv-support`, `tv-performance` and `store-checklist` with 21 reference documents
- 17 ES5 modules without dependencies: keys, focus, Back, login form, AVPlay player and DRM, webOS player, recovery, network, lifecycle, HTTP client, feature detection, polyfills,
  clean-up, image loader, virtual list, programme guide
- Twelve examples and a demo app for Tizen TV and webOS TV
- Templates for `config.xml` and `appinfo.json`
- Plugin for Claude Code and Codex, installer for Cursor and other agents
- Unit, repository and browser tests, 13 evaluation tasks, GitHub Actions

### Known limits

- Nothing was tested on a real TV yet
- Tizen packaging, signing and DRM were not tested
- The skills were not tested inside Cursor

[Unreleased]: https://github.com/devprahalad/tv-app-skills/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/devprahalad/tv-app-skills/releases/tag/v1.0.0
