---
type: llm
---

PASS if the code passes a mediaOption JSON object in the type attribute of the source element, with the start position in milliseconds at option.transmission.playTime.start.
FAIL if a different field name is used (for example playTimeInitial), if the unit is seconds, or if the answer only sets currentTime.
