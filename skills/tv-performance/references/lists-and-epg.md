# Lists, grids and the programme guide

Last verified: 2026-12-26.

## Rails

A home page with 20 rails of 50 cards has 1000 cards and several thousand nodes. The user sees about 12 of them.

- Give each rail a virtual list with the visible cards and two more on each side.
- Do the same for the rails: keep the visible ones and one above and below.
- Recycle nodes. Creating and destroying them on each step causes garbage collection pauses.
- Move the track with one `translate3d`. Position the cards inside with `left`.
- Fixed card sizes. Then no layout has to be measured at all.

```css
.viewport { overflow: hidden; width: 1800px; height: 450px; }
.track { position: relative; height: 100%; transition: transform 200ms ease-out; }
.card { position: absolute; top: 0; width: 280px; height: 420px; }
```

**`element.focus()` scrolls too.** While the transition runs, the new card is still outside of the viewport, so the browser changes `scrollLeft` of the `overflow: hidden`
parent, and the rail stays shifted. `list.focus(index)` and the focus manager put the scroll position back. `{ preventScroll: true }` needs Chromium 64.

When the user holds a key, switch the transition off until the key is released. Otherwise the animations run after the focus.

```js
document.addEventListener('keydown', function (event) { if (event.repeat) { track.style.transition = 'none'; } }, false);
document.addEventListener('keyup', function () { track.style.transition = ''; }, false);
```

## Grids

Treat a grid as a vertical list of rows. `index = row * columns + column`. Left at column 0 and right at the last column are edges, also when more items follow.

## What one key press may cost

| Cheap | Expensive |
|---|---|
| `focus()` on a known node | `querySelectorAll` and `getBoundingClientRect` on every card |
| changing one `transform` | `scrollIntoView`, changing `scrollLeft` with smooth scrolling |
| CSS `:focus` | a state change that renders the whole page |
| loading details after the user stops for 300 ms | a request and a new background image for every card passed |

Reading layout after writing styles forces the browser to calculate layout at once. In a loop this is the most common reason for lag:

```js
// slow: write, read, write, read
cards.forEach(function (card) { card.style.width = card.parentNode.offsetWidth + 'px'; });
// fast: read once, then write
var width = parent.offsetWidth;
cards.forEach(function (card) { card.style.width = width + 'px'; });
```

## Programme guide

300 channels with 7 days of 40 programmes each are 84,000 cells. A screen shows about 8 channels and 3 hours, so 30 to 50 cells.

[../assets/epg-grid.js](../assets/epg-grid.js) contains the parts that are hard to get right:

```js
var epg = TVSkills.epg;
var view = { windowStart: startOfHalfHour(now), windowEnd: startOfHalfHour(now) + 3 * 3600000, pxPerMinute: 8 };
var cursor = epg.createCursor({ rows: programmesOf, rowCount: channels.length, time: now });

var rows = TVSkills.createVirtualList({
  track: channelTrack, count: channels.length, itemSize: 90, visible: 8, buffer: 1, axis: 'y',
  render: function (node, index) {
    if (!node.draw) { node.draw = epg.createRowRenderer({ rowNode: node, renderCell: fillCell }); }
    node.draw(epg.layoutRow(programmesOf(index), view));
  }
});

function onArrow(direction) {
  if (!cursor.move(direction)) { return; }
  var target = cursor.current();
  if (target.programme) {
    var start = epg.windowFor(target.programme, view.windowStart, { windowMs: 3 * 3600000, stepMs: 1800000 });
    if (start !== view.windowStart) {
      view.windowStart = start;
      view.windowEnd = start + 3 * 3600000;
      rows.setCount(channels.length); // draws the visible rows for the new time
    }
  }
  rows.show(target.row);
  markFocused(target);
}

function fillCell(node, cell) {
  node.className = 'programme' + (cell.startsBefore ? ' starts-before' : '');
  node.textContent = cell.programme.title;
}
```

Design decisions behind it:

- **Focus is a channel and a point in time.** Up and down keep the time, so a long film does not lose the column.
- **Binary search** finds the programme at a time in a sorted list. No loop over the whole day.
- **The time window moves in steps** of 30 minutes. Continuous scrolling would draw all rows for each key.
- **Titles of programmes that began earlier** start at the left edge of the window, so they stay readable.
- **Channels without data** can be focused. Draw a "No information" cell.

Data:

- Store times as UTC milliseconds. Convert only for display. Days with a clock change have 23 or 25 hours.
- Load the visible channels and hours first, neighbours afterwards, about 20 channels per request.
- Overlaps and gaps occur in real data. Sort by start, cut overlaps when loading.
- Move the "now" line with one timer per minute, not with the clock of each cell.

## Search results and changing lists

- Wait about 300 ms after the last letter. Abort the previous request.
- Append new pages at the end. Never replace the focused node.
- Start loading the next page when the focus is one screen before the end.

## Sources

- https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html
- https://developer.samsung.com/smarttv/develop/guides/application-performance-improvement/launch-time-optimization.html
- https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing
