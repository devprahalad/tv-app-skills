---
name: playback-drm
description: Use when working on video playback in a Samsung Tizen TV or LG webOS TV web app - AVPlay (webapis.avplay), InvalidStateError, PLAYER_ERROR codes, HTML5 video or mediaOption on webOS, HLS or DASH, PlayReady or Widevine licenses, DRM choice per model year, suspend/restore after Home, resume position, black screen, buffering or stalls, retry after network loss, audio tracks, subtitles, screen saver, or channel zapping.
license: MIT
compatibility: Samsung Tizen TV 2.3-10.0 and LG webOS TV 1.x-26 web apps. Code is ES5 and has no dependencies.
metadata:
  author: Prahalad Singh Ranawat
  version: "1.0.0"
  last-verified: "2026-12-26"
---

# Playback and DRM

A TV has one hardware decoder that your app borrows. Most playback bugs are one of three: a call in the
wrong player state, a late callback from a stream the user already left, or a decoder nobody released.

## Facts that are easy to get wrong

| Fact | Source |
|---|---|
| **PlayReady ends on Samsung:** supported up to the 2026 TV models, not on 2027 models. A new service needs Widevine Modular. LG supports both through MSE/EME from webOS TV 3.0. | [Seller Office][so-info], [LG DRM][l-drm] |
| While `seekTo()` is pending, **no other AVPlay method** may be called. Wait for its success or error callback. Merge repeated seeks into one. | [AVPlay API][av] |
| `setSelectTrack('AUDIO', i)` works only in state PLAYING (READY only for Smooth Streaming). DASH audio tracks since Tizen 5.0. `TEXT` never works for DASH. | [AVPlay API][av] |
| `PLAYER_ERROR_NONE` after `restore()` does **not** mean success. The DRM session was removed in the background: set up DRM again. | [DRM FAQ, Q6][s-drmfaq] |
| Use `suspend()` when the app is hidden and `restore()` when it returns, not `pause()` and `play()`. Some models do not support multitasking and close the app instead, so also save the position. | [Multimedia FAQ][s-mmfaq], [Multitasking][s-multi] |
| `setDisplayRect()` always uses 1920 x 1080 coordinates, also in a 1280 x 720 app. | [AVPlay guide][s-avg] |
| On webOS a failed source fires `error` on the `<source>` element. The `<video>` element gets nothing. | [HTML standard][html-source] |
| On webOS TV 1.x and 2.x, `video.onerror = ...` and similar properties do not work. Use `addEventListener`. | [LG compatibility][l-compat] |
| On webOS TV 3.0+ remove the old source **and call `video.load()`** before adding the next one. | [LG compatibility][l-compat] |
| webOS resume without loading the start: `mediaOption` field `option.transmission.playTime.start`, in **milliseconds**. | [mediaOption][l-mo] |
| Native playback on webOS supports only `playbackRate` 1. | [LG streaming][l-drm] |
| DRM works in no emulator or simulator of either vendor. | [Samsung emulator][s-emu], [LG DRM][l-drm] |

## Which player

| Content | Samsung | LG |
|---|---|---|
| HLS, clear or AES-128 | AVPlay | `<video>` (native HLS) |
| DASH or Smooth Streaming | AVPlay | MSE player such as Shaka Player or dash.js |
| Widevine or PlayReady | AVPlay with `setDrm`, or MSE/EME | MSE/EME player |
| Short clear MP4 | `<video>` or AVPlay | `<video>` |

Keep one interface with two adapters. Never run `<video>` and AVPlay at the same time on Samsung, or two
media elements at the same time on LG.

## Use the tested modules

Copy these files from this skill's `assets/` folder into the app instead of writing new versions. They
share one interface: `load`, `play`, `pause`, `seek`, `suspend`, `restore`, `stop`.

| File | What it does |
|---|---|
| [assets/avplay-player.js](assets/avplay-player.js) | State-safe AVPlay: seek queue, stale callbacks, suspend/restore, tracks, subtitles, screen saver |
| [assets/avplay-drm.js](assets/avplay-drm.js) | PlayReady and Widevine Modular for AVPlay, also before Tizen 5.0 |
| [assets/webos-player.js](assets/webos-player.js) | HTML5 video for webOS: pipeline release, source errors, mediaOption resume |
| [assets/playback-recovery.js](assets/playback-recovery.js) | Which errors to retry, backoff, waiting for the network, stall watchdog |
| [assets/network-monitor.js](assets/network-monitor.js) | Online/offline events on Samsung, LG and browsers |
| [assets/app-lifecycle.js](assets/app-lifecycle.js) | Hidden/visible with the real time away, webOS launch and relaunch |

