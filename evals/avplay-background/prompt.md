---
description: Tests the playback-drm skill.
tags: [playback-drm]
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Our Samsung TV app plays HLS with AVPlay. When the user presses Home during a film and comes back a minute later, the screen is black or the film starts from the beginning. This is what we do now:

document.addEventListener('visibilitychange', function () {
  if (document.hidden) { webapis.avplay.pause(); webapis.avplay.stop(); }
  else { webapis.avplay.open(url); webapis.avplay.prepare(); webapis.avplay.play(); }
});

Please fix it.
