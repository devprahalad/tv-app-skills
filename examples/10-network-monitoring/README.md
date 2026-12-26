# Network status

Module: [network-monitor.js](../../skills/playback-drm/assets/network-monitor.js)

## Problem

The cable is removed, and the app shows an empty page. Samsung's certification requires a message.

## Implementation

```js
var monitor = TVSkills.createNetworkMonitor({
  platform: TVSkills.keys.detectPlatform(window),
  win: window,
  debounceMs: 1500,                 // ignore very short interruptions
  onChange: function (online) {
    if (online) { hideOfflineDialog(); reloadIfEmpty(); } else { showOfflineDialog(); }
  }
});
monitor.start();

function onStartFailed() {
  if (monitor.isOnline()) { showMessage('Our service is not available. Please try again later.'); }
  else { showOfflineDialog(); }
}
```

Samsung: `config.xml` needs

```xml
<tizen:privilege name="http://developer.samsung.com/privilege/network.public"/>
```

LG: include `webOSTV.js`, and add `"requiredACG": ["network.query"]` to `appinfo.json`. It is mandatory from webOS TV 27.

## Explanation

- Samsung: `webapis.network.addNetworkStateChangeListener` reports changes of cable, Wi-Fi and gateway.
- LG: a subscription to the connection manager. webOS TV 3.x uses another address than the other versions; the module chooses it.
- Browser events `online` and `offline` are the fallback for the desktop.
- "Online" means that the TV has a connection. Your server can still be unreachable, so request errors need their own message.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later, with the privilege |
| LG webOS TV | 1.x and later, with `webOSTV.js` |
| Desktop | `navigator.onLine` |

## Common mistakes

- Only `navigator.onLine`: it is not reliable on TVs.
- A dialog for every short interruption. Wait a moment first.
- A dialog that cannot be closed with Back.
- Not checking again after the app returns from the background.

## Testing

1. Start the app without a network: message, then connect.
2. Remove the cable on every page and during playback.
3. Switch from cable to Wi-Fi.
4. Block only your API: the message must be a different one.

## Verification status

Module: unit tests with simulated platform APIs. Addresses and constants: compared with both vendors' documentation. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/fundamentals/checking-network-status.html
- https://developer.samsung.com/smarttv/develop/development-checklist/mandatory-features.html
- https://webostv.developer.lge.com/develop/references/connection-manager
