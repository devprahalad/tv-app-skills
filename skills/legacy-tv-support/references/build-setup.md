# Building for old TVs

Last verified: 2026-12-26.

## Vite and React

This set-up was built and checked for this project: the output parses as ES5, and it starts from `file://` in desktop Chromium.
It has **not** been run on an old TV.

| Package | Version tested |
|---|---|
| vite | 8.4.6 |
| @vitejs/plugin-react | 6.4.0 |
| @vitejs/plugin-legacy | 8.2.7 |
| react, react-dom | 19.3.1 |
| @babel/core, @babel/cli, @babel/preset-env | 7.29 |

```bash
npm install --save-dev @vitejs/plugin-legacy terser acorn @babel/core@7 @babel/cli@7 @babel/preset-env@7
```

`vite.config.js`:

```js
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

// Packaged TV apps run from file://. Chromium refuses to load a "crossorigin" script from there.
const plainScripts = {
  name: 'tv-plain-scripts',
  enforce: 'post',
  transformIndexHtml: { order: 'post', handler: (html) => html.replace(/ crossorigin/g, '') },
};

export default {
  base: './', // relative paths for the package
  plugins: [
    react(),
    legacy({ targets: ['chrome 38', 'safari 7'], renderModernChunks: false }), // one bundle, no type="module"
    plainScripts,
  ],
};
```

`babel.tv.json`:

```json
{
  "presets": [["@babel/preset-env", { "targets": "chrome 38, safari 7", "modules": false }]],
  "sourceType": "script",
  "compact": true,
  "comments": false
}
```

`package.json`:

```json
{
  "scripts": {
    "build:tv": "vite build && babel dist/assets --out-dir dist/assets --config-file ./babel.tv.json && npm run check:es5",
    "check:es5": "acorn --ecma5 --silent dist/assets/*.js"
  }
}
```

### Why a second Babel step?

With Vite 8, `plugin-legacy` converts the code to ES5, but the default minifier then writes strings as template literals, and the polyfill file contains arrow
functions. Both are syntax errors on the oldest TVs. Observed results:

| Set-up | App file | Polyfill file |
|---|---|---|
| Vite 7.3 + plugin-legacy 7.2, defaults | ES5 | ES5 |
| Vite 8.4 + plugin-legacy 8.2, defaults | **not ES5** | **not ES5** |
| Vite 8.4, `build.minify: 'terser'` | ES5 | **not ES5** |
| Vite 8.4 + Babel as the last step | ES5 | ES5 |

Later versions can behave differently again. That is why `check:es5` is part of the build. If your oldest target is Tizen 4.0 or webOS TV 4.0 (Chromium 53
and later), you can leave out the Babel step and check with `acorn --ecma2015` instead.

`safari 7` stands for the WebKit of 2014-2016 TVs. It is an approximation: there is no exact browserslist name for these engines.

## webpack

```js
module.exports = {
  target: ['web', 'es5'], // webpack's own runtime code
  module: {
    rules: [{
      test: /\.m?js$/,
      // No exclude for node_modules: dependencies ship modern syntax too. core-js must stay out.
      exclude: /node_modules[\\/]core-js/,
      use: { loader: 'babel-loader', options: {
        sourceType: 'unambiguous',
        presets: [['@babel/preset-env', { targets: 'chrome 38, safari 7', useBuiltIns: 'usage', corejs: 3 }]],
      } },
    }],
  },
};
```

This configuration is illustrative: it follows the webpack and Babel documentation and was not built here. Finish with the same acorn check.

## Libraries

| Library | Old TVs |
|---|---|
| React | needs `Promise`, `Map`, `Set`, `Symbol` and `Object.assign`: polyfill them first. Works without `Proxy` |
| Vue 3, Valtio, Immer 10+, Redux Toolkit 2 | need `Proxy`: listed by Samsung from 2019 (Tizen 5.0), missing on webOS TV 3.x and older |
| MobX 6 | works without `Proxy` after `configure({ useProxies: 'never' })`, with some limits |
| Tailwind CSS 4 | needs modern CSS. Version 3 works better, without its `gap` and variable based utilities |
| CSS-in-JS | creates styles at runtime: slow on old TVs. Prefer a CSS file |
| Shaka Player, hls.js, dash.js | each release has its own minimum browser. Pin a version that you tested |

## Polyfills

- Bundled apps: [core-js](https://github.com/zloirock/core-js) through Babel or plugin-legacy.
- DOM APIs are not part of core-js. Add them one by one when you use them: `IntersectionObserver`, `ResizeObserver`, `AbortController`, `fetch`,
  `Element.closest`, `NodeList.forEach`.
- `Proxy` cannot be added later. Neither can new syntax: syntax is the job of the transpiler.
- Hand-written apps: [../assets/polyfills.js](../assets/polyfills.js).

## One bundle for all TVs

One ES5 bundle is the simplest choice, and everything you test is what every user gets. A second bundle for new TVs doubles the test work. Add it only when
measurements on a new TV show that start-up needs it.

## Sources

- https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
- https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
- https://vite.dev/guide/build.html
- https://github.com/vitejs/vite/tree/main/packages/plugin-legacy
- https://babeljs.io/docs/babel-preset-env
- https://webpack.js.org/configuration/target/
- https://github.com/zloirock/core-js
- https://github.com/acornjs/acorn/tree/master/acorn
- https://mobx.js.org/configuration.html
- https://immerjs.github.io/immer/installation
