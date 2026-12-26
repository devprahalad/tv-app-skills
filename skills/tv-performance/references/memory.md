# Memory

Last verified: 2026-12-26.

There is no published memory limit per app that you can rely on. It depends on the model and on what else is running. When memory runs out, the
TV closes the app, often without a message. Users report this as "the app crashes".

## Where the memory goes

| Area | Typical cause | Action |
|---|---|---|
| Decoded images | posters larger than displayed, hidden hero images | correct size, release when off screen |
| Layers on the graphics chip | `will-change` or `translateZ(0)` on many elements | only on elements that really move |
| DOM | complete lists, hidden pages | virtualize, remove closed pages |
| JavaScript objects | complete API responses, caches without limit | keep only needed fields, limit |
| Media buffers | several players, players that were not closed | one player, release it |

## Images

- Ask the server for the displayed size: a 300 x 450 poster needs 0.5 MB decoded, the 2000 x 3000 original 24 MB.
- 40 visible and buffered posters of 300 x 450 need about 22 MB. One 4K background needs more than that.
- Release: `img.removeAttribute('src')`. `display: none` alone keeps the bitmap in memory.
- Remove a full-screen background while a film plays. Nobody sees it.
- No animated GIFs. WebP works on Samsung from Tizen 3.0 and saves download time, not memory.
- `loading="lazy"` does not exist on old engines. `image-loader.js` works everywhere.

## Leaks

An object stays in memory as long as anything refers to it. The usual ones in TV apps:

| Leak | Why | Fix |
|---|---|---|
| `document.addEventListener` in a page | `document` lives as long as the app | `scope.on(...)` and `scope.dispose()` |
| `setInterval` for a clock or progress bar | the timer keeps the page alive | `scope.setInterval` |
| late API answer | the callback refers to the closed page | `scope.guard(callback)`, abort the request |
| `bind(this)` in `removeEventListener` | `bind` creates a new function, nothing is removed | keep the function in a variable |
| arrays of detached nodes | the list keeps a reference | recycle nodes or clear the array |
| console output of large objects | the inspector keeps them | remove logs in release builds |

```js
function openDetails(id) {
  var page = TVSkills.createScope();
  var request = http.request({ url: '/films/' + id }, page.guard(render));
  page.add(request.abort);
  page.on(document, 'keydown', onKey);
  page.setInterval(updateClock, 10000);
  return page.dispose; // call it when the page closes
}
```

In React, return the clean-up from `useEffect`. In Vue, use `onBeforeUnmount`.

## Caches

Give each cache a limit and drop the oldest entry:

```js
function createCache(limit) {
  var order = [];
  var values = {};
  return {
    get: function (key) { return values[key]; },
    set: function (key, value) {
      if (!(key in values)) { order.push(key); }
      values[key] = value;
      if (order.length > limit) { delete values[order.shift()]; }
    }
  };
}
```

Store the programme guide per channel and day, and keep only the days around the visible one.

## In the background

When the app is hidden, release what you can create again: the player pipeline (LG), large images and caches. A smaller app is less likely to be closed
while it is hidden, so the user returns to the same place.

## Do not call the garbage collector

There is no such call. Setting local variables to `null` at the end of a function has no effect. Removing references from long-lived objects does.

## Sources

- https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html
- https://webostv.developer.lge.com/develop/tools/resource-monitor-introduction
- https://developer.chrome.com/docs/devtools/memory-problems
