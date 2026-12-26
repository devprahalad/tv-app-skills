---
name: tv-performance
description: Use when a Samsung Tizen TV or LG webOS TV web app is slow, stutters, leaks memory, crashes or is closed after long use - slow start or launch time over 10 seconds, laggy focus movement, long rails, grids or channel lists, EPG or programme guide rendering, too many DOM nodes, large images, animations, memory growth when opening and closing pages, or measuring performance on a real TV.
license: MIT
compatibility: Samsung Tizen TV 2.3-10.0 and LG webOS TV 1.x-26 web apps. Code is ES5 and has no dependencies.
metadata:
  author: Prahalad Singh Ranawat
  version: "1.0.0"
  last-verified: "2026-12-26"
---

# TV performance

A TV has a slow processor and little memory, shared with everything else that runs on it. Three things decide how an app feels: how many DOM nodes exist, how many
decoded pixels are in memory, and how much work one key press causes.

## Numbers to work with

| Number | Source |
|---|---|
| Samsung requires the first page **within 10 seconds** of the click on the icon. 5 seconds is the target. | [Samsung mandatory features][s-mand] |
| A decoded image needs **width x height x 4 bytes**: 1920 x 1080 = 8.3 MB, 3840 x 2160 = 33 MB. The size of the JPEG file does not matter. | [Samsung memory guide][s-mem] |
| `JSON.parse` of 200 KB needs several times that amount while it runs. | [Samsung memory guide][s-mem] |
| More than about 100 items in a list: virtualize. | [Samsung memory guide][s-mem] |
| One frame at 60 Hz: 16 ms. One key press should be visible within 100 ms. | general guideline |
| A remote sends about 5 to 15 repeats per second while a key is held. Measure it on your TV. | general guideline |

Desktop Chrome with CPU throttling finds large problems. It does not show how fast a TV is. Only a TV of the oldest supported year does.

## Find the cause first

| Symptom | Look at |
|---|---|
| Slow only at start | [references/startup-and-network.md](references/startup-and-network.md): script size, request chain, first screen |
| Focus lags in lists or in the guide | [references/lists-and-epg.md](references/lists-and-epg.md): node count, layout reads on key press |
| Gets slower the longer it runs, then closes | [references/memory.md](references/memory.md): listeners, timers, images, players that stay alive |
| Stutters only while images appear | image size, number of parallel downloads |
| Stutters only in animations | animated properties, blur and shadow, number of layers |
| Slow only while a video plays | work in the time update callback, layers above the video |

Measure before and after each change. How to measure on a TV: [references/profiling.md](references/profiling.md).

## Use the tested modules

Copy these files from this skill's `assets/` folder into the app instead of writing new versions.

| File | What it does |
|---|---|
| [assets/virtual-list.js](assets/virtual-list.js) | Rail or list of any length with a constant number of nodes |
| [assets/epg-grid.js](assets/epg-grid.js) | Programme guide: layout per time window, focus by channel and time, node reuse |
| [assets/image-loader.js](assets/image-loader.js) | Limits parallel downloads, newest first, frees images that left the screen |
| [assets/cleanup-scope.js](assets/cleanup-scope.js) | Removes all listeners, timers and requests of a page with one call |

```js
var page = TVSkills.createScope();
var images = TVSkills.createImageLoader({ maxConcurrent: 4 });
var list = TVSkills.createVirtualList({
  track: document.getElementById('track'), count: films.length, itemSize: 300, visible: 6, buffer: 2,
  render: function (node, index) {
    if (!node.firstChild) { node.appendChild(document.createElement('img')); node.className = 'card'; node.tabIndex = -1; }
    images.load(node.firstChild, films[index].poster300);
  },
  release: function (node) { images.unload(node.firstChild); }
});
var focused = 0;
page.add(list.destroy);
page.on(document, 'keydown', function (event) {
  if (event.keyCode !== 39 && event.keyCode !== 37) { return; }
  focused = Math.max(0, Math.min(films.length - 1, focused + (event.keyCode === 39 ? 1 : -1)));
  list.focus(focused); // not node.focus(): the browser would scroll the viewport during the transition
});
// when the page closes
page.dispose();
```

## Rules

| ID | Rule |
|---|---|
| TVS-PF-001 | Lists over about 100 items are virtualized. A programme guide is virtualized in **both** directions: channels and time. |
| TVS-PF-002 | A key press changes focus and one transform. It does not measure all elements and does not render the page again. |
| TVS-PF-003 | Read layout (`getBoundingClientRect`, `offsetWidth`) before you write styles, never in turns. |
| TVS-PF-004 | Images are requested in display size and released when they are far off screen. |
| TVS-PF-005 | Every page removes its listeners, timers, requests and players when it closes. |
| TVS-PF-006 | Animate only `transform` and `opacity`. One moving layer per rail, not one per card. |
| TVS-PF-007 | Create the video element or player once and reuse it. |
| TVS-PF-008 | Show a first screen before the data arrives. Load everything else afterwards. |
| TVS-PF-009 | Caches have a limit. |
| TVS-PF-010 | Every performance claim names the TV model it was measured on. |

## References

- [references/memory.md](references/memory.md) - images, leaks, caches, players, background
- [references/lists-and-epg.md](references/lists-and-epg.md) - rails, grids, programme guide, focus while scrolling
- [references/startup-and-network.md](references/startup-and-network.md) - launch time, requests, caching
- [references/profiling.md](references/profiling.md) - tools on Samsung and LG, what they cannot show, a leak test

[s-mand]: https://developer.samsung.com/smarttv/develop/development-checklist/mandatory-features.html
[s-mem]: https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html
