# Memory cleanup

Modules: [cleanup-scope.js](../../skills/tv-performance/assets/cleanup-scope.js), [image-loader.js](../../skills/tv-performance/assets/image-loader.js)

## Problem

The app gets slower with every opened page, and after an hour the TV closes it.

## Implementation

```js
var images = TVSkills.createImageLoader({ maxConcurrent: 4 });

function openDetails(film) {
  var page = TVSkills.createScope();
  var root = document.getElementById('details');
  var poster = root.querySelector('.poster');

  page.on(document, 'keydown', onKey);
  page.setInterval(updateClock, 10000);

  images.load(poster, film.posterUrl);
  page.add(function () { images.unload(poster); });

  var request = http.request({ url: '/films/' + film.id }, page.guard(function (error, response) {
    if (!error) { drawDetails(root, response.data); }
  }));
  page.add(request.abort);

  return function close() {
    page.dispose();          // listeners, timer, request, image
    root.innerHTML = '';
  };
}
```

## Explanation

- Everything a page creates belongs to its scope. `dispose()` removes all of it in reverse order, also when one step fails.
- `guard()` wraps a callback. It does nothing after the page is closed.
- An image needs width x height x 4 bytes in memory, whatever the file size. `unload()` removes the source, so the TV can free it.
- At most four images are loaded in parallel, the newest first. So the visible cards come before those the user has already passed.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later |
| LG webOS TV | 1.x and later |
| React, Vue | Create the scope in `useEffect` or `onMounted` and dispose of it in the clean-up |

## Common mistakes

- `removeEventListener('keydown', onKey.bind(this))`: this is a new function, so nothing is removed.
- `display: none` for closed pages. Nodes and images stay in memory.
- Timers that start themselves again without checking whether the page is still open.
- A cache without a limit.

## Testing

1. Open and close the page 50 times. Compare `document.getElementsByTagName('*').length` before and after.
2. Desktop Chrome: two heap snapshots, search for "Detached".
3. LG: watch the memory in Resource Monitor. Samsung has no memory tool for TVs.
4. Close the page while it loads: no error, no late drawing.

## Verification status

Modules: unit tests, and image release in desktop Chromium. Memory use was not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html
- https://webostv.developer.lge.com/develop/tools/resource-monitor-introduction
