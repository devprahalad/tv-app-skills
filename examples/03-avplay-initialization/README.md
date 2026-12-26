# AVPlay initialization

Module: [avplay-player.js](../../skills/playback-drm/assets/avplay-player.js)

## Problem

`webapis.avplay` throws `InvalidStateError`, or there is sound but no picture.

## Implementation

```html
<!-- Everything above the video must be transparent. -->
<style>html, body { background: transparent; }</style>
<script src="$WEBAPIS/webapis/webapis.js"></script>
<script src="avplay-player.js"></script>
<object id="av-player" type="application/avplayer"
        style="position:absolute;left:0;top:0;width:1920px;height:1080px"></object>
```

```js
var player = TVSkills.createAVPlayPlayer({
  avplay: webapis.avplay,
  setScreenSaver: function (on) {
    var states = webapis.appcommon.AppCommonScreenSaverState;
    webapis.appcommon.setScreenSaver(on ? states.SCREEN_SAVER_ON : states.SCREEN_SAVER_OFF);
  },
  onState: updateControls,       // loading, playing, paused, stopped ...
  onBuffering: showSpinner,
  onTime: updateProgress,        // milliseconds
  onEnded: playNextEpisode,
  onError: showError             // { source, code, positionMs }
});

player.load({
  url: 'https://cdn.example.com/film/master.m3u8',
  startMs: 90000,
  bufferingTimeoutSec: 10,
  streaming: { ADAPTIVE_INFO: 'STARTBITRATE=HIGHEST' }
});
```

## Explanation

AVPlay is a state machine. The order that works:

```
open -> setListener -> setStreamingProperty, setDrm -> setDisplayRect -> prepareAsync -> seekTo -> play
```

- Properties and DRM are allowed only in the state IDLE, so between `open` and `prepareAsync`.
- `prepare()` blocks the whole app. The module uses `prepareAsync()`.
- The video lies behind the page. A background colour on `body` hides it.
- `setDisplayRect` always uses 1920 x 1080 coordinates, also when the page is 1280 x 720.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later |
| LG webOS TV | No AVPlay. See [example 4](../04-webos-playback/README.md) |
| Browser, LG | `webapis` does not exist. Check `window.webapis` before you create the player |

## Common mistakes

- `play()` directly after `prepareAsync()` instead of in its callback.
- `open()` for the next film without `stop()` and `close()`.
- Any call while `seekTo` is running.
- Leaving the screen saver off after pausing. Samsung tests this.

## Testing

1. Play a public HLS test stream on a TV: start, pause, seek, end.
2. Check the picture in all four corners.
3. Pause and wait: the screen saver must appear.
4. Start and stop 30 films quickly.

## Verification status

Module: unit tests against a simulated AVPlay that rejects calls in wrong states, as described in the API reference. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/multimedia/media-playback/using-avplay.html
- https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/setting-screensaver.html
