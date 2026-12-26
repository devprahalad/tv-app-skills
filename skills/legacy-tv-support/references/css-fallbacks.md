# CSS on old TVs

Last verified: 2026-12-26. The Samsung column comes from Samsung's web engine table. The Chromium column is the version in which the feature became usable; compare it
with the engine table in [../SKILL.md](../SKILL.md) for LG.

| Feature | Samsung from | Chromium | LG from | Fallback |
|---|---|---|---|---|
| Unprefixed flexbox | Tizen 3.0 | 29 | webOS TV 3.0 | add `-webkit-` prefixes with Autoprefixer |
| `calc()` | Tizen 3.0 | 26 | webOS TV 3.0 (older: test it) | fixed pixels: the canvas is always 1920 x 1080 |
| `object-fit` | Tizen 3.0 | 32 | webOS TV 3.0 | background image with `background-size: cover` |
| Custom properties | Tizen 4.0 | 49 | webOS TV 4.0 | write the value first, or replace variables at build time |
| Grid | Tizen 4.0 | 57 | webOS TV 5.0 | flexbox or absolute positions |
| `position: sticky` | Tizen 4.0 | 56 | webOS TV 5.0 | move the header with your own scroll code |
| `gap` in grid | Tizen 5.0 (`grid-gap` from 4.0) | 66 | webOS TV 5.0 | `grid-gap` |
| `gap` in **flexbox** | Tizen 6.5 | 84 | webOS TV 22 | margins, see below |
| `backdrop-filter` | Tizen 6.0 | 76 | webOS TV 6.0 | solid colour. It is slow on every TV |
| `clamp()`, `min()`, `max()` | Tizen 6.5 | 79 | webOS TV 6.0 | fixed values |
| `aspect-ratio` | Tizen 7.0 | 88 | webOS TV 23 | set width and height |
| `:focus-visible`, `:is()`, `:where()` | Tizen 7.0 | 88 | webOS TV 23 | `:focus`; write the selectors out |
| `:has()`, container queries, `@layer` | Tizen 8.0 | 105 | webOS TV 24 | a class set by script |

One unknown selector in a list makes the **whole rule** invalid: in `.card:focus, .card:focus-visible { }` old engines ignore both. Write two rules.

## Flexbox gap

`@supports (gap: 1px)` cannot detect it, because grid gap makes the test true. Use margins everywhere:

```css
.row { display: -webkit-flex; display: flex; }
.row > * { margin-right: 24px; }
.row > *:last-child { margin-right: 0; }
```

If you want to keep `gap` on new TVs, measure once at start-up with `supportsFlexGap(document)` from
[../assets/capabilities.js](../assets/capabilities.js):

```css
.row { gap: 24px; }
.no-flex-gap .row > * { margin-right: 24px; }
```

## Custom properties

```css
.button { background: #e50914; background: var(--accent, #e50914); }
```

Old engines drop the second line. In a build, `postcss-custom-properties` writes the first line for you. Themes changed at runtime need a class per theme.

## Prefixes

webOS TV 1.x and 2.x and Tizen 2.x need `-webkit-` for transforms, transitions, animations and flexbox. Put the prefixed line first. For styles set from script, set
`style.webkitTransform` as well as `style.transform`.

Autoprefixer does this when browserslist contains the old targets: `"browserslist": ["chrome 38", "safari 7"]`.

## Cheap effects for weak TVs

| Expensive | Cheaper |
|---|---|
| `filter: blur()`, `backdrop-filter` | an image blurred on the server |
| large `box-shadow` on a moving element | outline, border or a PNG |
| animating `width`, `left`, `top` | `transform` and `opacity` |
| many semi-transparent layers | one gradient image |

```css
.tier-legacy .card { transition: none; }
.tier-legacy .hero { background-image: none; }
```

## Fonts and units

- Emoji and some scripts are missing on old TVs. Ship a font subset for the languages you support.
- `vw` and `vh` work, but pixels are simpler: the app canvas has a fixed size.

## Sources

- https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
- https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
- https://webostv.developer.lge.com/develop/guides/backward-compatibility
- https://developer.mozilla.org/en-US/docs/Web/CSS/gap
