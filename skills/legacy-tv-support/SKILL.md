---
name: legacy-tv-support
description: Use when a Samsung Tizen TV or LG webOS TV web app must run on older models (2014-2020) or fails only there - black screen after launch, SyntaxError, "is not defined", missing Promise or fetch, Vite, webpack, Babel or React build targets for TV, ES5, polyfills, core-js, flexbox, grid, gap or CSS variables not working, user agent or Tizen version detection, HTTPS or certificate errors on old TVs, or choosing which model years to support.
license: MIT
compatibility: Samsung Tizen TV 2.3-10.0 and LG webOS TV 1.x-26 web apps. Code is ES5 and has no dependencies.
metadata:
  author: Prahalad Singh Ranawat
  version: "1.0.0"
  last-verified: "2026-12-26"
---

# Legacy TV support

A TV keeps the browser engine it was sold with for most of its life, and people use a TV for eight to ten years. Build
for the oldest engine you support, detect features at runtime, and verify the final bundle with a parser.

## Facts that are easy to get wrong

| Fact | Source |
|---|---|
| Samsung **2015 and 2016** TVs (Tizen 2.3, 2.4) use an old **WebKit**, not Chromium. 2017 (Tizen 3.0) is Chromium 47, but its user agent says `AppleWebKit/538.1`. | [Samsung engines][s-eng] |
| LG 2016-2017 (webOS TV 3.x) is **Chromium 38**. LG 2018-2019 is Chromium 53. | [LG engines][l-eng] |
| `<script type="module">` needs Chromium 61. Older TVs skip it **without an error**: the screen stays black. | [MDN][mdn-mod] |
| Default Vite 8 output with `@vitejs/plugin-legacy` is **not ES5**: the minifier writes template literals. Vite 7 output was. Always check with a parser. | tested, see [build-setup](references/build-setup.md) |
| `node_modules` must be transpiled too. Most packages ship modern syntax. | tested |
| `Proxy` cannot be polyfilled. Vue 3, Valtio and Immer 10+ (Redux Toolkit 2) need it. MobX 6 works without it after `configure({ useProxies: 'never' })`. | [core-js][corejs], [MobX][mobx] |
| `@supports (gap: 1px)` is true on Chromium 66-83, where **flexbox** gap does not work. Flexbox gap needs Chromium 84: Tizen 6.5 (2022), webOS TV 22. | [MDN][mdn-gap] |
| Tizen 2.3 and 2.4 do not support unprefixed flexbox (`flex-direction`, `flex-grow`) or `calc()`. | [Samsung engines][s-eng] |
| Samsung TVs before 2017 do not support SNI. A CDN that needs SNI fails there. | [Samsung security FAQ][s-sec] |
| Samsung TVs from the 2023 line-up on receive OS upgrades. The model year does not tell you the engine. | [Samsung specifications][s-gen] |

## Engines

| Year | Samsung | Engine | LG | Engine |
|---|---|---|---|---|
| 2014 | - | - | webOS TV 1.x | WebKit 537.41 |
| 2015 | Tizen 2.3 | WebKit r152340 | webOS TV 2.x | WebKit 538.2 |
| 2016 | Tizen 2.4 | WebKit r152340 | webOS TV 3.0 | Chromium 38 |
| 2017 | Tizen 3.0 | Chromium 47 | webOS TV 3.5 | Chromium 38 |
| 2018 | Tizen 4.0 | Chromium 56 | webOS TV 4.0 | Chromium 53 |
| 2019 | Tizen 5.0 | Chromium 63 | webOS TV 4.5 | Chromium 53 |
| 2020 | Tizen 5.5 | Chromium 69 | webOS TV 5.0 | Chromium 68 |
| 2021 | Tizen 6.0 | Chromium 76 | webOS TV 6.0 | Chromium 79 |
| 2022 | Tizen 6.5 | Chromium 85 | webOS TV 22 | Chromium 87 |
| 2023 | Tizen 7.0 | Chromium 94 | webOS TV 23 | Chromium 94 |
| 2024 | Tizen 8.0 | Chromium 108 | webOS TV 24 | Chromium 108 |
| 2025 | Tizen 9.0 | Chromium 120 | webOS TV 25 | Chromium 120 |
| 2026 | Tizen 10.0 | Chromium 130 | webOS TV 26 | Chromium 132 |

