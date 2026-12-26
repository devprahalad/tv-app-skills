# App lifecycle

Module: [app-lifecycle.js](../../skills/playback-drm/assets/app-lifecycle.js)

## Problem

The user presses Home during a film. The sound continues, or the screen stays black after returning.

## Implementation

```js
var THIRTY_MINUTES = 30 * 60 * 1000;

var lifecycle = TVSkills.createLifecycle({
  win: window,
  onHidden: function () {
    savePosition(player.getPosition());   // the TV may close the app while it is hidden
    player.suspend();
  },
  onVisible: function (awayMs) {
    if (awayMs < THIRTY_MINUTES) { player.restore(); return; }
    refreshSession(function (error, source) {        // new address and license
      if (error) { showLogin(); } else { player.restore(source); }
    });
  },
  onLaunch: function (parameters) { openDeepLink(parameters); },
  onRelaunch: function (parameters) { openDeepLink(parameters); }
});
lifecycle.start();
```

## Explanation

- Both platforms send `visibilitychange`. Old LG versions use the name with the `webkit` prefix; the module handles both.
- Timers stop while the app is hidden, so the time away is measured with the clock.
- Samsung recommends `suspend()` and `restore()` for AVPlay, not `pause()` and `play()`. A film that was paused stays paused.
- After a long time the address and the license are probably expired. Then a new source is loaded at the old position.
- LG sends `webOSRelaunch` when the running app is opened again, for example with a deep link.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | All versions. Models with little memory have no multitasking and close the app: restore from the saved position |
| LG webOS TV | All versions. With `"handlesRelaunch": true` the app must bring itself to the front; the module does that |

## Common mistakes

- Only `pause()` when hidden: the decoder stays occupied.
- Starting playback after returning although the user had paused.
- A clock or progress bar that counts with `setInterval` and is wrong afterwards.
- Checking the login only at the start.

## Testing

1. Press Home while playing, paused, loading and seeking. Return after 10 seconds.
2. Return after one hour, and after a night.
3. Open another video app in between.
4. LG: `ares-launch com.example.mytvapp -p "{\"contentId\":\"42\"}"` while the app is running.
5. Remove the network while the app is hidden.

## Verification status

Module: unit tests with simulated events. Hide and show in desktop Chromium with simulated events. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/fundamentals/multitasking.html
- https://developer.samsung.com/smarttv/develop/faq/multimedia.html
- https://webostv.developer.lge.com/develop/guides/app-lifecycle-management
