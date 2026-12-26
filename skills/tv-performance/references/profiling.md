# Measuring on a TV

Last verified: 2026-12-26.

## Tools

| Tool | Platform | Shows | Does not show |
|---|---|---|---|
| Web Inspector through Tizen Studio or the VS Code extension | Samsung TV | console, DOM, network of the page, script timeline | AVPlay traffic, native memory |
| `ares-inspect --device <name> --app <id>` | LG TV | Chrome developer tools for the app | media pipeline |
| Resource Monitor | LG TV | CPU, memory, storage and network over time; app installed through Developer Mode | which function uses it |
| Beanviser | LG TV | CPU, memory and media information | single processes on webOS TV 1.x and 2.x |
| Desktop Chrome, CPU 6x slower | computer | leaks, layout thrashing, node count | real speed, decoder, graphics memory |

The developer tools on the TV are as old as its engine. Heap snapshots of a leak are easier to read in desktop Chrome. Most leaks are the same there.

## Measure without tools

This works on every TV and shows the numbers on the screen:

```js
var start = new Date().getTime();
function mark(name) {
  var line = document.createElement('div');
  line.textContent = name + ': ' + (new Date().getTime() - start) + ' ms';
  document.getElementById('debug').appendChild(line);
}
```

Response to keys:

```js
document.addEventListener('keydown', function () {
  var pressed = new Date().getTime();
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { log('key to frame: ' + (new Date().getTime() - pressed) + ' ms'); });
  });
}, true);
```

Node count: `document.getElementsByTagName('*').length`. Under 1500 is comfortable, over 5000 is a problem on older TVs. These are values from experience, not vendor limits.

Launch time: film the screen with a phone, count from the click to the first focusable page. This includes the part before your code runs.

## Leak test

1. Open the home page. Note the node count and, on LG, the memory in Resource Monitor.
2. Open and close the details page 30 times. Then the player 30 times.
3. Go back to the home page and wait a minute.
4. Node count and memory should be close to the start. A steady increase is a leak.
5. In desktop Chrome: take a heap snapshot before and after, and search for "Detached".

Repeat it as an overnight run before each release: a script sends key events, or a colleague's TV plays a list of films for eight hours.

## Report

Write down model, year, firmware, app version, network, number of runs and median. "Faster" without these cannot be checked by anybody.

## Sources

- https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/web-inspector.html
- https://developer.samsung.com/smarttv/develop/faq/application-testing.html
- https://webostv.developer.lge.com/develop/getting-started/app-debugging
- https://webostv.developer.lge.com/develop/tools/resource-monitor-introduction
- https://webostv.developer.lge.com/develop/tools/beanviser-introduction
