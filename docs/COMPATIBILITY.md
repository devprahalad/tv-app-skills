# Compatibility

Last verified: 2026-12-26.

## Platforms covered by the documentation

| Platform | Versions | Years |
|---|---|---|
| Samsung Tizen TV | 2.3 to 10.0 | 2015 to 2026 |
| LG webOS TV | 1.x to 26, with notes on 27 | 2014 to 2026 |

Engines for each year: [legacy-tv-support](../skills/legacy-tv-support/SKILL.md#engines). DRM for each year: [drm.md](../skills/playback-drm/references/drm.md).

## Modules

All modules are ES5. "Documented" means: the used APIs exist on this version according to the vendor. It does not mean that somebody ran the module on such a TV.

| Module | Samsung | LG | Desktop browser | Needs |
|---|---|---|---|---|
| tv-keys, back-handler, focus-manager, login-form | documented, 2.3+ | documented, 1.x+ | tested | Samsung: `tv.inputdevice`. LG: `webOSTV.js` for Back on the first page |
| avplay-player, avplay-drm | documented, 2.3+ | - | tested with a stand-in | Samsung: `drmplay` for DRM |
| webos-player | - | documented, 1.x+ | tested | |
| playback-recovery | all | all | tested | |
| network-monitor | documented, 2.3+ | documented, 1.x+ | tested | Samsung: `network.public`. LG: `webOSTV.js`, `requiredACG` |
| app-lifecycle | documented, 2.3+ | documented, 1.x+ | tested with simulated events | |
| http-client, capabilities, polyfills | documented, 2.3+ | documented, 1.x+ | tested | |
| cleanup-scope, image-loader, virtual-list, epg-grid | documented, 2.3+ | documented, 1.x+ | tested | |

## Agents

| Agent | Format | Tested |
|---|---|---|
| Claude Code 2.1.358 | plugin and marketplace | validation, installation, 13 evaluation tasks |
| Codex CLI 0.180.0 | the same plugin, and `.agents/skills` | installation and discovery. Not tested: quality of the answers |
| Cursor | `.cursor/skills`, `.agents/skills` | no. Paths come from Cursor's documentation |
| Other agents with Agent Skills | `.agents/skills` | no |

The files follow the [Agent Skills specification](https://agentskills.io/specification). Whether an agent chooses the right skill depends on the agent and its model.

## Frameworks

The skills describe platform behaviour, so they apply to every framework. A build for old TVs was tested with React 19 and Vite 8, see
[build-setup.md](../skills/legacy-tv-support/references/build-setup.md). Flutter, .NET and native Tizen apps are not covered.
