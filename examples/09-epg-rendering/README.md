# Programme guide (EPG)

Modules: [epg-grid.js](../../skills/tv-performance/assets/epg-grid.js), [virtual-list.js](../../skills/tv-performance/assets/virtual-list.js)

## Problem

300 channels with seven days of programmes need minutes to draw, or the app closes. After a long film, the arrow keys jump to another time.

## Implementation

```js
var HOUR = 3600000;
var epg = TVSkills.epg;
var view = { windowStart: startOfHalfHour(Date.now()), pxPerMinute: 8 };
view.windowEnd = view.windowStart + 3 * HOUR;

var cursor = epg.createCursor({ rows: programmesOf, rowCount: channels.length, time: Date.now() });

// Only the visible channels exist in the DOM, and in each of them only the visible hours.
var list = TVSkills.createVirtualList({
  track: document.getElementById('channels'), axis: 'y',
  count: channels.length, itemSize: 90, visible: 8, buffer: 1,
  render: function (node, index) {
    if (!node.draw) { node.draw = epg.createRowRenderer({ rowNode: node, renderCell: fillCell }); }
    node.draw(epg.layoutRow(programmesOf(index), view));
  }
});

function onArrow(direction) {
  if (!cursor.move(direction)) { return; }
  var target = cursor.current();                        // { row, time, programme }
  if (target.programme) {
    var start = epg.windowFor(target.programme, view.windowStart, { windowMs: 3 * HOUR, stepMs: HOUR / 2 });
    if (start !== view.windowStart) {
      view.windowStart = start;
      view.windowEnd = start + 3 * HOUR;
      list.setCount(channels.length);                   // draw the visible rows again
    }
  }
  list.show(target.row);
}

function programmesOf(index) { return guide[channels[index].id] || []; } // sorted by start
function fillCell(node, cell) { node.textContent = cell.programme.title; }
```

## Explanation

- 300 channels with 40 programmes a day for 7 days are 84,000 cells. This version keeps fewer than 150 in the DOM.
- The focus is a channel and a point in time. Up and down keep the time, so the column stays the same after a long programme.
- The programme for a time is found by binary search.
- The time window moves in steps of 30 minutes, not with every key.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later |
| LG webOS TV | 1.x and later |
| Data | Times in milliseconds (UTC), sorted, without overlaps |

## Common mistakes

- Virtualizing only the channels and drawing all seven days.
- Measuring cells with `getBoundingClientRect()` on every key.
- Local time in the data. A day with a clock change has 23 or 25 hours.
- One timer for each cell to show the progress. One for the whole guide is enough.

## Testing

1. Create 500 channels with random programmes. Count the nodes while you scroll.
2. Hold the down key from the first to the last channel.
3. Move down through a programme of three hours and up again: same column.
4. Channel without data, gap in the data, midnight, change to summer time.
5. Measure on the oldest TV: [profiling.md](../../skills/tv-performance/references/profiling.md).

## Verification status

Modules: unit tests, and a guide with 500 channels and 7 days in desktop Chromium, including the number of nodes. Speed was not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html
- https://developer.samsung.com/smarttv/develop/guides/application-performance-improvement/application-performance-improvement.html
