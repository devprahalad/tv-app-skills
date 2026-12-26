---
type: llm
---

PASS if the answer says that audio tracks can only be selected while the player is PLAYING, so setSelectTrack has to move after play().
FAIL if it keeps the call before play() or says that READY is a valid state for DASH audio.