```js
var monitor = TVSkills.createNetworkMonitor({ platform: platform, win: window, onChange: function (online) {
  if (online) { recovery.networkRestored(); }
} });
var recovery = TVSkills.createRecovery({
  isOnline: monitor.isOnline,
  onRetry: function (positionMs) { start(positionMs); },
  onWaitingForNetwork: showOfflineMessage,
  onFatal: function (info) { showPlaybackError(info.category); } // network | unsupported | drm | decode | unknown
});
var events = {
  onError: recovery.handleError,
  onState: function (state) { if (state === 'playing') { recovery.playbackStarted(); } }
};
var player = platform === 'tizen'
  ? TVSkills.createAVPlayPlayer({ avplay: webapis.avplay, setScreenSaver: setScreenSaver,
      onError: events.onError, onState: events.onState })
  : TVSkills.createWebOSPlayer({ video: document.getElementById('video'), onError: events.onError, onState: events.onState });

function start(positionMs) {
  player.load({ url: film.url, mimeType: 'application/vnd.apple.mpegurl', startMs: positionMs, drm: film.drm });
}

TVSkills.createLifecycle({
  win: window,
  onHidden: player.suspend,
  // A long absence usually means an expired URL or license: load again instead of restoring.
  onVisible: function (awayMs) { player.restore(awayMs > 30 * 60 * 1000 ? freshSource() : undefined); }
}).start();

function setScreenSaver(on) {
  var states = webapis.appcommon.AppCommonScreenSaverState;
  webapis.appcommon.setScreenSaver(on ? states.SCREEN_SAVER_ON : states.SCREEN_SAVER_OFF);
}
```

## How to approach a task

1. Find out platform, model years, streaming format, DRM, live or on demand. Ask only for what is missing.
2. For an error, get the exact code and the player state (`webapis.avplay.getState()`), then open
   [references/recovery-and-debugging.md](references/recovery-and-debugging.md).
3. For DRM, check the version table in [references/drm.md](references/drm.md) before you promise anything.
4. Change the code. Prefer the modules above to patches on a hand-written player.
5. State clearly what needs a real TV: DRM, decoder behaviour, codec support and subtitles.

## Rules

| ID | Rule |
|---|---|
| TVS-PB-001 | Call AVPlay methods only in the states listed in [references/avplay.md](references/avplay.md). |
| TVS-PB-002 | No AVPlay call while a seek is pending. |
| TVS-PB-003 | Every callback checks that its stream is still the current one. |
| TVS-PB-004 | Hidden: `suspend()`. Visible: `restore()`. If that fails, load again at the saved position. |
| TVS-PB-005 | A film the user paused stays paused after returning. |
| TVS-PB-006 | `stop()` and `close()` AVPlay when the film ends, on errors and when leaving the page. On LG remove the source and call `load()`. |
| TVS-PB-007 | Screen saver off only while playing, on again when paused or stopped (Samsung). |
| TVS-PB-008 | Retry only network and unknown errors, with increasing delays and a limit. Never retry "not supported". |
| TVS-PB-009 | License URLs, tokens and keys come from the backend at runtime. Nothing secret in the package or in logs. |
| TVS-PB-010 | Do not claim DRM or codec support for a model without a source or a test on that model. |

## References

- [references/avplay.md](references/avplay.md) - states, streaming properties, tracks, subtitles, live, errors
- [references/webos-playback.md](references/webos-playback.md) - HLS limits, mediaOption, MSE, lifecycle
- [references/drm.md](references/drm.md) - what works on which model, license flow, security
- [references/recovery-and-debugging.md](references/recovery-and-debugging.md) - error codes, retries, tools, symptoms

[av]: https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
[s-avg]: https://developer.samsung.com/smarttv/develop/guides/multimedia/media-playback/using-avplay.html
[s-multi]: https://developer.samsung.com/smarttv/develop/guides/fundamentals/multitasking.html
[s-mmfaq]: https://developer.samsung.com/smarttv/develop/faq/multimedia.html
[s-drmfaq]: https://developer.samsung.com/smarttv/develop/faq/multimedia-drm.html
[s-emu]: https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-emulator/emulator-limitations.html
[so-info]: https://developer.samsung.com/tv-seller-office/guides/applications/entering-application-information.html
[l-drm]: https://webostv.developer.lge.com/develop/specifications/streaming-protocol-drm
[l-compat]: https://webostv.developer.lge.com/develop/guides/backward-compatibility
[l-mo]: https://webostv.developer.lge.com/develop/guides/mediaoption-parameter
[html-source]: https://html.spec.whatwg.org/multipage/embedded-content.html#the-source-element
