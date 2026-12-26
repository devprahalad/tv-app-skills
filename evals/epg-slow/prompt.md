---
description: Tests the tv-performance skill.
tags: [tv-performance]
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Our programme guide has 300 channels and 7 days of programmes. On TVs it needs 8 seconds to open, and moving the focus lags. We render every channel row with all its programme cells, and on each key press we call getBoundingClientRect on all focusable cells to find the next one. How should we rebuild it? Keep it under 400 words, code only where it matters.
