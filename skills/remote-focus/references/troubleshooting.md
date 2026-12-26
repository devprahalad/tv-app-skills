# Troubleshooting focus and keys

Last verified: 2026-12-26.

| Symptom | Likely cause | Fix |
|---|---|---|
| A media or colour key does nothing on Samsung | not registered, or privilege missing | `keys.register([...])` and `tv.inputdevice` in `config.xml` |
| `SecurityError` in `registerKey` | privilege missing | add `http://tizen.org/privilege/tv.inputdevice`, then package again |
| Back closes the app on LG | the history is empty and `disableBackHistoryAPI` is not set | set it to `true` and handle 461 |
| Back goes back twice | keydown 461 **and** `popstate` are both handled | choose one mechanism |
| Back does nothing once, then works | a closed layer left its handler on the stack | call the remover on every way out |
| Focus moves two steps per press | two keydown listeners, often after opening a page twice | one listener on `document`; remove page listeners when the page closes |
| OK activates twice | `.click()` plus the browser's own click on a `<button>` | `preventDefault()` on Enter |
| OK on page A also activates something on page B | key repeat while the button is held | ignore `event.repeat`, or accept Enter only after `keyup` |
| Focus vanishes after loading more items | the focused node was replaced | stable `data-focus-key`, then `focus.refresh()` |
| Focus vanishes after closing a dialog | focus was on a node that is now hidden | hide the dialog, then release the trap |
| The page jumps when focus moves | the browser scrolls the focused element into view | `overflow: hidden` on the page, scroll with transforms |
| The keyboard opens while navigating | arrows focus the `<input>` itself | box pattern in [text-input.md](text-input.md) |
| Typing is impossible on Samsung | `preventDefault()` on keydown for the input | return early while editing |
| Search does not react on LG | the code waits for keydown | use the `input` event |
| Voice Guide stays silent | CSS focus only, or no focus at launch | real DOM focus, `autofocus` on the first page |
| Works by key, not by Magic Remote | no `mouseover` and `click` handlers | see the pointer section in [focus-patterns.md](focus-patterns.md) |
| Navigation is slow in a large grid | every element is measured on each key | index-based navigation, fewer nodes (tv-performance skill) |

## Find out which code a key sends

```js
document.addEventListener('keydown', function (event) {
  document.getElementById('debug').textContent = 'keyCode ' + event.keyCode;
}, true);
```

Show it on screen: opening the inspector is slow, and some keys only exist on the real remote.
On Samsung, `JSON.stringify(tizen.tvinputdevice.getSupportedKeys())` lists all keys of the model.

## What to test on a TV

- [ ] Every page with arrows only, starting from launch
- [ ] Hold an arrow key for five seconds in the longest list
- [ ] Back from every page and dialog down to the home screen, then the root behaviour
- [ ] Samsung: Exit closes the app at once, also during playback
- [ ] LG: every page with the pointer only, then switch to arrows in the middle
- [ ] Sign in with the on-screen keyboard: Done, Cancel, Back while it is open
- [ ] Voice Guide or Audio Guidance on: launch, home, details, player

## Sources

- https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
- https://developer.samsung.com/smarttv/develop/faq/user-interaction.html
- https://webostv.developer.lge.com/develop/guides/magic-remote
- https://webostv.developer.lge.com/develop/guides/back-button
