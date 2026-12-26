# Samsung AVPlay

Last verified: 2026-12-26. Reference: [AVPlay API][api] and [Using AVPlay][guide].

## Set-up

```html
<script src="$WEBAPIS/webapis/webapis.js"></script>
<object id="av-player" type="application/avplayer" style="position:absolute;left:0;top:0;width:1920px;height:1080px"></object>
```

The video is drawn **behind** the page. Everything above the `<object>` must be transparent: `html`, `body` and
all wrappers. A background colour on one wrapper gives sound without a picture.

## Order of calls

```
open(url) -> setListener -> setStreamingProperty / setDrm -> setDisplayRect -> prepareAsync -> play
```

`prepare()` blocks the app until the stream is ready. Use `prepareAsync()`.

## Which call is allowed when

| Method | Allowed in |
|---|---|
| `open` | NONE, IDLE |
| `setListener` | any; set it right after `open` |
| `setStreamingProperty`, `setDrm` (properties), `setBufferingParam` | IDLE |
| `prepare`, `prepareAsync` | IDLE, READY |
| `play` | READY, PLAYING, PAUSED |
| `pause` | PLAYING, PAUSED |
| `seekTo`, `setDisplayRect`, `setDisplayMethod`, `setTimeoutForBuffering`, `setSilentSubtitle`, `setExternalSubtitlePath` | IDLE, READY, PLAYING, PAUSED |
| `setSelectTrack('AUDIO')` | PLAYING; READY only for Smooth Streaming |
| `setSelectTrack('TEXT')` | PLAYING, PAUSED; not for DASH |
| `getTotalTrackInfo` | PLAYING, PAUSED; READY after synchronous `prepare` |
| `setSpeed` | READY, PLAYING, PAUSED |
| `suspend` | READY, PLAYING, PAUSED |
| `restore`, `restoreAsync` | NONE, PLAYING, PAUSED |
| `getState`, `getCurrentTime`, `getDuration`, `stop`, `close` | any |

**During a pending `seekTo`, `jumpForward` or `jumpBackward`: nothing at all.** `avplay-player.js` queues play, pause and further seeks
until the callback arrives.

All times are in milliseconds.

## Seeking

- Do not seek to 0 or to the exact end. Stay about 1000 ms inside.
- While the user holds the button, move only your progress bar. Send one `seekTo` after about 400 ms without a
  key press.
- Resume: seek in the `prepareAsync` callback and call `play()` when the seek has finished.

### Live streams

```js
var range = webapis.avplay.getStreamingProperty('GET_LIVE_DURATION').split('|'); // "start|end" in ms
```

Seek only inside this range. `getDuration()` is not useful for live content.

## Streaming properties

```js
webapis.avplay.setStreamingProperty('ADAPTIVE_INFO',
  'BITRATES=5000~10000|STARTBITRATE=HIGHEST|SKIPBITRATE=LOWEST');
webapis.avplay.setStreamingProperty('ADAPTIVE_INFO', 'FIXED_MAX_RESOLUTION=3840x2160'); // Tizen 5.0+
webapis.avplay.setStreamingProperty('SET_MODE_4K', 'TRUE');
webapis.avplay.setStreamingProperty('USER_AGENT', 'MyApp/1.0');
webapis.avplay.setStreamingProperty('COOKIE', 'session=...');
```

With `avplay-player.js` pass them as `streaming: { ADAPTIVE_INFO: '...' }`. The current values are available with
`getStreamingProperty('CURRENT_BANDWIDTH')` and `'AVAILABLE_BITRATE'`.

### Buffering

- Without settings AVPlay buffers 32 MB or 10 seconds, with a timeout of 20 seconds.
- `setTimeoutForBuffering(seconds)`: Samsung recommends 3 to 10 seconds. When the time is over, playback continues even if the buffer
  is not full.
- `setBufferingParam('PLAYER_BUFFER_FOR_PLAY', 'PLAYER_BUFFER_SIZE_IN_SECOND', 5)`: at least 4 seconds. A larger value makes start-up slower and
  playback steadier.

## Audio tracks

```js
var tracks = webapis.avplay.getTotalTrackInfo();
// { index, type: 'AUDIO' | 'TEXT' | 'VIDEO', extra_info }
```

- `extra_info` is a JSON string on some versions and an object on others. Audio has `language`, text has
  `track_lang`. Parse both. The module gives you `onTracks({ audio, text })`.
- Use `track.index` from the list, not the position in your menu.
- Some streams stay silent or play the wrong language until `setSelectTrack` was called once in PLAYING.

## Subtitles

| Source | How |
|---|---|
| Inside HLS or Smooth Streaming | `setSelectTrack('TEXT', index)`, text arrives in `onsubtitlechange` |
| DASH | `TEXT` tracks cannot be selected with this API. Load the file yourself and draw it from `oncurrentplaytime` |
| External file | download it with `tizen.download` to `wgt-private-tmp`, then `setExternalSubtitlePath(absolutePath)` |

`onsubtitlechange(duration, content, type, attributes)`: `type` `'1'` means an image. Remove the text after `duration` milliseconds and on
every seek and stop. Insert text with `textContent`, not `innerHTML`. If you want to keep `<i>` or `<b>`, allow only
these tags.

`setSilentSubtitle(true)` hides subtitles without changing the track.

## Trick play

`setSpeed()` accepts plus and minus 2, 4, 8 and 16. HLS needs `EXT-X-I-FRAME-STREAM-INF` in the playlist. With Widevine it works only for
on-demand content.

## Background and return

```js
if (document.hidden) { webapis.avplay.suspend(); } else { webapis.avplay.restoreAsync(); }
```

| Case | Call |
|---|---|
| Normal | `restoreAsync()` keeps position and state. Prefer it to `restore()`, which blocks |
| Live | never pass `0` as time or `true` as third argument |
| URL or DRM session expired | open again with a new URL, DRM set-up and the saved position |

- `restore()` cannot repair everything. Always have a reload path (rule TVS-PB-004). `avplay-player.js` reloads by
  itself when restoring fails or when you pass a new source.
- Instead of suspending, an app may also stop playback and return to the previous page, as on Back.
- Low-memory models have no multitasking. Save the position every 10 to 30 seconds and when hidden.

## End, errors and closing

- Call `stop()` in `onstreamcompleted`. AVPlay does not do it for you.
- `close()` before the next `open()`, and when leaving the player page.
- Screen saver: `webapis.appcommon.setScreenSaver(OFF)` when playback starts, `ON` when it is paused or stopped. Samsung tests both.
- AVPlay and `<video>` cannot play at the same time.

Error codes are in [recovery-and-debugging.md](recovery-and-debugging.md).

## Mistakes in circulation

Code found online, including older official samples, contains `webapi.avplay` (missing s), `jumpFoward`, and
`totalTrackInfo.type` without an index. Check names against the API reference.

[api]: https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
[guide]: https://developer.samsung.com/smarttv/develop/guides/multimedia/media-playback/using-avplay.html

## Sources

- https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
- https://developer.samsung.com/smarttv/develop/guides/multimedia/media-playback/using-avplay.html
- https://developer.samsung.com/smarttv/develop/guides/multimedia/subtitles.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/multitasking.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/setting-screensaver.html
- https://developer.samsung.com/smarttv/develop/faq/multimedia.html
