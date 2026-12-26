# Accessibility on TV

Last verified: 2026-12-26. This page is technical guidance, not legal advice.

## Screen readers read the focused element

| | Samsung Voice Guide | LG Audio Guidance |
|---|---|---|
| Turn on | Settings, Accessibility, Voice Guide Settings | Settings, Accessibility, Audio Guidance |
| Works when | an element has real DOM focus | an element has real DOM focus |
| App switch | none | `"accessibility": { "supportsAudioGuidance": true }` in `appinfo.json` |
| Versions | not all models | webOS TV 3.0+, incomplete on 3.x |

Consequences:

- A `.focused` CSS class without `.focus()` is silent. This is the most common failure.
- Samsung requires focus on an element at launch: set `autofocus` or call `.focus()` when the first page
  is ready. Otherwise Voice Guide behaves unpredictably.
- Elements with `display: none` are not read.

```html
<div class="card" tabindex="-1" role="button" aria-label="The Harbour, film, 1 hour 42 minutes, 4 of 20">
  <img src="poster.jpg" alt="">
</div>
```

- Write the label the way a person would say it. Add the position ("4 of 20") in long rows.
- Dialogs: `role="dialog"`, `aria-modal="true"` and `aria-labelledby`. Move focus inside.
- Announce changes without a focus move ("3 results", "Buffering") in a `role="status"` element. Support varies
  between years, so test it on your oldest target TV.
- Older engines do not follow the ARIA specification completely. Prefer `aria-label` on the focused element
  over deep nesting.

## Seen from three metres

- Text of at least 20 px in a 1920 x 1080 app is LG's minimum recommendation. Around 28 px is comfortable.
- Contrast of at least 4.5:1 for text ([WCAG 2.2, 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum)).
- The focus style must not depend on colour alone. Combine an outline with scale or brightness.
- Keep important content away from the edge: LG asks for 20 px.

## Captions and audio description

- Captions must stay available after a seek, an audio change and a return from the background.
- Remember the user's caption and audio choice.
- Mark audio description tracks in the menu, not only as "English 2".

## Rules to check before release

| Region | What Samsung asks for |
|---|---|
| United States | Meet the FCC accessibility rules (CVAA). Captions and text-to-speech must be supported. |
| European Union except Bulgaria | A Declaration of Conformity with the European Accessibility Act. |

See the store-checklist skill for the submission steps.

## Sources

- https://developer.samsung.com/smarttv/develop/guides/fundamentals/text-to-speech.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/accessibility.html
- https://webostv.developer.lge.com/develop/references/appinfo-json
- https://webostv.developer.lge.com/distribute/app-self-checklist
