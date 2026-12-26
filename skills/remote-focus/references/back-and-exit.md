# Back and Exit

Last verified: 2026-12-26.

## What each platform requires

| Situation | Samsung | LG |
|---|---|---|
| Back on a detail page | previous page | previous page |
| Back on the home screen | **your own** confirmation popup; "Yes" calls `exit()` | webOS TV 6.0+: exit popup. Up to 5.0: Home launcher. `webOS.platformBack()` does both |
| Exit key, or long press on Back | the TV closes the app at once. Do not register it, do not show a popup | long press goes to Home; the app is not asked |
| Closing from code | `tizen.application.getCurrentApplication().exit()` | `window.close()` |
| Extra "Close app" button (X) | not needed | not allowed |

> LG's documents disagree for webOS TV 23-25: the self-checklist says Back on the entry page must show the
> Home screen, the Back button guide describes an exit popup from 6.0. `webOS.platformBack()` leaves the
> choice to the TV, so it is the safest option. Avoid a custom exit popup on LG.

## One stack for all layers

```js
function openPlayer() {
  var removeBack = back.push(function () {
    if (overlay.isVisible()) { overlay.hide(); return; } // first Back hides the controls
    closePlayer();
  });
  function closePlayer() { removeBack(); player.stop(); showDetails(); }
}
```

- Every layer that opens pushes a handler and removes it when it closes for **any** reason. A forgotten
  handler is the usual cause of "Back does nothing the first time".
- A handler that returns `false` passes the event to the layer below.

## LG: choose one mechanism

**A. Key event (single-page apps).** In `appinfo.json`:

```json
{ "disableBackHistoryAPI": true }
```

The app receives keydown 461 and must handle every level, including the entry page with
`webOS.platformBack()` from webOSTV.js.

**B. History API (default).** Call `history.pushState()` for each page or dialog and react to `popstate`.
When the history is empty, webOS takes over. If a router already does this, keep it and do not handle
461 as well, or each press goes back twice.

## Samsung: exit popup

- Build it from HTML. There is no system dialog.
- Focus "No" or "Cancel" first. Back closes the popup.
- Stop playback and close the player before calling `exit()`.
- To send the app to the background instead of closing it, use `getCurrentApplication().hide()`. It does not
  replace the required exit popup.

## Sources

- https://developer.samsung.com/smarttv/develop/guides/fundamentals/terminating-applications.html
- https://developer.samsung.com/smarttv/develop/faq/user-interaction.html
- https://webostv.developer.lge.com/develop/guides/back-button
- https://webostv.developer.lge.com/distribute/app-self-checklist
- https://webostv.developer.lge.com/develop/references/webostvjs-webos
