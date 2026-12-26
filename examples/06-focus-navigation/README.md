# Focus navigation

Module: [focus-manager.js](../../skills/remote-focus/assets/focus-manager.js)

## Problem

Arrows jump to unexpected elements, the focus is lost after a dialog, or it disappears when the list is updated.

## Implementation

```html
<div data-focus-section="menu">
  <button data-focusable data-focus-key="menu-home" tabindex="-1">Home</button>
  <button data-focusable data-focus-key="menu-search" tabindex="-1">Search</button>
</div>
<div data-focus-section="row-new">
  <div data-focusable data-focus-key="film-1" tabindex="-1" role="button" aria-label="First film">...</div>
  <div data-focusable data-focus-key="film-2" tabindex="-1" role="button" aria-label="Second film">...</div>
</div>
<div id="dialog" role="dialog" aria-modal="true" style="display:none">
  <button data-focusable data-focus-key="dialog-ok" tabindex="-1">OK</button>
</div>
```

```js
var focus = TVSkills.createFocusManager({ root: document.body, onFocus: scrollIntoRow });
focus.focusFirst();

function onArrow(direction) {                 // 'left' | 'right' | 'up' | 'down'
  if (!focus.move(direction)) { atTheEdge(direction); }
}

function openDialog() {
  var dialog = document.getElementById('dialog');
  dialog.style.display = 'block';
  var release = focus.trap(dialog);           // arrows stay inside
  return function close() {
    dialog.style.display = 'none';
    release();                                // focus returns to where it was
  };
}

function updateRow(films) {
  renderRow(films);
  focus.refresh();                            // finds the same data-focus-key again
}
```

## Explanation

- The next element is the nearest one in the pressed direction. Elements in the same line win over closer ones that are diagonal.
- Each section remembers its last element. Going down into a row returns to the card that was used there.
- `data-focus-key` identifies the content, not the DOM node. So the focus survives a new rendering.
- It is real DOM focus. Screen readers follow it, and `:focus` works in CSS.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later |
| LG webOS TV | 1.x and later, also together with the pointer |
| React and others | Works when `refresh()` runs after rendering. Do not combine it with a second focus library |

## Common mistakes

- An empty page area without a focusable element: the user cannot leave it.
- Hiding the focused element without moving the focus first.
- `outline: none` without another clear focus style.
- Using it for a guide with thousands of cells. Navigate by index there: [example 9](../09-epg-rendering/README.md).

## Testing

1. Reach every element with the arrows only, forwards and back.
2. Open and close each dialog. The focus must return.
3. Hold an arrow for five seconds at the end of a row.
4. Update the list while a card is focused.

## Verification status

Module: unit tests for the geometry, and tests with real layout in desktop Chromium. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/accessibility.html
- https://webostv.developer.lge.com/develop/guides/magic-remote
