# Instructions for agents

This repository contains skills for Samsung Tizen TV and LG webOS TV web apps.

## If you help with a TV app

Read the matching file before you change code. Open references only when the skill sends you there.

| Task | Read |
|---|---|
| Remote keys, focus, dialogs, Back, Exit, text input, accessibility | `skills/remote-focus/SKILL.md` |
| Video, AVPlay, DRM, subtitles, errors, background, network loss | `skills/playback-drm/SKILL.md` |
| Old TVs, black screen after start, ES5, build tools, CSS fallbacks, TLS | `skills/legacy-tv-support/SKILL.md` |
| Slow start, lag, lists, programme guide, images, memory | `skills/tv-performance/SKILL.md` |
| Manifest, package, certificate, store submission, rejected app | `skills/store-checklist/SKILL.md` |

Never claim that something works on a TV unless somebody tested it there. Say what needs a real TV.

## If you change this repository

- Skill content lives only in `skills/`. `.agents/skills` contains links.
- Browser code in `skills/*/assets`, `examples` and `templates` is ES5 and must not use newer APIs.
- Write a failing test before you change a module. Run `npm test` and, for layout or the demo, `npm run test:browser`.
- Facts about a platform need an official source. Update `last-verified` only after you compared the facts with the source.
- Do not copy text or code from vendor documentation or SDKs. No secrets, no customer data.
- Keep rule IDs. New rules get the next number.
- Before you add a skill, read `docs/ADDING_A_SKILL.md`.