## Black screen on an old TV

Work in this order. The first two steps solve most cases.

1. **Show the error on screen.** Put this first in `<head>`, in ES5:
   ```html
   <script>
   window.onerror = function (message, file, line) {
     var box = document.createElement('div');
     box.style.cssText = 'position:absolute;top:0;left:0;z-index:9999;background:#fff;color:#c00;font-size:24px';
     box.appendChild(document.createTextNode(message + ' ' + file + ':' + line));
     (document.body || document.documentElement).appendChild(box);
   };
   </script>
   ```
   Nothing appears and nothing runs? Then the scripts are ES modules, or the files do not load.
2. **Parse the shipped files as ES5:** `npx acorn@8 --ecma5 --silent dist/assets/*.js`. Any output is a syntax error on old TVs.
3. Look at `index.html` in the package: no `type="module"`, no `crossorigin`, relative paths only.
4. Missing API (`Promise is not defined`): load a polyfill before the bundle.
5. JavaScript runs but the page is empty: CSS. Look for grid, `gap`, variables and unprefixed flexbox in
   [references/css-fallbacks.md](references/css-fallbacks.md).
6. Requests fail: TLS and SNI in [references/runtime-detection.md](references/runtime-detection.md).

## Use the tested modules

Copy these files from this skill's `assets/` folder into the app.

| File | What it does |
|---|---|
| [assets/capabilities.js](assets/capabilities.js) | Detects features and CSS support, reads the engine from official user agents, sets a tier: `legacy`, `basic`, `modern` |
| [assets/polyfills.js](assets/polyfills.js) | Small set of ES2015 methods for hand-written ES5 apps. For bundled apps use core-js |
| [assets/http-client.js](assets/http-client.js) | XMLHttpRequest with timeout, retry, abort and token refresh. No `fetch`, no `Promise` |

```js
var caps = TVSkills.capabilities.detect(window);
document.documentElement.className += ' tier-' + caps.tier;
if (!TVSkills.capabilities.supportsFlexGap(document)) { document.documentElement.className += ' no-flex-gap'; }
```

## Which years to support

Each older year costs work for ever. Decide with numbers: your own analytics, then the store's model list. A sensible start for a new
app in 2026 is Tizen 4.0 (2018) and webOS TV 4.0 (2018), both without WebKit. Go older only with evidence of users, and buy a
used TV of the oldest year before you promise it.

## Rules

| ID | Rule |
|---|---|
| TVS-LG-001 | The shipped JavaScript parses as ES5 if any target is older than Tizen 4.0 or webOS TV 4.0. The check runs in CI. |
| TVS-LG-002 | Dependencies are transpiled too. |
| TVS-LG-003 | No `type="module"` in the packaged HTML. |
| TVS-LG-004 | Decide by feature, not by user agent or model year. Use the engine version only for documented bugs. |
| TVS-LG-005 | Polyfills load before any other script. |
| TVS-LG-006 | Every layout works without grid, flexbox gap and custom properties, or has a tested fallback. |
| TVS-LG-007 | Media events use `addEventListener` (webOS TV 1.x and 2.x). |
| TVS-LG-008 | Old TVs get a simpler interface, not a broken one: fewer rows, no blur, no parallax. |
| TVS-LG-009 | Test on a real TV of the oldest supported year. An emulator with a new engine proves nothing. |

## References

- [references/build-setup.md](references/build-setup.md) - tested Vite and React build, webpack notes, polyfills, CI check
- [references/css-fallbacks.md](references/css-fallbacks.md) - what works from which version, with replacements
- [references/runtime-detection.md](references/runtime-detection.md) - JavaScript and Web API table, user agents, TLS, storage

[s-eng]: https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
[s-gen]: https://developer.samsung.com/smarttv/develop/specifications/general-specifications.html
[s-sec]: https://developer.samsung.com/smarttv/develop/faq/security.html
[l-eng]: https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
[mdn-mod]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
[mdn-gap]: https://developer.mozilla.org/en-US/docs/Web/CSS/gap
[mobx]: https://mobx.js.org/configuration.html
[corejs]: https://github.com/zloirock/core-js#missing-polyfills
