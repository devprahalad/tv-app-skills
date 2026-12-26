# Video playback on LG webOS TV

Module: [webos-player.js](../../skills/playback-drm/assets/webos-player.js)

## Problem

The first film plays, the second stays black. Or a missing stream gives no error at all.

## Implementation

```js
var player = TVSkills.createWebOSPlayer({
  video: document.getElementById('video'),   // one <video> for the whole app
  onState: updateControls,
  onEnded: playNextEpisode,
  onError: showError                          // { source: 'html5', code, positionMs }
});

function playFilm(film) {
  player.load({
    url: film.url,
    mimeType: 'application/vnd.apple.mpegurl',
    startMs: film.resumeAtMs || 0
  });
}

function leavePlayer() { player.stop(); }
```

## Explanation

- webOS TV plays one media element at a time. The module removes the old source and calls `load()` before it sets the new one. This releases the decoder.
- When a `<source>` fails, the event `error` is sent to the `<source>` element, not to `<video>`. The module listens there.
- The resume position goes into the `mediaOption` part of the `type` attribute (`option.transmission.playTime.start`), so the TV does not load the
  beginning first.
- `addEventListener` is used for all events. Properties such as `video.onended` do not work on webOS TV 1.x and 2.x.

## Platform compatibility

| Platform | Notes |
|---|---|
| LG webOS TV | 1.x to 26 for HLS and MP4 |
| DASH, Widevine, PlayReady | Needs an MSE player and webOS TV 3.0 or later. See [drm.md](../../skills/playback-drm/references/drm.md) |
| Samsung Tizen TV | Use AVPlay, [example 3](../03-avplay-initialization/README.md) |

## Common mistakes

- Creating a new `<video>` for each film.
- Setting only `video.src = ''`. Remove the attribute and the `<source>` elements, then call `load()`.
- A preview playing in the background when the film starts.
- `play().then(...)` on old TVs: `play()` returns nothing there.

## Testing

1. Desktop browser with an MP4 file: load, switch, wrong address, end.
2. TV: change the stream 30 times, resume in the middle of a film, press Home and return.
3. The simulator ignores `mediaOption`, so test the resume position on a TV.

## Verification status

Module: unit tests. Field names of `mediaOption`: compared with LG's documentation. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://webostv.developer.lge.com/develop/guides/mediaoption-parameter
- https://webostv.developer.lge.com/develop/guides/backward-compatibility
- https://webostv.developer.lge.com/develop/specifications/streaming-protocol-drm
