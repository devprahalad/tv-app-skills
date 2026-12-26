# LG webOS TV playback

Last verified: 2026-12-26.

## Native `<video>` or MSE

| | Native HLS | MSE player (Shaka Player, dash.js, hls.js) |
|---|---|---|
| Formats | HLS, MP4 | DASH, HLS |
| DRM | AES-128 | Widevine, PlayReady |
| webOS TV | all | 3.0 and later |
| Memory | low | higher: segments go through JavaScript |
| Control over quality and errors | little | full |

MSE and EME follow old drafts on early versions, so check that the player library still supports them:

| webOS TV | MSE | EME |
|---|---|---|
| 1.x, 2.x | none | none |
| 3.0, 3.5 | 2013 draft | 2012 draft (0.1b) |
| 4.0, 4.5 | 2016 Proposed Recommendation | 2015 working draft |
| 5.0 and later | Recommendation | Recommendation |

Recent releases of player libraries drop old engines. Read their browser list, and pin the version you tested on
your oldest TV.

## Limits of the native HLS player

- `playbackRate` other than 1 and fast forward or rewind are not supported. Build "trick play" with thumbnails and seeks.
- Live seeking needs webOS TV 3.0.
- `EXT-X-MEDIA` (alternative audio, subtitles) does not work on 3.5 and earlier.
- Not supported: `EXT-X-PROGRAM-DATE-TIME`, `EXT-X-DATERANGE`, I-frame playlists, `EXT-X-INDEPENDENT-SEGMENTS`.
- `EXT-X-DISCONTINUITY` works from 4.0, and only for time stamp changes. A codec or container change at an advertisement
  break is not supported.
- Audio and video segments must have the same duration.
- HLS version: 3 up to webOS TV 3.5, 5 on 4.x, 7 from 5.0.

## Changing the stream

```js
while (video.firstChild) { video.removeChild(video.firstChild); }
video.removeAttribute('src');
video.load();                 // releases the pipeline
// now append the new <source>, call load() and play()
```

[../assets/webos-player.js](../assets/webos-player.js) does this in `load()` and `stop()`, and ignores the events caused by it.

## Errors

- A `<source>` that cannot be loaded fires `error` on **itself**. The event does not bubble and `video.error` stays `null`.
- `video.error.code` 1 to 4 covers the rest. Native HLS gives no HTTP status; log the URL and test it from the same network.
- A stream can stall without any error. Watch the position with `createStallWatchdog`.
- `play()` returns `undefined` on old engines. Check before you use `.then()`.

## mediaOption

```js
var type = 'application/vnd.apple.mpegurl;mediaOption=' + encodeURIComponent(JSON.stringify({
  option: {
    transmission: { playTime: { start: 3900000 } },       // resume at 1:05:00, in milliseconds
    adaptiveStreaming: { maxWidth: 1920, maxHeight: 1080, bps: { start: 4000000 } } // bps.start for HLS: webOS TV 3.0+
  }
}));
```

- Put the value in the `type` attribute of `<source>`. It has no effect elsewhere.
- LG's pages encode it with `escape`, `encodeURI` or `encodeURIComponent`. The result is the same JSON after decoding.
- The simulator ignores mediaOption. Test it on a TV.
- For UHD set `maxWidth: 3840, maxHeight: 2160`; the default is 1920 x 1080.

## Layout

- Full-screen video covers the page at 0,0 with 100 % width and height, without border, transform or opacity.
- Only one media element can play at a time. Stop trailers before the film starts.
- The TV turns the screen saver off by itself during full-screen video.

## Subtitles

- WebVTT through `<track>` or your own renderer. Own rendering looks the same on every version.
- MSE players render text tracks themselves.

## Background and return

`visibilitychange` works on all versions; 1.x and 2.x may need `webkitvisibilitychange`. When hidden, release the pipeline
(`suspend()` in the module) because another app may need the decoder. When visible, load again at the saved position.

`webOSRelaunch` arrives when the app is opened again while running, for example from a deep link. With `"handlesRelaunch": true` the app must
call `webOSSystem.activate()` (`PalmSystem.activate()` on 4.x and older). `app-lifecycle.js` does both.

## Sources

- https://webostv.developer.lge.com/develop/specifications/streaming-protocol-drm
- https://webostv.developer.lge.com/develop/guides/mediaoption-parameter
- https://webostv.developer.lge.com/develop/guides/resuming-media-with-mediaoption
- https://webostv.developer.lge.com/develop/guides/backward-compatibility
- https://webostv.developer.lge.com/develop/guides/app-lifecycle-management
- https://webostv.developer.lge.com/develop/tools/simulator-introduction
- https://html.spec.whatwg.org/multipage/embedded-content.html#the-source-element
