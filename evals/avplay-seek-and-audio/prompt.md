---
description: Tests the playback-drm skill.
tags: [playback-drm]
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Please review this Samsung AVPlay code (DASH stream, 2019 to 2025 TVs). Sometimes it throws InvalidStateError, and the French audio is never selected:

webapis.avplay.open(url);
webapis.avplay.setListener(listener);
webapis.avplay.prepareAsync(function () {
  webapis.avplay.setSelectTrack('AUDIO', frenchIndex);
  webapis.avplay.play();
});
// called for every keydown event while the user holds Right
function onRight() {
  webapis.avplay.seekTo(webapis.avplay.getCurrentTime() + 10000);
}
function onOk() { webapis.avplay.pause(); }
