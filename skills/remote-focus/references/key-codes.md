# Key codes

Last verified: 2026-12-26 against the official pages linked at the end.

## Keys that arrive without registration

| Key | Samsung | LG |
|---|---|---|
| Left, Up, Right, Down | 37, 38, 39, 40 | 37, 38, 39, 40 |
| Enter / OK | 13 | 13 |
| Back | 10009 | 461 (with `disableBackHistoryAPI: true`) |
| Red, Green, Yellow, Blue | register first | 403, 404, 405, 406 |
| Play, Pause, Stop, Rewind, Fast forward | register first | 415, 19, 413, 412, 417 (conventional remotes only) |

LG's channel, volume, mute and Home keys belong to the system. An app never receives them.

## Samsung keys that need registration

`tizen.tvinputdevice.registerKey('MediaPlayPause')` with the privilege
`http://tizen.org/privilege/tv.inputdevice` in `config.xml`.

| Key name | Code | Key name | Code |
|---|---|---|---|
| `0` ... `9` | 48 ... 57 | `ColorF0Red` | 403 |
| `Minus` | 189 | `ColorF1Green` | 404 |
| `ChannelUp` | 427 | `ColorF2Yellow` | 405 |
| `ChannelDown` | 428 | `ColorF3Blue` | 406 |
| `ChannelList` | 10073 | `Info` | 457 |
| `PreviousChannel` | 10190 | `Guide` | 458 |
| `MediaPlayPause` | 10252 | `Caption` | 10221 |
| `MediaPlay` | 415 | `Search` | 10225 |
| `MediaPause` | 19 | `Menu` | 18 |
| `MediaStop` | 413 | `Tools` | 10135 |
| `MediaRewind` | 412 | `Extra` | 10253 |
| `MediaFastForward` | 417 | `VolumeUp` | 447 |
| `MediaTrackPrevious` | 10232 | `VolumeDown` | 448 |
| `MediaTrackNext` | 10233 | `VolumeMute` | 449 |

- **Codes can differ between models.** Read the real one with `tizen.tvinputdevice.getKey(name).code` or
  from `getSupportedKeys()`. `tv-keys.js` does this in `register()`.
- `registerKeyBatch([names])` exists from the 2016 models on and is faster than single calls. Pass only
  names that `getSupportedKeys()` returns.
- On the Smart Remote a short press of Back/Exit is `Back` and a long press is `Exit`. Long presses of
  Rewind and Fast forward on the basic remote are `MediaTrackPrevious` and `MediaTrackNext`.
- The Smart Remote has only the essential keys; the user opens the others on screen with the "123" key. Handle `MediaPlayPause`
  as well as `MediaPlay` and `MediaPause`, and offer number input on screen.
- Do not register `Exit` (10182), `VolumeUp`, `VolumeDown` or `VolumeMute` in a normal app.

## Key events

- Use `event.keyCode`. `event.key` is missing or inconsistent on old engines.
- Holding a key repeats `keydown`. Act on `keydown` for arrows and on the first `keydown` for Enter,
  or a long press opens the next page and immediately activates something there.
- Long press cannot be produced in the Samsung emulator. Test it on a TV.

## LG events that have no key

| Event | Meaning |
|---|---|
| `cursorStateChange` (webOS TV 2.x+) | `event.detail.visibility` tells whether the pointer is shown |
| `keyboardStateChange` (webOS TV 3.0+) | `event.detail.visibility` tells whether the virtual keyboard is open |
| keydown 1536 / 1537 | pointer shown / hidden on webOS TV 1.x |

## Sources

- https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
- https://webostv.developer.lge.com/develop/guides/magic-remote
- https://webostv.developer.lge.com/develop/references/webos-event
- https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-emulator/emulator-limitations.html
