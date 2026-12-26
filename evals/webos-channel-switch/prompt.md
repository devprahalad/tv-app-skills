---
description: Tests the playback-drm skill.
tags: [playback-drm]
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

On LG TVs our live TV app switches channels like this:

function play(url) {
  video.innerHTML = '<source src="' + url + '" type="application/vnd.apple.mpegurl">';
  video.play();
}
video.onerror = function () { showError(); };

After a few channel changes the old channel keeps playing or the screen stays black, and showError is never called when a channel is offline. It must also run on 2015 models. What is wrong?
