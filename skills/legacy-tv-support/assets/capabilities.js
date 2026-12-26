/*
 * capabilities.js - runtime feature detection for TV web engines.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   var caps = TVSkills.capabilities.detect(window);
 *   if (!caps.features.promise) { loadScript('core-js.min.js', start); }
 *   document.documentElement.className += ' tier-' + caps.tier;   // legacy | basic | modern
 *
 * Use features to decide behaviour. Use engine only for logging and for documented bugs that
 * cannot be detected: Samsung TVs from the 2023 line-up on receive OS upgrades, so neither the
 * model year nor the version you tested tells you what a user has today.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.capabilities = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  // These Tizen versions do not state their Chromium version in the user agent, and Tizen 3.0
  // even reports AppleWebKit/538.1.
  //   https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
  var TIZEN_CHROMIUM = { '3.0': 47, '4.0': 56, '5.0': 63 };

  function parseEngine(userAgent) {
    var tizen = /Tizen (\d+\.\d+)/.exec(userAgent);
    var webkit = /AppleWebKit\/(\d+)/i.exec(userAgent);
    // Samsung omits "Chrome/": "(KHTML, like Gecko) 85.0.4183.93/6.5 TV Safari/537.36".
    var chromium = /Chrome\/(\d+)/.exec(userAgent) || /like Gecko\) (\d+)\.\d+\.\d+/.exec(userAgent);
    var version = tizen ? tizen[1] : null;
    if (chromium) { return { name: 'chromium', major: Number(chromium[1]), tizen: version }; }
    if (TIZEN_CHROMIUM[version]) { return { name: 'chromium', major: TIZEN_CHROMIUM[version], tizen: version }; }
    if (webkit) { return { name: 'webkit', major: Number(webkit[1]), tizen: version }; }
    return { name: 'unknown', major: 0, tizen: version };
  }

  function styleSupport(style, standard, prefixed) {
    if (standard in style) { return 'standard'; }
    return prefixed in style ? 'prefixed' : 'none';
  }

  function detect(win) {
    var nav = win.navigator;
    var style = win.document.createElement('div').style;
    var features = {
      promise: typeof win.Promise === 'function',
      proxy: typeof win.Proxy === 'function', // cannot be polyfilled; Vue 3 and MobX 6 need it
      fetch: typeof win.fetch === 'function',
      abortController: typeof win.AbortController === 'function',
      intersectionObserver: typeof win.IntersectionObserver === 'function',
      mse: !!(win.MediaSource || win.WebKitMediaSource),
      eme: typeof nav.requestMediaKeySystemAccess === 'function'
    };
    var css = {
      flex: styleSupport(style, 'flex', 'webkitFlex'),
      transform: styleSupport(style, 'transform', 'webkitTransform'),
      grid: styleSupport(style, 'gridTemplateColumns', 'webkitGridTemplateColumns'),
      customProperties: !!(win.CSS && win.CSS.supports && win.CSS.supports('--a', '0'))
    };
    var tier = 'basic';
    if (!features.promise || css.flex !== 'standard') { tier = 'legacy'; }
    if (features.promise && features.fetch && features.intersectionObserver &&
        css.flex === 'standard' && css.grid === 'standard' && css.customProperties) { tier = 'modern'; }
    return { engine: parseEngine(nav.userAgent || ''), features: features, css: css, tier: tier };
  }

  // CSS.supports('gap', '1px') is true as soon as grid gap works, years before flexbox gap does.
  // Measuring is the only reliable test. Call it after <body> exists.
  function supportsFlexGap(doc) {
    var box = doc.createElement('div');
    var height;
    box.style.cssText = 'position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px';
    box.appendChild(doc.createElement('div'));
    box.appendChild(doc.createElement('div'));
    doc.body.appendChild(box);
    height = box.scrollHeight;
    doc.body.removeChild(box);
    return height === 1;
  }

  return { parseEngine: parseEngine, detect: detect, supportsFlexGap: supportsFlexGap };
});
