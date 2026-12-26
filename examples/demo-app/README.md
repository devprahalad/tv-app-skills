# Demo app

A small TV app from the modules of this repository. Content is invented, posters are drawn by code.

| Page | Shows |
|---|---|
| Films | six rails with 60 films each and about 30 cards in the DOM, focus memory per rail |
| Details | Back returns to the same card |
| Player | AVPlay on Samsung, `<video>` on LG, position is remembered, retries, "Try again", suspend and restore |
| Guide | 300 channels, seven days, fewer than 150 programme cells in the DOM |
| Sign in | on-screen keyboard opens only on OK |

## Desktop browser

```bash
npm run build:demo
```

Open `dist/webos/index.html`. Arrows, Enter and Esc are the remote. The player uses Apple's public HLS test stream, so your browser must support HLS. For another stream, put this
before `js/data.js` in `index.html`:

```html
<script>window.DEMO_STREAM = { url: 'https://example.com/film.mp4', mimeType: 'video/mp4' };</script>
```

## LG TV

1. Download `webOSTV.js` from [LG](https://webostv.developer.lge.com/develop/references/webostvjs-introduction) and put it into `examples/demo-app/vendor/`. It is LG's file, so it is not
   in this repository.
2. Build and install. The TV needs the Developer Mode app.

```bash
npm run build:demo && ares-package dist/webos -o dist
```

```bash
ares-install --device mytv dist/com.example.tvappskills.demo_1.0.0_all.ipk
```

## Samsung TV

Needs Tizen Studio and your own certificate. See
[packaging-and-signing.md](../../skills/store-checklist/references/packaging-and-signing.md).

```bash
npm run build:demo && tizen package -t wgt -s MyProfile -- dist/tizen
```

## Status

Tested in desktop Chromium, with simulated Samsung APIs for the Tizen build. The webOS package was built with `ares-package`. **Not tested on a TV.** The Tizen package was not built.
