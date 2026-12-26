---
name: remote-focus
description: Use when building or fixing remote-control navigation in a Samsung Tizen TV or LG webOS TV web app - D-pad keydown handling, key codes (Back 10009 / 461), tvinputdevice registerKey, Exit key, focus lost or stuck, spatial navigation, modal focus trap, focus restoration, on-screen keyboard and login forms, channel lists, EPG navigation, Magic Remote pointer, or screen reader focus on a TV.
license: MIT
compatibility: Samsung Tizen TV 2.3-10.0 and LG webOS TV 1.x-26 web apps. Code is ES5 and has no dependencies.
metadata:
  author: Prahalad Singh Ranawat
  version: "1.0.0"
  last-verified: "2026-12-26"
---

# Remote control and focus

On a TV, focus is the cursor. Exactly one element is focused at every moment, the user can always
see which one, and every key press either moves focus, activates it, or goes back.

## Facts that are easy to get wrong

| Fact | Source |
|---|---|
| Samsung **Exit** must not be registered or intercepted, and no popup may appear on it. The "leave the app?" popup belongs on **Back at the home screen**. See [Asked for a popup on Exit?](#asked-for-a-popup-on-exit) | [Samsung FAQ, Q4][s-faq] |
| Back is `10009` on Samsung and `461` on LG. | [Samsung keys][s-keys], [LG keys][l-keys] |
| Only arrows, Enter and Back arrive on Samsung by default. All other keys need `tizen.tvinputdevice.registerKey(name)` and the privilege `http://tizen.org/privilege/tv.inputdevice`. | [Samsung keys][s-keys] |
| A registered key loses its system behaviour. Registering `VolumeUp` disables the volume control. | [Samsung FAQ][s-faq] |
| LG handles Back through `window.history` unless `appinfo.json` has `"disableBackHistoryAPI": true`. Only then does the app get keydown 461. | [LG Back button][l-back] |
| LG Magic Remote has no channel or play/pause keys an app can rely on. Every action needs an on-screen control. | [LG keys][l-keys] |
| Both TVs open the on-screen keyboard when an `<input>` gets focus. Moving D-pad focus through inputs opens it at every step. | [Samsung IME][s-ime], [LG keyboard][l-kb] |
| Samsung IME sends keydown `65376` (Done) and `65385` (Cancel). Never call `preventDefault()` on keydown for an input; it breaks the IME. | [Samsung IME][s-ime] |
| LG does not fire keydown for characters typed on its virtual keyboard. Listen to `input`. | [LG keyboard][l-kb] |

## Use the tested modules

Copy these files from this skill's `assets/` folder into the app instead of writing new versions.
Each file starts with its usage. All are ES5, have no dependencies and attach to `window.TVSkills`.

| File | What it does |
|---|---|
| [assets/tv-keys.js](assets/tv-keys.js) | Maps key codes to actions (`left`, `enter`, `back`, `playpause`, `red`), registers Samsung keys, refuses Exit |
| [assets/focus-manager.js](assets/focus-manager.js) | Spatial navigation, focus memory per row, modal trap, focus that survives re-rendering |
| [assets/back-handler.js](assets/back-handler.js) | Stack of Back handlers and the right behaviour at the home screen |
| [assets/login-form.js](assets/login-form.js) | Text fields and submit button with IME handling for both TVs |

```html
<script src="$WEBAPIS/webapis/webapis.js"></script> <!-- Samsung only -->
<script src="tv-keys.js"></script>
<script src="focus-manager.js"></script>
<script src="back-handler.js"></script>
```

```js
var platform = TVSkills.keys.detectPlatform(window);
var keys = TVSkills.keys.createKeyMap({ platform: platform, tizen: window.tizen });
var focus = TVSkills.createFocusManager({ root: document.body });
var back = TVSkills.createBackHandler({
  platform: platform,
  win: window,
  // Samsung needs its own popup. On LG leave this out: webOS.platformBack() does the right thing.
  onRootBack: platform === 'webos' ? null : showExitDialog
});

keys.register(['MediaPlayPause', 'MediaPlay', 'MediaPause', 'ColorF0Red']); // only keys you handle

document.addEventListener('keydown', function (event) {
  var action = keys.actionFor(event);
  if (action === 'back') { event.preventDefault(); back.handle(); return; }
  if (action === 'enter') {
    event.preventDefault(); // without this a <button> is clicked twice
    if (!event.repeat) { document.activeElement.click(); }
    return;
  }
  if (/^(left|right|up|down)$/.test(action)) { event.preventDefault(); focus.move(action); }
}, false);

function showExitDialog() {
  var dialog = document.getElementById('exit-dialog');
  dialog.style.display = 'block';
  var releaseFocus = focus.trap(dialog);
  var removeBack = back.push(close);
  function close() { dialog.style.display = 'none'; removeBack(); releaseFocus(); }
  document.getElementById('exit-no').onclick = close;
  document.getElementById('exit-yes').onclick = back.exit;
}

focus.focusFirst();
```

If the page has text fields, let the form handle its keys first and return without `preventDefault()`:
`if (form.handleAction(action)) { return; }`. See [references/text-input.md](references/text-input.md).

## Asked for a popup on Exit?

This is a common request, and Samsung rejects apps that do it. Deliver this instead:

1. The popup on **Back at the home screen**. On the Smart Remote it is the same button: a short press is Back, a long press is Exit.
2. Code without any Exit handling. No option such as `POPUP_ON_EXIT` either: one forgotten switch in a store build means a rejected app.
3. One sentence that explains the change, with the [link][s-faq].

## How to approach a task

1. Find the existing keydown listeners. There should be one on `document`. Several listeners are the
   usual reason for double moves.
2. Name the platform and model years. Use both Back codes unless the app ships on one platform only.
3. Decide who owns focus. If the project already uses a focus library (for example Norigin Spatial
   Navigation or LG's Enact Spotlight), fix it there. Two focus systems in one app fight each other.
4. Apply the rules below, then test by keyboard in a desktop browser. `tv-keys.js` maps Esc to Back.
5. Tell the user what still needs a TV: key codes per model, long press, the on-screen keyboard and
   the Magic Remote pointer.

## Rules

| ID | Rule |
|---|---|
| TVS-RF-001 | The code contains no `registerKey('Exit')` and no handler for 10182, also not behind a flag. |
| TVS-RF-002 | Handle both Back codes: 10009 and 461. On LG set `disableBackHistoryAPI` or use the history API, not both. |
| TVS-RF-003 | Back closes the newest layer first: keyboard, dialog, player overlay, page, then the root behaviour. |
| TVS-RF-004 | After a dialog closes or a page returns, focus goes back to the element that had it. |
| TVS-RF-005 | If the focused element disappears, move focus in the same update. Never leave it on `<body>`. |
| TVS-RF-006 | Use real DOM focus (`tabindex="-1"` and `.focus()`). Screen readers ignore a CSS class. |
| TVS-RF-007 | Register only the keys you handle, inside `try/catch`, from `getSupportedKeys()`. |
| TVS-RF-008 | Do not measure the DOM for every focusable element on each key repeat in large grids. Navigate by index. |
| TVS-RF-009 | Everything that works with arrows also works with the LG pointer: hover focuses, click activates. |
| TVS-RF-010 | While a text field is edited, all keys except Done, Cancel, Enter and Back belong to it: arrows for the caret, digits for the text. Channel numbers and shortcuts are off. |

## References

- [references/key-codes.md](references/key-codes.md) - all codes, registration, detecting keys, LG differences
- [references/focus-patterns.md](references/focus-patterns.md) - rows, memory, modals, lists, EPG, React, pointer
- [references/text-input.md](references/text-input.md) - on-screen keyboards, login and search forms
- [references/back-and-exit.md](references/back-and-exit.md) - Back at every level, exit rules, history API
- [references/accessibility.md](references/accessibility.md) - Voice Guide, Audio Guidance, ARIA, contrast
- [references/troubleshooting.md](references/troubleshooting.md) - symptom, cause, fix

[s-faq]: https://developer.samsung.com/smarttv/develop/faq/user-interaction.html
[s-keys]: https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
[s-ime]: https://developer.samsung.com/smarttv/develop/guides/user-interaction/keyboardime.html
[l-keys]: https://webostv.developer.lge.com/develop/guides/magic-remote
[l-back]: https://webostv.developer.lge.com/develop/guides/back-button
[l-kb]: https://webostv.developer.lge.com/develop/guides/virtual-keyboard
