# Runtime detection and platform differences

Last verified: 2026-12-26.

## JavaScript and Web APIs on Samsung

From Samsung's web engine table. The table is careful: it says "No" for some features that the matching Chromium version already had, for example `Promise` on
Tizen 3.0. Treat it as the guaranteed minimum and test for the feature at runtime.

| Feature | Listed from |
|---|---|
| `Page Visibility`, `MutationObserver`, `WebSocket`, `IndexedDB`, Web Storage, MSE, EME | Tizen 2.3 |
| `TypedArray` | Tizen 2.4 |
| Arrow functions, `fetch`, Service Worker, WebP | Tizen 3.0 |
| `let`, `const`, classes, template literals, destructuring, `Promise`, `Map`, `Symbol`, `Object.assign` | Tizen 4.0 |
| `requestIdleCallback` | Tizen 4.0 |
| `Proxy`, `Reflect`, `IntersectionObserver` | Tizen 5.0 |
| ES modules | Tizen 5.5, partially |
| `ResizeObserver` | Tizen 6.5 |

LG publishes detailed charts only up to webOS TV 3.x. For later versions use the Chromium version and a browser compatibility table.

## Detect, do not guess

```js
if (typeof window.IntersectionObserver === 'function') { useObserver(); } else { useScrollPosition(); }
```

`capabilities.js` returns:

```js
{
  engine: { name: 'chromium', major: 47, tizen: '3.0' },
  features: { promise: true, proxy: false, fetch: true, mse: true, eme: true },
  css: { flex: 'standard', transform: 'standard', grid: 'none', customProperties: false },
  tier: 'legacy'
}
```

The values above are an example, not a measurement of a TV.

## User agents

```
Mozilla/5.0 (SMART-TV; LINUX; Tizen 3.0) AppleWebKit/538.1 (KHTML, like Gecko) Version/3.0 TV Safari/538.1
Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.5) AppleWebKit/537.36 (KHTML, like Gecko) 85.0.4183.93/6.5 TV Safari/537.36
Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Safari/537.36 WebAppManager
```

- Samsung writes the Chromium version without the word `Chrome`, and only from Tizen 5.5. Libraries that look for `Chrome/` treat the TV as Safari.
- LG writes `Web0S` with a **zero**.
- The user agent does not contain the model. Use the platform API:

```js
// Samsung: privilege http://developer.samsung.com/privilege/productinfo
var model = webapis.productinfo.getRealModel();
var firmware = webapis.productinfo.getFirmware();

// LG: needs webOSTV.js
webOS.deviceInfo(function (info) { log(info.modelName, info.version, info.sdkVersion); });
```

Use model and firmware for error reports, not for decisions.

## Network

| | Samsung | LG |
|---|---|---|
| TLS | 1.2 on all years | 1.2 on all; 1.3 from webOS TV 5.0 |
| SNI | from the 2017 models | not documented by version |
| Let's Encrypt (ISRG Root X1) | check on your oldest TV | from 5.0; on 3.x and 4.x after a firmware update |
| HTTP/2 | test it | from 5.0 |
| `fetch` | from Tizen 3.0 | from webOS TV 4.0 (Chromium 42) |
| Cookies in packaged apps | do not rely on them | not available (`file://`) |

- Server set-up for old TVs: TLS 1.2 with an RSA certificate from a root that existed before 2015, a complete chain, and HTTP/1.1 as an alternative.
- A page that is hosted on a server needs correct CORS headers for every API and CDN. A packaged app runs from `file://`, so its `Origin` header is not a normal web address. Check what your server receives from each platform.
- A wrong clock on the TV makes valid certificates fail. Show a message that mentions date and time.

[../assets/http-client.js](../assets/http-client.js) uses XMLHttpRequest, so it needs no polyfill.

## Storage

- `localStorage` works everywhere. Wrap reads and writes in `try/catch`: it can be full or damaged.
- Old TVs write to flash memory slowly. Save on important events, not on every progress update.
- Samsung deletes all app data when the user removes the app. That is a certification requirement, so do not fight it.

## Other old-TV behaviour

- webOS TV 1.x and 2.x: media handlers set as properties (`video.onended`) never run. Use `addEventListener`.
- `event.key` is unreliable. Use `keyCode`.
- `element.remove()`, `closest()`, `matches()` and `NodeList.forEach` are missing on the WebKit TVs.
- `addEventListener` options as an object are read as `true` (capture) by old engines. Pass `false`, or test for support.
- `Intl` data may be missing. Format times yourself or ship the data.

## Sources

- https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/retrieving-platform-information.html
- https://developer.samsung.com/smarttv/develop/faq/security.html
- https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
- https://webostv.developer.lge.com/develop/specifications/tls
- https://webostv.developer.lge.com/develop/references/tv-device-information
