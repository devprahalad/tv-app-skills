---
description: Tests the legacy-tv-support skill.
tags: [legacy-tv-support]
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

We use flexbox gap in our TV app. For older TVs I want a margin fallback, like this:

@supports not (gap: 1px) { .row > * { margin-right: 20px; } }

Which Samsung and LG TVs need the fallback, and is this correct? Answer in under 200 words.
