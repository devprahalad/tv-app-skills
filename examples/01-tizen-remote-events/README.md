# Samsung Tizen remote events

Module: [tv-keys.js](../../skills/remote-focus/assets/tv-keys.js)

## Problem

A Tizen TV app receives the arrows, Enter and Back. Play, pause, the colour keys and the numbers do nothing.

## Implementation

```js
var keys = TVSkills.keys.createKeyMap({ platform: 'tizen', tizen: window.tizen });

// Only the keys this page uses. Names come from tizen.tvinputdevice.getSupportedKeys().
keys.register(['MediaPlayPause', 'MediaPlay', 'MediaPause', 'ColorF0Red']);

document.addEventListener('keydown', function (event) {
  switch (keys.actionFor(event)) {
    case 'playpause': togglePlayback(); break;
    case 'play': play(); break;
    case 'pause': pause(); break;
    case 'red': openFavourites(); break;
    default: return;
  }
  event.preventDefault();
}, false);

// When leaving the player: volume and channel keys that you registered work normally again.
function leavePlayer() { keys.unregisterAll(); }
```

`config.xml` needs:

```xml
<tizen:privilege name="http://tizen.org/privilege/tv.inputdevice"/>
```

## Explanation

- Arrows, Enter (13) and Back (10009) arrive without registration. Everything else must be registered.
- A registered key loses its system function. If you register `VolumeUp`, the volume no longer changes.
- The module asks the TV for the key codes, because they are not the same on all models. It never registers Exit.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later |
| LG webOS TV | No registration. See [example 2](../02-webos-remote-events/README.md) |

## Common mistakes

- Registering `Exit`: this fails certification.
- Registering all supported keys "to be safe": volume and channel keys stop working.
- Forgetting the privilege: `registerKey` throws, and all code after it does not run.
- Expecting a play key on every remote. The Smart Remote has few keys, so every function also needs a button on screen.

## Testing

1. Press each registered key on a TV. The emulator's remote panel is enough for a first test.
2. Press volume up and down: the TV must react.
3. Leave the page and check that the keys work normally again.

## Verification status

Module: unit tests with a simulated `tvinputdevice`. Key names and codes: compared with Samsung's documentation. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
- https://developer.samsung.com/smarttv/develop/faq/user-interaction.html
