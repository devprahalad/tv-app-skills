# Examples

Each example has a problem, an implementation, an explanation, platform notes, common mistakes and test steps. The code uses the modules in `skills/*/assets`. There is only one
copy of each module.

| | Example | Modules |
|---|---|---|
| 01 | [Samsung Tizen remote events](01-tizen-remote-events/README.md) | [tv-keys.js](../skills/remote-focus/assets/tv-keys.js) |
| 02 | [LG webOS remote events](02-webos-remote-events/README.md) | [tv-keys.js](../skills/remote-focus/assets/tv-keys.js), [back-handler.js](../skills/remote-focus/assets/back-handler.js) |
| 03 | [AVPlay initialization](03-avplay-initialization/README.md) | [avplay-player.js](../skills/playback-drm/assets/avplay-player.js) |
| 04 | [Video playback on LG webOS TV](04-webos-playback/README.md) | [webos-player.js](../skills/playback-drm/assets/webos-player.js) |
| 05 | [Playback error recovery](05-playback-error-recovery/README.md) | [playback-recovery.js](../skills/playback-drm/assets/playback-recovery.js), [network-monitor.js](../skills/playback-drm/assets/network-monitor.js) |
| 06 | [Focus navigation](06-focus-navigation/README.md) | [focus-manager.js](../skills/remote-focus/assets/focus-manager.js) |
| 07 | [API requests](07-api-requests/README.md) | [http-client.js](../skills/legacy-tv-support/assets/http-client.js) |
| 08 | [Login form](08-login-form/README.md) | [login-form.js](../skills/remote-focus/assets/login-form.js) |
| 09 | [Programme guide (EPG)](09-epg-rendering/README.md) | [epg-grid.js](../skills/tv-performance/assets/epg-grid.js), [virtual-list.js](../skills/tv-performance/assets/virtual-list.js) |
| 10 | [Network status](10-network-monitoring/README.md) | [network-monitor.js](../skills/playback-drm/assets/network-monitor.js) |
| 11 | [Memory cleanup](11-memory-cleanup/README.md) | [cleanup-scope.js](../skills/tv-performance/assets/cleanup-scope.js), [image-loader.js](../skills/tv-performance/assets/image-loader.js) |
| 12 | [App lifecycle](12-app-lifecycle/README.md) | [app-lifecycle.js](../skills/playback-drm/assets/app-lifecycle.js) |

## Demo app

[demo-app](demo-app/README.md) puts the modules together: menu, rails, details page, player, programme guide and login. It runs in a desktop browser and can be packaged for both
platforms.

## How far is the code verified?

Every example says it under "Verification status". Modules have automated tests. API names and limits were compared with the official documentation. **No example has been tested on
a real TV by this project yet.** Reports are welcome: use the "TV test report" issue form.
