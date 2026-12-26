# Errors, recovery and debugging

Last verified: 2026-12-26.

## Error codes

| Code | Meaning | Category in `playback-recovery.js` |
|---|---|---|
| `PLAYER_ERROR_CONNECTION_FAILED` | network or server not reachable | network: retry |
| `PLAYER_ERROR_NONE` after `restore()` | the DRM session is gone | unknown: retry loads again with DRM |
| `PLAYER_ERROR_NO_SUCH_FILE`, `PLAYER_ERROR_INVALID_URI` | wrong or expired URL | unsupported: no retry; get a new URL |
| `PLAYER_ERROR_NOT_SUPPORTED_FILE`, `..._FORMAT` | codec, container, or an HTML error page instead of a playlist | unsupported: no retry |
| `PLAYER_ERROR_INVALID_STATE`, `InvalidStateError` | your code called a method in the wrong state | fix the code |
| `PLAYER_ERROR_SEEK_FAILED` | seek outside the content or live window | clamp the position |
| `PLAYER_ERROR_GENEREIC` (spelled like this) | unspecified | unknown: retry |
| `InvalidAccessError` from `prepareAsync` | stream cannot be opened | network: retry |
| `MEDIA_ERR_NETWORK` (2) | connection lost while loading | network: retry |
| `MEDIA_ERR_DECODE` (3) | damaged segment or decoder problem | decode: retry once or twice |
| `MEDIA_ERR_SRC_NOT_SUPPORTED` (4) | format, 404, or CORS | unsupported: no retry |

From Tizen 6.0 the listener `onerrormsg` gives more text. `PLAYER_MSG_HTTP_ERROR_CODE` in `onevent` gives the HTTP status. From Tizen 10.0
`onresourceconflicted` reports that another app took the decoder.

## Recovery policy

1. Save the position. Close the player.
2. Offline? Tell the user and wait for the network. Do not count this as an attempt.
3. Online? Wait 1, 2, 4, 8 seconds between attempts. Stop after 4.
4. Load again at the saved position. Live: at the live edge.
5. Refill the attempts only after 30 seconds of stable playback. Otherwise a stream that breaks every few seconds is retried forever.
6. Signed URL? Ask the backend for a new one before the second attempt.
7. When you give up, show a message with "Try again" and "Back", and put focus on "Try again".

`playback-recovery.js` implements 2, 3 and 5. `createStallWatchdog` detects a frozen picture without an error:

```js
var watchdog = TVSkills.createStallWatchdog({
  timeoutMs: 20000,
  getPosition: player.getPosition,
  isPlaying: function () { return player.getState() === 'playing'; },
  onStall: function (positionMs) { recovery.handleError({ source: 'app', code: 'STALLED', positionMs: positionMs }); }
});
```

If a CDN is down, switch to a second one after two network errors. Send the code, category, position, model, firmware and app version to your logs, without tokens.

## Symptom table

| Symptom | Likely cause |
|---|---|
| Sound but no picture (Samsung) | an opaque background above the AVPlay object; wrong `setDisplayRect` |
| Picture only in one corner | rectangle given in 1280 x 720 instead of 1920 x 1080 coordinates |
| Old channel appears for a moment | callbacks of the previous stream are not ignored, or the pipeline was not released |
| Black screen after 10 to 20 channel changes | a player was not closed; release on every change |
| `InvalidStateError` now and then | a call during a pending seek or before `prepareAsync` finished |
| Black after returning from Home | no `suspend`/`restore`, or `restore` failed without a reload |
| Restarts from the beginning | position not saved, or `seekTo` before `prepareAsync` finished |
| Works in the browser, not on the TV | codec profile or level, CORS on a hosted app, TLS certificate on old TVs |
| Fails only on 2015-2018 TVs | TLS root certificate, HTTP/2 only server, HEVC level |
| Audio out of sync after an advertisement | discontinuity with different codec or segment length |
| Screen saver starts during a film | `setScreenSaver(OFF)` missing (Samsung) |

## Tools and their limits

| Tool | Limit |
|---|---|
| Samsung Web Inspector | shows page requests, **not** AVPlay traffic |
| Samsung emulator | no DRM, no UHD |
| LG simulator | no DRM, no mediaOption, other codecs than a TV |
| LG `ares-inspect` | works on the TV through the Developer Mode app |
| LG Beanviser | media pipeline, CPU and memory; not on webOS TV 1.x and 2.x for single processes |
| Desktop player with the same stream | tells you whether the stream itself is broken |

Validate HLS with Apple's `mediastreamvalidator` or the DASH-IF conformance tool before you look for errors in the app.

## Test plan for a real TV

- [ ] Start, pause, resume, seek forward and back, seek to the last minute, end of film
- [ ] Hold the seek button for ten seconds
- [ ] Change channel 30 times quickly
- [ ] Unplug the network for 10 seconds and for 5 minutes during playback, then plug it in
- [ ] Home during playback, while paused, while loading and during a seek. Return after 10 seconds and after an hour
- [ ] Switch the TV off and on during playback
- [ ] Protected content on the oldest and the newest model
- [ ] Audio and subtitle changes, also after a seek
- [ ] Pause for 10 minutes: the screen saver must appear, then playback must continue

## Sources

- https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
- https://developer.samsung.com/smarttv/develop/faq/multimedia-drm.html
- https://developer.samsung.com/smarttv/develop/faq/application-testing.html
- https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/web-inspector.html
- https://webostv.developer.lge.com/develop/tools/beanviser-introduction
- https://webostv.developer.lge.com/develop/tools/simulator-introduction
- https://developer.mozilla.org/en-US/docs/Web/API/MediaError/code
