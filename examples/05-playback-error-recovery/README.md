# Playback error recovery

Modules: [playback-recovery.js](../../skills/playback-drm/assets/playback-recovery.js), [network-monitor.js](../../skills/playback-drm/assets/network-monitor.js)

## Problem

The router restarts, the film stops with an error, and the user has to find the film and the position again.

## Implementation

```js
var monitor = TVSkills.createNetworkMonitor({ platform: platform, win: window, onChange: function (online) {
  if (online) { recovery.networkRestored(); }
} });

var recovery = TVSkills.createRecovery({
  maxRetries: 4,
  isOnline: monitor.isOnline,
  onRetry: function (positionMs, attempt) {
    showMessage('Reconnecting (' + attempt + ')');
    player.load({ url: film.url, startMs: film.isLive ? undefined : positionMs });
  },
  onWaitingForNetwork: function () { showMessage('No network. Playback continues when it is back.'); },
  onFatal: function (info) { showErrorPage(info.category); } // network, unsupported, drm, decode, unknown
});

// Connect it to either player.
var playerEvents = {
  onError: recovery.handleError,
  onState: function (state) {
    if (state === 'playing') { hideMessage(); recovery.playbackStarted(); }
  }
};

monitor.start();
function leavePlayer() { recovery.cancel(); player.stop(); }
```

## Explanation

- Errors are sorted first. A format that is not supported will never work, so it is not retried.
- Waiting times grow: about 1, 2, 4 and 8 seconds. This protects your servers when thousands of TVs lose the stream at once.
- Without a network no attempt is counted. Playback continues when the connection is back.
- The counter starts again only after a period of stable playback. Otherwise a broken stream would be retried forever.
- Live streams start at the live edge, not at the old position.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | Error codes `PLAYER_ERROR_*` from AVPlay |
| LG webOS TV | `MediaError` codes 1 to 4 |
| Network state | Samsung needs the privilege `network.public`; LG needs `webOSTV.js` |

## Common mistakes

- Retrying at once and without a limit.
- Losing the position, because `getCurrentTime()` is read after `close()`.
- Retrying after the user has left the page. Call `recovery.cancel()`.
- Using an expired signed address again. Ask the backend for a new one.

## Testing

1. Remove the network cable for 10 seconds, then for 5 minutes.
2. Block the CDN in the router and leave the internet connection on.
3. Use an address that returns 404: an error page must appear, without retries.
4. Press Back while it waits: nothing may start later.

## Verification status

Modules: unit tests with a simulated clock and network. Error codes: compared with the documentation. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/checking-network-status.html
- https://webostv.developer.lge.com/develop/references/connection-manager
