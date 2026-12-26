# LG webOS remote events

Modules: [tv-keys.js](../../skills/remote-focus/assets/tv-keys.js), [back-handler.js](../../skills/remote-focus/assets/back-handler.js)

## Problem

The app does not notice Back on an LG TV, or Back closes the app from every page. With the Magic Remote, hovering an element does not move the focus.

## Implementation

```js
var keys = TVSkills.keys.createKeyMap({ platform: 'webos' });
var back = TVSkills.createBackHandler({ platform: 'webos', win: window });

document.addEventListener('keydown', function (event) {
  if (keys.actionFor(event) === 'back') { event.preventDefault(); back.handle(); }
}, false);

// A page or dialog adds its own step and removes it when it closes.
function openDetails(film) {
  showDetails(film);
  var removeStep = back.push(function () { removeStep(); hideDetails(); });
}

// Pointer: hover moves the focus, so that arrows continue from there.
document.addEventListener('mouseover', function (event) {
  var node = event.target;
  while (node && node !== document) {
    if (node.hasAttribute('data-focusable')) { node.focus(); return; }
    node = node.parentNode;
  }
}, false);

// The TV hides the pointer after a few seconds or when an arrow is pressed.
document.addEventListener('cursorStateChange', function (event) {
  document.body.className = event.detail.visibility ? 'pointer-visible' : '';
}, false);
```

`appinfo.json` needs `"disableBackHistoryAPI": true`. Without it the TV uses `window.history`, and key 461 does not arrive.
On the first page the module calls `webOS.platformBack()`, so include LG's `webOSTV.js`.

## Explanation

- LG has two ways to handle Back: the history API or key 461. Choose one. This example uses the key.
- On the first page, `platformBack()` shows what LG expects for the version of the TV: the Home screen or a system dialog.
- The pointer sends normal mouse events. Moving the DOM focus on hover keeps one focus for pointer, arrows and screen reader.

## Platform compatibility

| Platform | Notes |
|---|---|
| LG webOS TV | 1.x to 26. `platformBack()` needs `webOSTV.js` |
| Samsung Tizen TV | Back is 10009. The same module handles it with `platform: 'tizen'` |

## Common mistakes

- Using the history API **and** key 461: Back goes two steps.
- Calling `window.close()` on the first page.
- Making the focus style depend on `:hover`: then two elements look focused.
- Forgetting the wheel. Lists should scroll with it.

## Testing

1. Desktop browser: `Esc` stands for Back. Hover with the mouse, then continue with the arrows.
2. webOS TV Simulator: Back on each page, and on the first page.
3. TV with a Magic Remote: switch between pointer and arrows several times.

## Verification status

Modules: unit tests. Hover and focus: tested in desktop Chromium. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://webostv.developer.lge.com/develop/guides/back-button
- https://webostv.developer.lge.com/develop/guides/magic-remote
- https://webostv.developer.lge.com/develop/references/webostvjs-introduction
