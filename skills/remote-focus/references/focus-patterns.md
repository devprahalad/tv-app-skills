# Focus patterns

Last verified: 2026-12-26.

The code uses [../assets/focus-manager.js](../assets/focus-manager.js).

## Markup

```html
<div class="row" >
  <div class="card" tabindex="-1" data-focusable data-focus-section="continue" data-focus-key="movie-42">...</div>
  <div class="card" tabindex="-1" data-focusable data-focus-section="continue" data-focus-key="movie-43">...</div>
</div>
```

- `data-focus-section` groups elements that share a memory. Leaving a row and returning lands on the
  card the user left.
- `data-focus-key` identifies the content, not the DOM node. After a re-render the manager finds the new
  node with the same key.
- `tabindex="-1"` makes the element focusable from script and keeps it out of the Tab order.

```css
.card:focus { outline: 4px solid #fff; transform: scale(1.06); }
```

Do not remove the outline without a replacement that is visible from three metres. LG tests that every
selectable object shows a selection effect.

## Choosing the next element

1. **Known structure: use indexes.** In rows, grids, menus and guides you know the neighbour. Index
   arithmetic is instant and predictable.
2. **Unknown structure: use geometry.** For mixed pages, `focus.move('right')` compares rectangles. Left
   and right stay in the current row. Up and down pick the nearest row and then the closest column.

`focus.move()` returns `false` at an edge. Use it to decide what happens there:

```js
if (!focus.move('left')) { openSideMenu(); }
```

## Dialogs

```js
var releaseFocus = focus.trap(dialogElement); // arrows cannot leave the dialog
var removeBack = back.push(close);            // Back closes it
function close() {
  dialogElement.style.display = 'none';
  removeBack();
  releaseFocus();                             // focus returns to the opener
}
```

Hide the dialog before releasing focus. Always give a dialog at least one focusable element, otherwise
the user is locked in.

## Long rows and lists

Keep the focused index in your data. Scroll the row with a transform, then focus the node:

```js
function select(index) {
  list.show(index);                       // virtual-list.js in the tv-performance skill
  focus.focus(list.nodeAt(index));
}
```

`element.scrollIntoView()` is slow on old TVs and moves the whole page. Use a transform on the track.

## Channel list and programme guide

- Focus in a guide is a **channel plus a point in time**, not a DOM position. When the user moves down from
  20:15, stays inside a three-hour film and moves down again, focus must return to 20:15.
- Change channel only after a short pause (about 300-500 ms) while the user is holding Up or Down.
  Otherwise the player opens ten streams.
- Number entry: collect digits, show them, and tune after about 1.5 s or on OK.

The tested implementation is `epg-grid.js` in the tv-performance skill.

## Magic Remote pointer (LG)

```js
document.addEventListener('mouseover', function (event) {
  var target = event.target;
  while (target && target.getAttribute && !target.hasAttribute('data-focusable')) { target = target.parentNode; }
  if (target && target.getAttribute) { focus.focus(target); }
}, false);
```

- Pressing an arrow key hides the pointer. Continue from the hovered element, as above.
- The wheel scrolls. Listen to `wheel` on scrollable areas.
- LG recommends touch targets of at least 75 x 75 px in a 1920 x 1080 app.

Samsung shows a pointer only when a mouse is connected and the app supports it.

## React

The modules are plain JavaScript. Create them once and connect them in an effect:

```jsx
import { useEffect, useRef } from 'react';

export function Dialog({ focus, back, onClose, children }) {
  const element = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const releaseFocus = focus.trap(element.current);
    const removeBack = back.push(() => close.current());
    return () => { removeBack(); releaseFocus(); };
  }, [focus, back]);

  return <div ref={element} role="dialog" aria-modal="true">{children}</div>;
}
```

- Do not keep the focused element in React state at the top of the tree. Every key press would render the
  whole page. Let the DOM own focus and use `:focus` in CSS.
- Give cards stable `key` and `data-focus-key` values. An array index as `key` moves focus to other content
  when the list changes.
- Call `focus.refresh()` in an effect after data changes. It repairs focus if the focused node was removed.

## Sources

- https://webostv.developer.lge.com/develop/guides/magic-remote
- https://webostv.developer.lge.com/distribute/app-self-checklist
- https://developer.samsung.com/smarttv/develop/guides/user-interaction/mouse.html
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus
