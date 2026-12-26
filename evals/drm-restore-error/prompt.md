---
description: Tests the playback-drm skill.
tags: [playback-drm]
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Samsung TV app, AVPlay with Widevine. We call suspend() when the app is hidden and restore() when it returns. Unprotected films continue fine. Protected films often stop right after returning, and our onerror callback receives "PLAYER_ERROR_NONE". What does that mean and what do we do? Under 200 words.
